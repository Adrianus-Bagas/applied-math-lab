import { describe, expect, it } from "vitest";
import {
  decimal,
  frac,
  integer,
  mean,
  percent,
  q,
  roundTo,
  sum,
} from "../src/fraction.js";

describe("Fraction", () => {
  it("menyederhanakan dan menaruh tanda di pembilang", () => {
    expect(q(6, -4).toString()).toBe("-3/2");
    expect(q("182/3").toString()).toBe("182/3");
    expect(q("-12.50").toString()).toBe("-25/2");
    expect(q("0,125").toString()).toBe("1/8");
    expect(q(0, 5).toString()).toBe("0");
  });

  it("aritmetika eksak tanpa galat pembulatan", () => {
    // 0,1 + 0,2 = 0,3 persis (di double: 0.30000000000000004).
    expect(q("0.1").add("0.2").eq("0.3")).toBe(true);
    expect(q(2, 3).mul(q(9, 4)).toString()).toBe("3/2");
    expect(q(1, 3).sub(q(1, 2)).toString()).toBe("-1/6");
    expect(q(2, 3).div(-4).toString()).toBe("-1/6");
    expect(q(2, 3).pow(-2).toString()).toBe("9/4");
    expect(mean([50, 60, 72]).toString()).toBe("182/3");
    expect(sum([]).toString()).toBe("0");
  });

  it("menolak masukan yang tidak eksak atau tidak terdefinisi", () => {
    expect(() => q(0.5)).toThrow(/bulat aman/);
    expect(() => q("1e3")).toThrow(/bukan bilangan/);
    expect(() => q(1, 0)).toThrow(/bagi dengan nol/);
    expect(() => mean([])).toThrow(/kosong/);
  });

  it("bilangan sangat besar tetap eksak", () => {
    const x = q(2).pow(100).add(1);
    expect(x.sub(q(2).pow(100)).toString()).toBe("1");
  });
});

describe("format LaTeX", () => {
  it("decimal membulatkan setengah menjauhi nol", () => {
    expect(decimal(q(182, 3), 2)).toBe("60{,}67");
    expect(decimal("2.5", 0)).toBe("3");
    expect(decimal("-2.5", 0)).toBe("-3");
    expect(decimal("0.125", 2)).toBe("0{,}13");
    expect(decimal("-0.001", 2)).toBe("0{,}00");
    expect(decimal(q(1, 4), 3)).toBe("0{,}250");
    expect(roundTo(q(2, 3), 2).toString()).toBe("67/100");
  });

  it("pemisah ribuan", () => {
    expect(integer(12500)).toBe("12.500");
    expect(integer(-1234567, { thousands: "\\," })).toBe("-1\\,234\\,567");
    expect(integer(999)).toBe("999");
    expect(decimal("12326.5", 1, { thousands: "" })).toBe("12326{,}5");
    expect(() => integer(q(1, 2))).toThrow(/bukan bilangan bulat/);
  });

  it("percent dan frac", () => {
    expect(percent(q(2, 3), 1)).toBe("66{,}7\\%");
    expect(frac(q(-1, 2))).toBe("-\\frac{1}{2}");
    expect(frac(q(6, 3))).toBe("2");
    expect(frac(q(3, 4), { command: "dfrac" })).toBe("\\dfrac{3}{4}");
  });
});
