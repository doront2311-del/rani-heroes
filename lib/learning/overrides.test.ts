import { describe, expect, it } from "vitest";
import { pickToday, withOverrides } from "./index";

describe("withOverrides", () => {
  const order = ["ו", "ר", "ס", "מ", "ל"];
  it("closes and opens letters", () => {
    expect(withOverrides(order, [], [])).toEqual(order);
    expect(withOverrides(order, [], ["ר"])).toEqual(["ו", "ס", "מ", "ל"]);
    expect(withOverrides(order, ["ל"], [])).toEqual(["ל", "ו", "ר", "ס", "מ"]);
    expect(withOverrides(order, ["ל"], ["ל"])).toEqual(["ו", "ר", "ס", "מ"]);
  });
  it("an opened letter is picked as the next new item", () => {
    expect(pickToday(withOverrides(order, ["ל"], []), "letters", {}, "2026-12-20")).toBe("ל");
  });
  it("never leaves the order empty", () => {
    expect(withOverrides(["ו"], [], ["ו"])).toEqual(["ו"]);
  });
});
