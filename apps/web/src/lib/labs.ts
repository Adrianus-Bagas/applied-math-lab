/** Satu simulator atau permainan di /coba. */
export interface Lab {
  href: `/coba/${string}`;
  title: string;
  text: string;
}

/**
 * Isi halaman /coba. Halaman baru di app/coba didaftarkan di sini;
 * labs.test.ts gagal bila ada yang terlewat.
 */
export const LAB_GROUPS: { title: string; labs: Lab[] }[] = [
  {
    title: "Simulator",
    labs: [
      {
        href: "/coba/dbd",
        title: "Simulator DBD",
        text: "Kapan wabah tumbuh atau padam, dan apa beda fogging dengan PSN?",
      },
      {
        href: "/coba/cabai",
        title: "Simulator harga cabai",
        text: "Kenapa harga melonjak lalu anjlok, dan kapan ayunannya mereda?",
      },
      {
        href: "/coba/macet",
        title: "Simulator macet",
        text: "Macet bisa muncul tanpa sebab dari empat aturan sederhana.",
      },
      {
        href: "/coba/cicilan",
        title: "Simulator bunga",
        text: "Bandingkan bunga flat dan efektif, lalu cari bunga setaranya.",
      },
      {
        href: "/coba/siklus",
        title: "Kalkulator siklus",
        text: "Kapan weton yang sama datang lagi? KPK dan sisa pembagian.",
      },
    ],
  },
  {
    title: "Permainan",
    labs: [
      {
        href: "/coba/braess",
        title: "Permainan jalan pintas",
        text: "Bisakah jalan baru membuat semua orang lebih lama di jalan?",
      },
    ],
  },
];
