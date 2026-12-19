import { describe, expect, it } from "vitest";
import { isBackup } from "./db";
import { defaultState } from "./schema";

const good = { app: "rani-heroes", version: 1, exportedAt: 1, state: defaultState(), progress: [], results: [{ id: "a" }], events: [], samples: [] };

describe("isBackup", () => {
  it("accepts a full export", () => expect(isBackup(good)).toBe(true));
  it("rejects other files and missing parts", () => {
    expect(isBackup(null)).toBe(false);
    expect(isBackup({ ...good, app: "x" })).toBe(false);
    expect(isBackup({ ...good, results: undefined })).toBe(false);
    expect(isBackup({ ...good, events: [{ noId: 1 }] })).toBe(false);
  });
});
