import type { DengueParams } from "@lab/matematika";

/** Kenop mini-lab DBD; satu peluang tular dipakai untuk dua arah (b = c). */
export interface Knobs {
  mosquitoes: number;
  bites: number;
  transmission: number;
  survival: number;
  incubation: number;
  infectious: number;
}

/** Angka ilustrasi: R ≈ 2,4 seperti musim hujan di episode A1. */
export const WET: Knobs = {
  mosquitoes: 2.2,
  bites: 0.5,
  transmission: 0.5,
  survival: 0.9,
  incubation: 10,
  infectious: 5,
};

/** Angka ilustrasi: R ≈ 0,6 seperti musim kemarau di episode A1. */
export const DRY: Knobs = { ...WET, mosquitoes: 1.1, survival: 0.865 };

/** Ubah kenop halaman menjadi parameter model. */
export function toParams(k: Knobs): DengueParams {
  return {
    mosquitoesPerPerson: k.mosquitoes,
    bitesPerDay: k.bites,
    toHuman: k.transmission,
    toMosquito: k.transmission,
    survival: k.survival,
    incubationDays: k.incubation,
    infectiousDays: k.infectious,
  };
}
