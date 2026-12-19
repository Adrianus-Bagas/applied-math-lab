import { describe, expect, it } from "vitest";

import { formatDate, parseIsoDate, toIsoDate } from "./civil-date";

describe("civil-date", () => {
  it("bolak-balik nilai input tanggal", () => {
    const d = parseIsoDate("2027-02-27");
    expect(d).toEqual({ year: 2027, month: 2, day: 27 });
    expect(toIsoDate(d!)).toBe("2027-02-27");
    expect(formatDate(d!)).toBe("27 Februari 2027");
  });

  it("null untuk masukan kosong atau rusak", () => {
    expect(parseIsoDate("")).toBeNull();
    expect(parseIsoDate("27/02/2027")).toBeNull();
  });
});
