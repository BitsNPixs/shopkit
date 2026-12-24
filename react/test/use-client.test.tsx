// @vitest-environment node
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// Modules that use state, effects or context must open with "use client" so the
// package can be imported from React Server Components.
const read = (name: string) =>
  readFileSync(fileURLToPath(new URL(`../src/${name}`, import.meta.url)), "utf8");

describe('"use client" directive', () => {
  it.each(["Tabs.tsx", "Modal.tsx", "Stepper.tsx", "Wishlist.tsx"])("%s starts with it", (file) => {
    expect(read(file).trimStart().startsWith('"use client";')).toBe(true);
  });
});
