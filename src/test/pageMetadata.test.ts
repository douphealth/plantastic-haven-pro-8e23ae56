import {describe,it,expect} from "vitest";
import {canonicalFor,pageMetadata} from "@/lib/pageMetadata";
describe("public page metadata",()=>{
 it("uses route-specific canonical URLs and consolidates the legacy guides alias",()=>{
  expect(canonicalFor("/diagnose")).toBe("https://procare.plantastichaven.com/diagnose");
  expect(canonicalFor("/free-pdf/")).toBe("https://procare.plantastichaven.com/free-pdf");
  expect(canonicalFor("/plant-guides")).toBe("https://procare.plantastichaven.com/guides");
  expect(pageMetadata("/diagnose").title).not.toBe(pageMetadata("/").title);
 });
 it("does not index personal, payment, unknown and dynamic record routes",()=>{
  for(const path of ["/dashboard","/plant/id","/settings","/care-plan","/payment-success","/restore","/does-not-exist"]){expect(pageMetadata(path).index).toBe(false);expect(canonicalFor(path)).toBeNull();}
 });
});
