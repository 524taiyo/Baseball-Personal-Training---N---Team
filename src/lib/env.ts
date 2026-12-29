export function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} が設定されていません。README の「準備」を確認してください。`);
  return value;
}

// ブラウザからは直接つながないため、NEXT_PUBLIC_ を付けずサーバー側だけで読む
export const supabaseUrl = () => requireEnv("SUPABASE_URL");
export const supabasePublishableKey = () => requireEnv("SUPABASE_PUBLISHABLE_KEY");

/** 通知から開くときの、公開先のアドレス */
export const siteUrl = () => "https://baseball-personal-training.vercel.app";
