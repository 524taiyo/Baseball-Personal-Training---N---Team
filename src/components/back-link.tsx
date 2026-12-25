import Link from "next/link";

export function BackLink({ href, children }: { href: string; children: string }) {
  return (
    <Link href={href} className="inline-flex min-h-11 items-center font-bold text-brand hover:underline">
      <span aria-hidden="true">←&nbsp;</span>
      {children}
    </Link>
  );
}
