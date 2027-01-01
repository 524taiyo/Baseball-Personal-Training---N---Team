"use client";

import { useT } from "@/components/lang-provider";
import Link from "next/link";
import { useState, useSyncExternalStore, useTransition } from "react";
import { turnOffPush, turnOnPush } from "@/actions/push";
import { FieldError } from "@/components/ui";

const FAILED = "設定できませんでした。電波を確かめて、もう一度お試しください。";
const DENIED =
  "通知が許可されていません。スマホの設定で、このアプリ（またはブラウザー）の通知を許可してください。";

const isSupported = () =>
  "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const noChange = () => () => {};

async function subscribe(publicKey: string) {
  const registration = await navigator.serviceWorker.register("/sw.js");
  await navigator.serviceWorker.ready;
  // 前の人の登録が残っていても、新しい送り先に作り直す
  await (await registration.pushManager.getSubscription())?.unsubscribe();
  return registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: publicKey,
  });
}

export function PushSwitch({ publicKey, on }: { publicKey: string; on: boolean }) {
  // サーバーでは分からないので、画面が動き出すまでは使えるものとして出す
  const supported = useSyncExternalStore(noChange, isSupported, () => true);
  const t = useT();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();

  const turnOn = () =>
    startTransition(async () => {
      setError(undefined);
      try {
        // iPhoneでは、押した直後でないと許可を求められない
        if ((await Notification.requestPermission()) !== "granted") return setError(DENIED);
        const subscription = await subscribe(publicKey);
        if (!(await turnOnPush(subscription.toJSON()))) setError(FAILED);
      } catch {
        setError(FAILED);
      }
    });
  const turnOff = () =>
    startTransition(async () => {
      setError(undefined);
      try {
        const registration = await navigator.serviceWorker.getRegistration();
        await (await registration?.pushManager.getSubscription())?.unsubscribe();
        await turnOffPush();
      } catch {
        setError(FAILED);
      }
    });

  if (!supported) {
    return (
      <div className="card space-y-3">
        <p className="font-bold">{t("この画面では、通知を受け取れません。")}</p>
        <p>
          {t(
            "スマホでは、先に「ホーム画面に追加」をしてください。追加したアイコンから開くと、設定できます（iPhoneはiOS 16.4以降）。",
          )}
        </p>
        <Link href="/guide" className="btn-secondary">
          {t("追加のしかたを見る")}
        </Link>
      </div>
    );
  }
  return (
    <div className="card space-y-3">
      <p role="status" className="font-bold">
        {t(on ? "この端末で通知を受け取っています。" : "この端末では通知を受け取っていません。")}
      </p>
      {on ? (
        <button type="button" className="btn-secondary" onClick={turnOff} disabled={pending}>
          {t(pending ? "設定中…" : "この端末の通知を止める")}
        </button>
      ) : (
        <>
          <p>{t("押すと、スマホが許可を求めます。「許可」を選んでください。")}</p>
          <button type="button" className="btn-primary w-full" onClick={turnOn} disabled={pending}>
            {t(pending ? "設定中…" : "通知を受け取る")}
          </button>
        </>
      )}
      <FieldError id="push-error" message={error} />
    </div>
  );
}
