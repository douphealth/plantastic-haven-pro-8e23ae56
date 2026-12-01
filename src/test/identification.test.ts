import { describe,it,expect } from "vitest";
import { normalizeIdentification } from "@/lib/identification";
describe("identification response",()=>{
  it("rejects malformed or unknown results",()=>{
    for(const input of [null,{}, {name:42},{name:"Unknown plant"},{name:"  "}])expect(normalizeIdentification(input)).toBeNull();
  });
  it("normalizes and bounds text without inventing health or toxicity",()=>{
    const r=normalizeIdentification({name:"  Aloe vera ",description:"a".repeat(3000),care_tips:["a",null,42,"  ","b"],health_score:100,toxicity:"safe"});
    expect(r?.name).toBe("Aloe vera");expect(r?.description.length).toBe(1600);expect(r?.care_tips).toEqual(["a","b"]);expect(r).not.toHaveProperty("health_score");expect(r).not.toHaveProperty("toxicity");
  });
});
