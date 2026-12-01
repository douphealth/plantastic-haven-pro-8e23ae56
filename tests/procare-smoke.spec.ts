import { test, expect, type Page } from "@playwright/test";

const localOnly=(baseURL?:string)=>Boolean(baseURL&&["localhost","127.0.0.1"].includes(new URL(baseURL).hostname));
const fit=async(page:Page)=>expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2)).toBe(true);
test.beforeEach(async({page,baseURL})=>{
  test.skip(!localOnly(baseURL),"These isolated fixture tests must never run against production.");
  // Prevent a test from sending a real checkout request or using live payment credentials.
  await page.route("**/api/checkout",route=>route.abort());
  await page.route("**/api/verify",route=>route.abort());
  await page.route("**/api/restore**",route=>route.abort());
});
test("free assessment, saved checklist and mobile-friendly report",async({page},testInfo)=>{
  await page.goto("/");
  await expect(page.getByRole("heading",{level:1})).toContainText("Happier plants");
  await expect(page.locator('[data-product-design="botanical-studio-v2"]')).toBeVisible();
  await expect(page.getByRole("heading",{name:"What does your plant need?"})).toBeVisible();
  await fit(page);
  await testInfo.attach("landing",{body:await page.screenshot({fullPage:true}),contentType:"image/png"});
  if(testInfo.project.name.includes("mobile")){
    await page.getByRole("button",{name:"Open navigation"}).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).not.toBeVisible();
  }
  await page.getByRole("link",{name:"Start free plant check",exact:true}).click();
  await expect(page).toHaveURL(/\/diagnose$/);
  for(const name of ["Monstera deliciosa","Leaves drooping or wilting down","Bright Indirect (well-lit, next to a window but no direct rays)","Once a week","Yes, it has drainage holes (saucer below)","Damp / moist (feels like a wrung-out sponge)","Complete Beginner (I own 1–2 plants)"]){
    await page.getByRole("button",{name,exact:true}).click();
    await page.getByRole("button",{name:name.startsWith("Complete Beginner")?"Get Diagnosis":"Next",exact:true}).click();
  }
  await expect(page.getByRole("heading",{name:/Assessment for Monstera/})).toContainText("Uncertain Cause");
  await expect(page.getByText("Catalog reference",{exact:true})).toBeVisible();
  await expect(page.getByRole("link",{name:/Unlock Pro/})).toBeVisible();
  await fit(page);
  await testInfo.attach("assessment",{body:await page.screenshot({fullPage:true}),contentType:"image/png"});
  await page.goto("/care-plan");
  await expect(page.getByRole("heading",{level:1})).toContainText("Monstera");
  await page.getByRole("checkbox",{name:"Day 1",exact:true}).check();
  await page.reload();
  await expect(page.getByRole("checkbox",{name:"Day 1",exact:true})).toBeChecked();
  await page.goto("/free-pdf");
  await expect(page.getByText("Your seven-day rescue plan",{exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Ocean",exact:true}).click();
  await expect(page.getByRole("button",{name:"Ocean",exact:true})).toHaveAttribute("aria-pressed","true");
  await page.getByRole("textbox",{name:"Your notes"}).fill("Smoke-test note");
  await expect(page.getByRole("region",{name:"Report preview"}).getByText("Smoke-test note",{exact:true})).toBeVisible();
  await fit(page);
  await testInfo.attach("report-preview",{body:await page.screenshot({fullPage:true}),contentType:"image/png"});
});
test("isolated Pro workspace and identifier result/error states",async({page},testInfo)=>{
  // The fake license and plants exist ONLY in this local Playwright browser.
  // This is a UI regression test, not a Stripe or live AI validation.
  await page.addInitScript(()=>{
    if(!["localhost","127.0.0.1"].includes(location.hostname))return;
    if(localStorage.getItem("ph_local_user_id"))return;
    localStorage.setItem("ph_local_user_id","smoke-fixture-user");
    localStorage.setItem("ph_pro_license_v1",JSON.stringify({license:"fixture-only",email:"fixture@example.invalid",checkedAt:Date.now()}));
    const due=new Date(Date.now()-86400000).toISOString();
    localStorage.setItem("ph_db_user_plants",JSON.stringify(Array.from({length:7},(_,i)=>({id:"fixture-"+i,user_id:"smoke-fixture-user",nickname:"Test plant "+(i+1),location:"Indoor",health_score:i===0?90:100,next_water_date:due,water_interval_days:7,last_watered:null}))));
  });
  let calls=0;
  await page.route("**/api/identify",async route=>{
    calls++;
    if(calls===1)await route.fulfill({status:200,json:{name:"Golden pothos",scientific_name:"Epipremnum aureum",description:"Fixture result for interface testing only.",care_tips:["Check the root-zone moisture."]}});
    else await route.fulfill({status:429,json:{error:"Daily identification limit reached. Try again tomorrow.",code:"RATE_LIMIT"}});
  });
  await page.goto("/dashboard");
  await expect(page.getByText("7 plants are due for a moisture check.",{exact:true})).toBeVisible();
  await expect(page.getByText("1/7",{exact:true})).toBeVisible();
  await fit(page);
  await testInfo.attach("dashboard",{body:await page.screenshot({fullPage:true}),contentType:"image/png"});
  await page.goto("/plant-identifier");
  await expect(page.getByRole("heading",{level:1})).toHaveText("Meet your plant.");
  const input=page.getByRole("textbox",{name:/Description/});
  await input.fill("Heart-shaped leaves, trailing stems");
  await page.getByRole("button",{name:"Identify plant",exact:true}).click();
  await expect(page.getByRole("heading",{name:"Golden pothos",exact:true})).toBeVisible();
  await expect(page.getByText("Possible identity · not confirmed",{exact:true})).toBeVisible();
  await expect(page.getByRole("link",{name:"NC State Extension reference"})).toBeVisible();
  await fit(page);
  await testInfo.attach("identifier",{body:await page.screenshot({fullPage:true}),contentType:"image/png"});
  await input.fill("A different plant");
  await expect(page.getByRole("heading",{name:"Golden pothos",exact:true})).not.toBeVisible();
  await page.getByRole("button",{name:"Identify plant",exact:true}).click();
  await expect(page.getByRole("alert")).toContainText("Daily identification limit reached");
  expect(calls).toBe(2);
});

test("interactive care preview changes advice without saving a plan",async({page})=>{
  await page.goto("/");
  const report=page.getByRole("article",{name:"Example care plan"});
  await expect(report.getByRole("heading",{level:3})).toContainText("Overwatering");
  await page.getByRole("button",{name:"Wilting + dry soil",exact:true}).click();
  await expect(report.getByRole("heading",{level:3})).toContainText("Dehydration");
  await expect(page.getByRole("button",{name:"Wilting + dry soil",exact:true})).toHaveAttribute("aria-pressed","true");
  await expect(report.getByRole("link",{name:"NC State Extension reference"})).toHaveAttribute("href",/plants\.ces\.ncsu\.edu/);
  expect(await page.evaluate(()=>localStorage.getItem("plantastichaven_care_plan"))).toBeNull();
  await fit(page);
});

test("species library search opens a prefilled assessment",async({page})=>{
  await page.goto("/guides");
  await page.getByRole("searchbox",{name:"Find a plant by common or scientific name"}).fill("Monstera deliciosa");
  await expect(page.getByRole("status").filter({hasText:"1 reference record"})).toBeVisible();
  const reference=page.getByRole("article",{name:"Selected species care reference"});
  await expect(reference.getByRole("heading",{name:"Swiss cheese plant"})).toBeVisible();
  await expect(reference.getByRole("link",{name:"NC State Extension reference"})).toHaveAttribute("href",/plants\.ces\.ncsu\.edu/);
  await reference.getByRole("link",{name:"Check this plant"}).click();
  await expect(page.getByRole("textbox",{name:"Plant name"})).toHaveValue("Monstera deliciosa");
  await fit(page);
});
