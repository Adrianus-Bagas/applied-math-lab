import { describe, expect, it } from "vitest";
import {
  findDays,
  fromJulianDay,
  mod,
  toJulianDay,
  WUKU_NAMES,
  weton,
  wetonName,
  wetonOfJulianDay,
} from "../src/index.js";

describe("toJulianDay / fromJulianDay", () => {
  it("cocok dengan JDN rujukan", () => {
    // 1 Jan 2000 = JDN 2451545 (epoch J2000, siang hari).
    expect(toJulianDay({ year: 2000, month: 1, day: 1 })).toBe(2451545);
  });

  it("bolak-balik untuk seluruh rentang", () => {
    for (let jdn = 2305448; jdn <= 2598007; jdn += 97) {
      expect(toJulianDay(fromJulianDay(jdn))).toBe(jdn);
    }
  });

  it("menolak tanggal yang tidak ada atau di luar rentang", () => {
    expect(() => toJulianDay({ year: 2027, month: 2, day: 29 })).toThrow();
    expect(toJulianDay({ year: 2000, month: 2, day: 29 })).toBe(2451604);
    expect(() => toJulianDay({ year: 1900, month: 2, day: 29 })).toThrow();
    expect(() => toJulianDay({ year: 1599, month: 12, day: 31 })).toThrow();
  });
});

describe("weton", () => {
  it("27 Feb 2027 = Sabtu Kliwon, wuku Krulut (naskah K6 S1: Tumpek Krulut)", () => {
    const w = weton({ year: 2027, month: 2, day: 27 });
    expect(wetonName(w)).toBe("Sabtu Kliwon");
    expect(WUKU_NAMES[w.wuku]).toBe("Krulut");
  });

  it("Galungan 13 Jan dan 11 Agu 2027 = Rabu Kliwon wuku Dungulan (naskah K6 S3)", () => {
    for (const day of [
      { year: 2027, month: 1, day: 13 },
      { year: 2027, month: 8, day: 11 },
    ]) {
      const w = weton(day);
      expect(wetonName(w)).toBe("Rabu Kliwon");
      expect(WUKU_NAMES[w.wuku]).toBe("Dungulan");
    }
  });

  it("🧪 4 Sep 2000 = Senin Pon (Bagas)", () => {
    expect(wetonName(weton({ year: 2000, month: 9, day: 4 }))).toBe(
      "Senin Pon",
    );
  });

  it("🧪 100 hari setelah Sabtu Kliwon = Senin Kliwon (Bagas)", () => {
    const jdn = toJulianDay({ year: 2027, month: 2, day: 27 }) + 100;
    expect(wetonName(wetonOfJulianDay(jdn))).toBe("Senin Kliwon");
  });

  it("hari pekan pawukon sama dengan hari pekan Masehi", () => {
    for (let jdn = 2451545; jdn < 2451545 + 420; jdn++) {
      const w = wetonOfJulianDay(jdn);
      expect(mod(w.pawukonDay, 7)).toBe(w.weekday);
    }
  });
});

describe("findDays", () => {
  const awal2027 = toJulianDay({ year: 2027, month: 1, day: 1 });
  const akhir2027 = toJulianDay({ year: 2027, month: 12, day: 31 });

  it("Sabtu Kliwon berulang tiap 35 hari", () => {
    const r = findDays(awal2027, akhir2027, { weekday: 6, pasaran: 4 });
    expect(r.period).toBe(35);
    expect(r.days).toContain(toJulianDay({ year: 2027, month: 2, day: 27 }));
    for (const jdn of r.days)
      expect(wetonName(wetonOfJulianDay(jdn))).toBe("Sabtu Kliwon");
    expect(r.days.length).toBe(Math.floor((akhir2027 - r.days[0]!) / 35) + 1);
  });

  it("Galungan 2027 lewat TSC: tepat 13 Jan dan 11 Agu", () => {
    const r = findDays(awal2027, akhir2027, {
      weekday: 3,
      pasaran: 4,
      wuku: 10,
    });
    expect(r.days.map(fromJulianDay)).toEqual([
      { year: 2027, month: 1, day: 13 },
      { year: 2027, month: 8, day: 11 },
    ]);
    expect(r.period).toBe(210);
  });

  it("wuku tanpa hari pekan: tujuh hari berturut-turut", () => {
    const r = findDays(awal2027, awal2027 + 209, { wuku: 0 });
    expect(r.days).toHaveLength(7);
    expect(r.days[6]! - r.days[0]!).toBe(6);
  });

  it("wuku dan pasaran bersama: periode 210, sesuai cek satu per satu", () => {
    const r = findDays(awal2027, akhir2027, { pasaran: 1, wuku: 16 });
    const cek: number[] = [];
    for (let j = awal2027; j <= akhir2027; j++) {
      const w = wetonOfJulianDay(j);
      if (w.pasaran === 1 && w.wuku === 16) cek.push(j);
    }
    expect(r.days).toEqual(cek);
  });

  it("dipotong pada batas", () => {
    const r = findDays(awal2027, akhir2027, {}, 10);
    expect(r.days).toHaveLength(10);
    expect(r.truncated).toBe(true);
  });
});
