import { describe, expect, it } from "vitest";
import { localDay } from "@/lib/time";

describe("localDay", () => {
  it("uses the Israel calendar day, not UTC", () => {
    // 22:30 UTC on Dec 18 is already Dec 19 in Israel (UTC+2).
    expect(localDay(new Date("2026-12-18T22:30:00Z"))).toBe("2026-12-19");
  });
});
