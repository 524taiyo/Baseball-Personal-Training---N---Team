"use client";

import { unstable_rethrow } from "next/navigation";
import { startTransition, useActionState, useEffect, useRef, useState, type FormEvent } from "react";

export const CONNECTION_FAILED =
  "通信できませんでした。入力は残っています。電波を確かめて、もう一度お試しください。";

/**
 * form の action 属性を使うと、送信後にReactが入力内容を消してしまう。
 * エラー時に入力を残すため、onSubmit から送信する。
 * 通信に失敗したときも画面を残し、failed に案内を入れる。
 * formRef を渡したフォームは、エラーのある最初の項目へ移動する。
 */
export function useFormAction<State>(
  action: (state: Awaited<State>, form: FormData) => Promise<State>,
  initial: Awaited<State>,
) {
  const [failed, setFailed] = useState<string>();
  const [state, dispatch, pending] = useActionState(
    async (current: Awaited<State>, form: FormData): Promise<Awaited<State>> => {
      try {
        return await action(current, form);
      } catch (error) {
        // 保存後の画面の移動は、エラーとして扱わない
        unstable_rethrow(error);
        setFailed(CONNECTION_FAILED);
        return current;
      }
    },
    initial,
  );
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    formRef.current
      ?.querySelector<HTMLElement>("[aria-invalid=true], [data-invalid=true]")
      ?.focus();
  }, [state]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setFailed(undefined);
    const form = new FormData(event.currentTarget);
    startTransition(() => dispatch(form));
  }
  return { state, pending, onSubmit, formRef, failed };
}
