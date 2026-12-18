import { afterEach, expect, it, vi } from "vitest";
import { createTelegram } from "../src/telegram.js";

afterEach(() => vi.unstubAllGlobals());

it("mengulang sekali bila koneksi putus, tanpa membocorkan token ke log", async () => {
  const fetch = vi
    .fn()
    .mockRejectedValueOnce(
      Object.assign(new TypeError("fetch failed"), {
        cause: { code: "UND_ERR_SOCKET" },
      }),
    )
    .mockResolvedValueOnce(new Response("{}"));
  vi.stubGlobal("fetch", fetch);
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  vi.useFakeTimers();
  const kirim = createTelegram("rahasia", "1").text("✅ Final");
  await vi.runAllTimersAsync();
  await kirim;
  vi.useRealTimers();
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(log.mock.calls.join()).toContain("UND_ERR_SOCKET");
  expect(log.mock.calls.join()).not.toContain("rahasia");
});

it("tidak mengulang bila Telegram menjawab galat", async () => {
  const fetch = vi.fn().mockResolvedValue(new Response("", { status: 400 }));
  vi.stubGlobal("fetch", fetch);
  vi.spyOn(console, "error").mockImplementation(() => {});
  await createTelegram("t", "1").text("x");
  expect(fetch).toHaveBeenCalledTimes(1);
});
