import Link from "next/link";

const sides = [
  { href: "/coach", title: "コーチ", body: "選手を選んで、練習メニューを配信します。" },
  { href: "/family", title: "保護者・選手", body: "コーチから届いた練習メニューを確認します。" },
];

export default function HomePage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">どちらの画面を使いますか？</h1>
      <ul className="space-y-4">
        {sides.map(({ href, title, body }) => (
          <li key={href}>
            <Link href={href} className="card block hover:border-brand">
              <span className="block text-lg font-bold text-brand">{title}</span>
              <span className="mt-1 block text-slate-700">{body}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
