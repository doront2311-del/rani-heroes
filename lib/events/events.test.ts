import { describe, expect, it } from "vitest";
import { makeEvent } from ".";

describe("events", () => {
  it("builds an event with id and time", () => {
    const e = makeEvent("world_entered", { world: "letters" }, "id1", 5);
    expect(e).toEqual({ id: "id1", type: "world_entered", ts: 5, props: { world: "letters" } });
  });
  it("rejects free text", () => {
    expect(() => makeEvent("world_entered", { world: "hello there" }, "id", 1)).toThrow();
    expect(() => makeEvent("world_entered", { world: "x".repeat(65) }, "id", 1)).toThrow();
  });
});
