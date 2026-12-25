export const PASSWORD_MIN_LENGTH = 8;

export type AccountErrors = Partial<Record<"name" | "email" | "password", string>>;

export function validatePassword(password: string): string | undefined {
  if (password.length < PASSWORD_MIN_LENGTH) {
    return `パスワードは${PASSWORD_MIN_LENGTH}文字以上にしてください。`;
  }
  // bcrypt は72バイトまでしか扱えない
  if (new TextEncoder().encode(password).length > 72) return "パスワードが長すぎます。";
}

export function validateAccount(input: { name: string; email: string; password: string }) {
  const errors: AccountErrors = {};
  if (!input.name) errors.name = "お名前を入力してください。";
  else if (input.name.length > 50) errors.name = "お名前は50文字以内にしてください。";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)) {
    errors.email = "メールアドレスを「name@example.com」の形で入力してください。";
  }
  const password = validatePassword(input.password);
  if (password) errors.password = password;
  return errors;
}

/** ログイン後の移動先。外部サイトへ移動させる値は無視する */
export function safeNextPath(value: unknown): string {
  if (typeof value !== "string" || !/^\/(?![/\\])/.test(value)) return "/";
  try {
    const url = new URL(value, "http://internal.invalid");
    return url.host === "internal.invalid" ? url.pathname + url.search : "/";
  } catch {
    return "/";
  }
}
