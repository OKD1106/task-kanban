import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { checkSupabaseConnection } from "@/lib/supabase/checkConnection";

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "info").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test("Supabase が正常に応答した場合、ログは表示されない", async () => {
  fetchMock.mockResolvedValue(new Response("{}", { status: 200 }));

  await checkSupabaseConnection();

  expect(console.info).not.toHaveBeenCalled();
  expect(console.error).not.toHaveBeenCalled();
});

test("キーが拒否された場合、HTTP ステータス付きの接続失敗が表示される", async () => {
  fetchMock.mockResolvedValue(new Response("{}", { status: 401 }));

  await checkSupabaseConnection();

  expect(console.error).toHaveBeenCalledWith(
    expect.stringContaining("接続失敗: HTTP 401"),
  );
});

test("通信に失敗した場合、例外を投げずに理由付きの接続失敗が表示される", async () => {
  fetchMock.mockRejectedValue(new Error("network down"));

  await expect(checkSupabaseConnection()).resolves.toBeUndefined();

  expect(console.error).toHaveBeenCalledWith(
    expect.stringContaining("接続失敗: network down"),
  );
});

test.each([
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
])("%s が空の場合、通信せずに設定を促すメッセージが表示される", async (name) => {
  vi.stubEnv(name, "");

  await checkSupabaseConnection();

  expect(fetchMock).not.toHaveBeenCalled();
  expect(console.error).toHaveBeenCalledWith(
    expect.stringContaining(".env.local に設定してください"),
  );
});
