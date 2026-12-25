"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div role="alert" className="card space-y-4">
      <h1 className="text-xl font-bold">画面を表示できませんでした</h1>
      <p>通信の状態を確認して、もう一度お試しください。</p>
      <button type="button" className="btn-primary" onClick={reset}>
        もう一度読み込む
      </button>
    </div>
  );
}
