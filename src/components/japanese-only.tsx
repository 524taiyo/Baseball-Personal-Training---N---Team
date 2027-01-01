import type { ReactNode } from "react";
import { LangProvider } from "@/components/lang-provider";

/** コーチと管理者の画面。まだ日本語だけなので、選んだ言語に関わらず日本語で出す */
export function JapaneseOnly({ children }: { children: ReactNode }) {
  return (
    <LangProvider lang="ja" dictionary={null}>
      <div lang="ja">{children}</div>
    </LangProvider>
  );
}
