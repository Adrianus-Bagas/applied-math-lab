import { describe, expect, it } from "vitest";

import { summarizeInBrowser } from "./summary";

describe("summarizeInBrowser", () => {
  it("deterministik terhadap seed", () => {
    const a = summarizeInBrowser(10_000, 42);
    expect(a).not.toBeNull();
    expect(summarizeInBrowser(10_000, 42)).toEqual(a);
    expect(summarizeInBrowser(10_000, 43)).not.toEqual(a);
  });

  it("null bila variansi sampel tidak terdefinisi", () => {
    expect(summarizeInBrowser(1, 42)).toBeNull();
  });
});
