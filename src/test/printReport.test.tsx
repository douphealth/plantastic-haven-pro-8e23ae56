import { describe,it,expect,vi } from "vitest";
import { render,screen,cleanup } from "@testing-library/react";
import { afterEach } from "vitest";
import PDFExporter from "@/components/shared/PDFExporter";
import { reportTitle } from "@/components/shared/printStyles";
vi.mock("react-to-print",()=>({useReactToPrint:()=>vi.fn()}));
vi.mock("@/hooks/use-toast",()=>({useToast:()=>({toast:vi.fn()})}));
afterEach(cleanup);
describe("print reports",()=>{
  it("renders untrusted plant and journal text as text rather than markup",()=>{
    const malicious='<img src=x onerror="alert(1)">';
    const {container}=render(<PDFExporter plant={{nickname:malicious,health_score:100,notes:malicious,identificationUnverified:true}} journalEntries={[{note:"<script>alert(1)</script>",created_at:"2026-11-30"}]}/>);
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("script")).toBeNull();
    expect(container.textContent).toContain(malicious);
    expect(container.textContent).toContain("Not rated");
    expect(container.textContent).not.toContain("100% Health");
    expect(screen.getByRole("button",{name:"Print care guide"})).toBeEnabled();
  });
  it("makes a safe and useful print title",()=>expect(reportTitle("  Monstera / <care> ")).toBe("Monstera-care-care-guide"));
});
