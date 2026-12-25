"use client";

import { startTransition, useActionState, useEffect, useRef, type FormEvent } from "react";

/**
 * form の action 属性を使うと、送信後にReactが入力内容を消してしまう。
 * エラー時に入力を残すため、onSubmit から送信する。
 * formRef を渡したフォームは、エラーのある最初の項目へ移動する。
 */
export function useFormAction<State>(
  action: (state: Awaited<State>, form: FormData) => Promise<State>,
  initial: Awaited<State>,
) {
  const [state, dispatch, pending] = useActionState(action, initial);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    formRef.current
      ?.querySelector<HTMLElement>("[aria-invalid=true], [data-invalid=true]")
      ?.focus();
  }, [state]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    startTransition(() => dispatch(form));
  }
  return { state, pending, onSubmit, formRef };
}
