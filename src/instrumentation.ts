import { checkSupabaseConnection } from "@/lib/supabase/checkConnection";

// Next.js がサーバーの起動時に1回だけ呼び出す。
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    await checkSupabaseConnection();
  }
}
