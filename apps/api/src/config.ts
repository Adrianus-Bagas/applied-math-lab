export interface Config {
  databaseUrl: string;
  port: number;
  /** Origin portal yang boleh memanggil API dari browser (CORS). */
  asalWeb: string[];
  versi: string;
  /** Kode pribadi pembuka /belajar/entries; kosong = rute itu mati. */
  kodeBelajar?: string;
}

/** Baca dan periksa variabel lingkungan; yang tidak sah melempar galat sebelum aplikasi menyala. */
export function readConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const databaseUrl = env.DATABASE_URL;
  if (!databaseUrl) throw new Error("DATABASE_URL wajib diisi");
  const port = Number(env.PORT ?? 8080);
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    throw new Error(`PORT tidak sah: ${env.PORT}`);
  }
  const asalWeb = (env.LAB_WEB_ORIGINS ?? "http://localhost:3000")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  for (const asal of asalWeb) {
    // Browser mengirim Origin tanpa garis miring penutup; salah tulis = CORS selalu gagal.
    if (!URL.canParse(asal) || new URL(asal).origin !== asal) {
      throw new Error(`LAB_WEB_ORIGINS berisi origin tidak sah: ${asal}`);
    }
  }
  const kodeBelajar = env.LAB_BELAJAR_KODE?.trim();
  if (kodeBelajar && kodeBelajar.length < 20) {
    throw new Error("LAB_BELAJAR_KODE minimal 20 karakter");
  }
  return {
    databaseUrl,
    port,
    asalWeb,
    versi: env.LAB_VERSION ?? "dev",
    ...(kodeBelajar ? { kodeBelajar } : {}),
  };
}
