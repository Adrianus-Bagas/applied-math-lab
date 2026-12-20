# `docs/decisions/`

Architecture Decision Record (ADR) Matematika untuk Indonesia. Satu berkas per keputusan, tidak pernah dihapus: keputusan yang berubah ditandai "Digantikan oleh …" dan ADR barunya ditulis. Ringkasan status juga ada di `PROJECT_CONTEXT.md` §2.3. Templat: [`TEMPLATE.md`](TEMPLATE.md).

ADR-001 sampai 007 tidak punya berkas sendiri; isinya ada di arsip `PROJECT_CONTEXT` v1.25 §2.3 (`../arsip/PROJECT_CONTEXT-v1.25.md`).

| ADR                                                    | Judul                                                               | Status                                                    |
| ------------------------------------------------------ | ------------------------------------------------------------------- | --------------------------------------------------------- |
| LAB-ADR-001, 002, 004, 006, 007                        | Empat lapis Next.js → Go → Python → Rust (arsip v1.25 §2.3)         | Digantikan LAB-ADR-018                                    |
| LAB-ADR-003                                            | Go ↔ Python lewat antrean PostgreSQL (arsip v1.25 §2.3)             | Berlaku sebagai antrean API ↔ worker (TypeScript)         |
| LAB-ADR-005                                            | LLM mengusulkan, solver dan validator memutuskan (arsip v1.25 §2.3) | Berlaku                                                   |
| [LAB-ADR-008](LAB-ADR-008-monorepo-dan-tooling.md)     | Monorepo dan tooling                                                | Berlaku; workspace Go/Cargo dihapus di U17                |
| [LAB-ADR-009](LAB-ADR-009-jembatan-rust-python.md)     | Jembatan Rust → Python                                              | Digantikan LAB-ADR-018                                    |
| [LAB-ADR-010](LAB-ADR-010-antrean-job.md)              | Antrean job dan kontrak payload                                     | Berlaku; implementasi `packages/jobqueue` + `apps/worker` |
| [LAB-ADR-011](LAB-ADR-011-api-hello-dan-sse.md)        | API, SSE, dan portal                                                | Pola SSE berlaku; implementasi `apps/api`                 |
| [LAB-ADR-012](LAB-ADR-012-docker-dan-compose-lokal.md) | Docker multi-stage dan Compose lokal                                | Sebagian digantikan LAB-ADR-017 §3 dan 018                |
| [LAB-ADR-013](LAB-ADR-013-ci-github-actions.md)        | CI GitHub Actions dan GHCR                                          | Berlaku                                                   |
| [LAB-ADR-014](LAB-ADR-014-vps-dan-deploy.md)           | VPS, deploy otomatis, slot job berat                                | Berlaku                                                   |
| [LAB-ADR-015](LAB-ADR-015-rust-wasm-di-portal.md)      | Rust → WASM di portal                                               | Digantikan LAB-ADR-018                                    |
| [LAB-ADR-016](LAB-ADR-016-monorepo-dan-unit.md)        | Monorepo terpadu, lajur push, skema unit                            | Berlaku (penyesuaian U05, U07–U08a, U09)                  |
| [LAB-ADR-017](LAB-ADR-017-stack-dua-bahasa.md)         | Stack dua bahasa                                                    | Digantikan LAB-ADR-018 kecuali §3                         |
| [LAB-ADR-018](LAB-ADR-018-typescript-penuh.md)         | Lab TypeScript penuh; Python hanya untuk media                      | Berlaku                                                   |
| [MO-ADR-009](MO-ADR-009-kontrak-instans.md)            | Kontrak instans MealOps                                             | Berlaku; port TypeScript di U15                           |

Kode yang dihapus oleh ADR yang digantikan tetap bisa dilihat di tag `lab-v1`.
