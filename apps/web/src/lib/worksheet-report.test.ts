import { afterEach, describe, expect, it, vi } from "vitest";

import {
  newReportId,
  readReport,
  sendReport,
  type WorksheetReport,
} from "./worksheet-report";

/** Isian form dari pasangan nama dan nilai. */
function formOf(values: Record<string, string>): FormData {
  const form = new FormData();
  for (const [name, value] of Object.entries(values)) form.set(name, value);
  return form;
}

const filled = { grade: "6", before: "2", lastStep: "4", after: "3" };

describe("readReport", () => {
  it("mengubah isian form menjadi laporan", () => {
    const form = formOf({ ...filled, explanation: "  Karena 35\n cocok  " });
    expect(readReport("weton", form)).toEqual({
      report: {
        worksheet: "weton",
        grade: "6",
        before: 2,
        after: 3,
        lastStep: 4,
        explanation: "Karena 35 cocok",
        website: "",
      },
    });
  });

  it("membedakan angka yang tidak diisi anak dari pertanyaan yang terlewat", () => {
    const skipped = readReport("weton", formOf({ ...filled, after: "" }));
    expect(skipped).toMatchObject({ report: { after: null } });

    const missed = readReport("weton", formOf({ grade: "6", after: "" }));
    expect(missed).toEqual({
      errors: { before: expect.any(String), lastStep: expect.any(String) },
    });
  });

  it.each(["a".repeat(301), "lihat www.contoh.id"])(
    "meminta kalimat diperbaiki: %.20s",
    (explanation) => {
      expect(readReport("weton", formOf({ ...filled, explanation }))).toEqual({
        errors: { explanation: expect.any(String) },
      });
    },
  );
});

describe("sendReport", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const report = (
    readReport("weton", formOf(filled)) as { report: WorksheetReport }
  ).report;

  /** Mengganti fetch dengan satu balasan tetap. */
  function stubFetch(reply: () => Response | Promise<Response>) {
    const fetch = vi.fn(async (...args: Parameters<typeof globalThis.fetch>) =>
      args ? reply() : reply(),
    );
    vi.stubGlobal("fetch", fetch);
    return fetch;
  }

  it("mengirim permintaan sederhana yang tidak memicu preflight", async () => {
    const fetch = stubFetch(() => Response.json({ ok: true }));
    const id = newReportId();
    await expect(sendReport(id, report)).resolves.toBe("saved");

    const init = fetch.mock.calls[0][1]!;
    expect(new Request("https://contoh.id", init).headers.get("content-type")) //
      .toBe("text/plain;charset=UTF-8");
    expect(JSON.parse(init.body as string)).toEqual({ id, ...report });
  });

  it.each([
    ["busy", () => Response.json({ ok: false, error: "busy" })],
    ["failed", () => Response.json({ ok: false, error: "internal" })],
    ["failed", () => new Response("<!doctype html>")],
    ["failed", () => Promise.reject(new TypeError("Failed to fetch"))],
  ])("melaporkan %s", async (result, reply) => {
    stubFetch(reply);
    await expect(sendReport(newReportId(), report)).resolves.toBe(result);
  });
});

it("membuat id 32 angka heksadesimal yang berbeda-beda", () => {
  const ids = Array.from({ length: 50 }, newReportId);
  expect(new Set(ids).size).toBe(50);
  for (const id of ids) expect(id).toMatch(/^[0-9a-f]{32}$/);
});
