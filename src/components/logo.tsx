/** ホームベースと上向きの矢印のロゴ。濃い緑の面に置く。同じ形のアイコン画像が public/ と src/app/ にある */
export function Logo({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="8 10 84 84" className={className}>
      <path d="M10 12H90V56L50 92L10 56Z" className="fill-white" />
      <path
        d="M27 54L50 31L73 54"
        className="fill-none stroke-board"
        strokeWidth="12"
        strokeLinecap="square"
      />
      <path d="M50 60L62 72H38Z" className="fill-accent" />
    </svg>
  );
}
