const timeoutMs = 5000;

// テーブルがなくても確認できるように、Auth のヘルスチェックで URL とキーを検証する。
// 例外は投げない (接続できなくてもサーバーは起動させる)。
export async function checkSupabaseConnection(): Promise<void> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !publishableKey) {
    console.error(
      "[Supabase] 接続失敗: NEXT_PUBLIC_SUPABASE_URL と NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY を .env.local に設定してください",
    );
    return;
  }

  try {
    const response = await fetch(new URL("/auth/v1/health", url), {
      headers: { apikey: publishableKey },
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });

    if (!response.ok) {
      console.error(`[Supabase] 接続失敗: HTTP ${response.status} (${url})`);
    }
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    console.error(`[Supabase] 接続失敗: ${reason} (${url})`);
  }
}
