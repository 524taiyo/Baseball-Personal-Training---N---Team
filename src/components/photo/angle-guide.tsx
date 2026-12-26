import type { Angle } from "@/lib/photos";

/** 立ち方の見本。横は体の厚みだけ、背面は顔のない絵にする */
export function AngleGuide({ angle }: { angle: Angle }) {
  const side = angle === "side";
  return (
    <svg
      viewBox="0 0 60 130"
      aria-hidden="true"
      className="mx-auto h-28 fill-slate-200 stroke-slate-500"
      strokeWidth="2"
      strokeLinejoin="round"
    >
      <circle cx="30" cy="16" r="10" />
      {side ? (
        <>
          <path d="M39 14l4 4-4 1z" />
          <path d="M24 28h12l1 40H23z" />
          <path d="M24 68h12l-1 18h-10z" className="fill-slate-300" />
          <path d="M26 86h8l-1 34h7v4H26z" />
          <path d="M27 32h6v38h-6z" />
        </>
      ) : (
        <>
          <path d="M18 28h24l3 10-5 2v28H20V40l-5-2z" />
          <path d="M15 38l5 2-4 30h-5z" />
          <path d="M45 38l-5 2 4 30h5z" />
          <path d="M20 68h20v18h-9v-8h-2v8h-9z" className="fill-slate-300" />
          <path d="M21 86h7v36h-8z" />
          <path d="M32 86h7l1 36h-8z" />
          {angle === "front" && (
            <path d="M26 15v1M34 15v1M27 20q3 2 6 0" fill="none" strokeLinecap="round" />
          )}
        </>
      )}
    </svg>
  );
}
