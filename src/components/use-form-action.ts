"use client";

import { startTransition, useActionState, type FormEvent } from "react";

/**
 * form の action 属性を使うと、送信後にReactが入力内容を消してしまう。
 * エラー時に入力を残すため、onSubmit から送信する。
 */
export function useFormAction<State>(
  action: (state: Awaited<State>, form: FormData) => Promise<State>,
  initial: Awaited<State>,
) {
  const [state, dispatch, pending] = useActionState(action, initial);
  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    startTransition(() => dispatch(form));
  }
  return { state, pending, onSubmit };
}
