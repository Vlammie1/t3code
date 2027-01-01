import { describe, expect, it } from "vite-plus/test";

import { thoughtTail } from "./thoughtTail";

describe("thoughtTail", () => {
  it("moves along with the thought instead of holding on to its first sentence", () => {
    const first = "First I look at the sidebar. ";
    const middle = "Then the rows need a height. ".repeat(20);
    const tail = thoughtTail(`${first}${middle}\n\nNow I am **checking** the \`composer\``);
    expect(tail).not.toContain("First I look");
    expect(tail.startsWith("Then the rows")).toBe(true);
    expect(tail.endsWith("Now I am checking the composer")).toBe(true);
  });

  it("shows a short thought whole", () => {
    expect(thoughtTail("  Reading the\nfile. ")).toBe("Reading the file.");
  });

  it("starts at a word when the last stretch has no sentence end", () => {
    const tail = thoughtTail("woord ".repeat(200), 60);
    expect(tail.length).toBeLessThanOrEqual(60);
    expect(tail.startsWith("woord ")).toBe(true);
  });
});
