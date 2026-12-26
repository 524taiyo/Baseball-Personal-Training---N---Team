import { inputClass } from "@/components/ui";
import { consentText } from "@/lib/consent";
import { angleLabels, angles, formatTakenOn } from "@/lib/photos";
import type { PhotoSession } from "@/lib/queries";
import { DeletePhotosButton, EvaluationForm } from "./photo-controls";

type Side = "coach" | "family";
type Param = string | string[] | undefined;

function Photo({ session, angle }: { session: PhotoSession; angle: (typeof angles)[number] }) {
  const photo = session.photos.find((item) => item.angle === angle);
  if (!photo?.url) {
    return (
      <p className="flex aspect-[3/4] items-center justify-center rounded-lg bg-slate-100 text-sm text-slate-600">
        なし
      </p>
    );
  }
  return (
    <a href={photo.url} target="_blank" rel="noreferrer">
      {/* eslint-disable-next-line @next/next/no-img-element -- 期限付きの非公開URLを、最適化の保存先に残さない */}
      <img
        src={photo.url}
        alt={`${formatTakenOn(session.taken_on)}の${angleLabels[angle]}`}
        className="aspect-[3/4] w-full rounded-lg bg-slate-100 object-contain"
      />
    </a>
  );
}

/** 2つの撮影日を選んで、同じ向きを左右に並べる */
function Comparison({
  sessions,
  playerId,
  left,
  right,
}: {
  sessions: PhotoSession[];
  playerId: string;
  left: Param;
  right: Param;
}) {
  // 新しい順に並んでいるので、初めは「前回」と「最新」を比べる
  const older = sessions.find(({ id }) => id === left) ?? sessions[1]!;
  const newer = sessions.find(({ id }) => id === right) ?? sessions[0]!;
  const shownAngles = angles.filter((angle) =>
    [older, newer].some(({ photos }) => photos.some((photo) => photo.angle === angle)),
  );
  const select = (name: string, label: string, value: string) => (
    <div>
      <label htmlFor={name} className="font-bold">
        {label}
      </label>
      <select id={name} name={name} defaultValue={value} key={value} className={inputClass}>
        {sessions.map(({ id, taken_on }) => (
          <option key={id} value={id}>
            {/* 375px 幅の半分でも切れない短い形 */}
            {taken_on.replaceAll("-", "/")}
          </option>
        ))}
      </select>
    </div>
  );
  return (
    <section className="card space-y-4">
      <h2 className="text-lg font-bold">並べて比べる</h2>
      <form className="space-y-3">
        <input type="hidden" name="player" value={playerId} />
        <div className="grid grid-cols-2 gap-3">
          {select("left", "左", older.id)}
          {select("right", "右", newer.id)}
        </div>
        <button type="submit" className="btn-secondary w-full">
          この2日を比べる
        </button>
      </form>
      {shownAngles.map((angle) => (
        <div key={angle} className="space-y-1">
          <h3 className="font-bold">{angleLabels[angle]}</h3>
          <div className="grid grid-cols-2 gap-3">
            {[older, newer].map((session, index) => (
              <div key={index} className="space-y-1">
                <Photo session={session} angle={angle} />
                <p className="text-center text-sm text-slate-600">
                  {formatTakenOn(session.taken_on)}
                </p>
              </div>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}

export function PhotoBoard({
  sessions,
  playerId,
  side,
  left,
  right,
}: {
  sessions: PhotoSession[];
  playerId: string;
  side: Side;
  left: Param;
  right: Param;
}) {
  const withPhotos = sessions.filter(({ photos }) => photos.length > 0);
  return (
    <>
      {withPhotos.length > 1 && (
        <Comparison sessions={withPhotos} playerId={playerId} left={left} right={right} />
      )}
      <section className="space-y-3">
        <h2 className="text-lg font-bold">撮影日ごとの写真と評価</h2>
        {sessions.length === 0 && (
          <p className="card text-slate-700">登録された写真はまだありません。</p>
        )}
        <ul className="space-y-4">
          {sessions.map((session) => {
            const date = formatTakenOn(session.taken_on);
            return (
              <li key={session.id} className="card space-y-4">
                <h3 className="font-bold">{date}</h3>
                {session.photos.length > 0 ? (
                  <div className="grid grid-cols-3 gap-2">
                    {angles.map((angle) => (
                      <Photo key={angle} session={session} angle={angle} />
                    ))}
                  </div>
                ) : (
                  <p className="text-slate-700">写真は消去済みです。</p>
                )}
                {side === "coach" ? (
                  <EvaluationForm sessionId={session.id} date={date} evaluation={session.evaluation} />
                ) : (
                  <div>
                    <p className="font-bold">コーチの評価</p>
                    <p className="whitespace-pre-wrap">
                      {session.evaluation ?? (
                        <span className="text-slate-700">まだありません。</span>
                      )}
                    </p>
                  </div>
                )}
                {session.photos.length > 0 && (
                  <DeletePhotosButton
                    sessionId={session.id}
                    date={date}
                    hasEvaluation={session.evaluation !== null}
                  />
                )}
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}

export function ConsentText({ version }: { version: number }) {
  return (
    <div className="space-y-3">
      <p className="rounded-lg bg-amber-50 p-3 text-sm">
        この説明文は下書きです（第{version}版）。専門家の確認が済むまで、架空の選手だけに使います。
      </p>
      {consentText(version).map(({ title, body }) => (
        <div key={title}>
          <h3 className="font-bold">{title}</h3>
          <p>{body}</p>
        </div>
      ))}
    </div>
  );
}
