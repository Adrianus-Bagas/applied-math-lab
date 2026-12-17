// Dibekukan saat build: situs statis tidak bisa membaca env saat dijalankan.
const API_URL =
  process.env.NEXT_PUBLIC_API_URL ??
  (process.env.NODE_ENV === "production"
    ? "https://api.applied-math-lab.portfolio-bagas.tech"
    : "http://localhost:8080");

/** Alamat lengkap satu rute API Lab, misalnya apiUrl("/hello/jobs"). */
export function apiUrl(path: string): string {
  return `${API_URL}${path}`;
}
