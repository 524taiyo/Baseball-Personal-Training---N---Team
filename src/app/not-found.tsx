import Link from "next/link";

export default function NotFound() {
  return (
    <div className="card space-y-4">
      <h1 className="text-xl font-bold">ページが見つかりません</h1>
      <Link href="/" className="btn-secondary">
        最初の画面へ戻る
      </Link>
    </div>
  );
}
