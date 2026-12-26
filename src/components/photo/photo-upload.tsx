"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type ChangeEvent } from "react";
import { savePhoto } from "@/actions/photos";
import { FieldError, inputClass, Notice } from "@/components/ui";
import { usePrepared } from "@/components/use-prepared";
import { angleLabels, angles, validatePhoto, validateTakenOn, type Angle } from "@/lib/photos";
import { AngleGuide } from "./angle-guide";

type Chosen = Partial<Record<Angle, { photo: Blob; url: string }>>;

const FAILED = "登録できませんでした。電波のよい場所で、もう一度「登録する」を押してください。";
const LONGEST_SIDE = 1600;

export function PhotoUpload({ playerId, today }: { playerId: string; today: string }) {
  const router = useRouter();
  const id = useId();
  const prepared = usePrepared();
  const [takenOn, setTakenOn] = useState(today);
  const [chosen, setChosen] = useState<Chosen>({});
  const [errors, setErrors] = useState<Partial<Record<Angle | "date" | "form", string>>>({});
  const [sending, setSending] = useState<Angle>();
  const [done, setDone] = useState(false);
  const urls = useRef(new Set<string>());

  useEffect(() => {
    const created = urls.current;
    return () => created.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  async function choose(angle: Angle, event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setDone(false);
    const invalid = validatePhoto(file);
    const photo = invalid ? null : await shrink(file);
    if (!photo) {
      const message =
        invalid ?? "この写真を読み取れませんでした。スマートフォンで撮り直すか、別の写真を選んでください。";
      return setErrors((current) => ({ ...current, [angle]: message }));
    }
    const url = URL.createObjectURL(photo);
    urls.current.add(url);
    setErrors((current) => ({ ...current, [angle]: undefined, form: undefined }));
    setChosen((current) => ({ ...current, [angle]: { photo, url } }));
  }

  async function send() {
    const date = validateTakenOn(takenOn, today) ?? undefined;
    const targets = angles.filter((angle) => chosen[angle]);
    const form = targets.length === 0 ? "写真を1枚以上選んでください。" : undefined;
    setErrors({ date, form });
    if (date || form) return;
    try {
      for (const angle of targets) {
        setSending(angle);
        const data = new FormData();
        data.set("takenOn", takenOn);
        data.set("angle", angle);
        data.set("photo", chosen[angle]!.photo, "photo.jpg");
        const result = await savePhoto(playerId, data);
        if (result.error) return setErrors({ form: result.error });
        // 途中で失敗しても、残りだけを送り直せるようにする
        setChosen((current) => ({ ...current, [angle]: undefined }));
      }
      setDone(true);
    } catch {
      setErrors({ form: FAILED });
    } finally {
      setSending(undefined);
      router.refresh();
    }
  }

  return (
    <section className="card space-y-4">
      <h2 className="text-lg font-bold">写真を登録する</h2>
      <ul className="list-disc space-y-1 pl-5 text-slate-700">
        <li>
          <strong>練習着、またはTシャツと短パン</strong>で撮ってください
        </li>
        <li>毎回、同じ場所・同じ距離で、頭から足まで入れると比べやすくなります</li>
        <li>1枚だけでも登録できます。同じ日の同じ向きは、新しい写真に置き換わります</li>
      </ul>
      <div>
        <label htmlFor={`${id}-date`} className="font-bold">
          撮影日
        </label>
        <input
          id={`${id}-date`}
          type="date"
          value={takenOn}
          max={today}
          onChange={(event) => setTakenOn(event.target.value)}
          aria-invalid={Boolean(errors.date)}
          aria-describedby={errors.date ? `${id}-date-error` : undefined}
          className={inputClass}
        />
        <FieldError id={`${id}-date-error`} message={errors.date} />
      </div>
      <ul className="grid grid-cols-3 gap-3">
        {angles.map((angle) => {
          const picked = chosen[angle];
          return (
            <li key={angle} className="space-y-2 text-center">
              <p className="font-bold">{angleLabels[angle]}</p>
              <div className="flex h-36 items-center justify-center overflow-hidden rounded-lg bg-slate-100">
                {picked ? (
                  // eslint-disable-next-line @next/next/no-img-element -- 端末内の写真のため、最適化を通さない
                  <img src={picked.url} alt={`選んだ${angleLabels[angle]}の写真`} className="h-full object-contain" />
                ) : (
                  <AngleGuide angle={angle} />
                )}
              </div>
              <input
                id={`${id}-${angle}`}
                type="file"
                accept="image/*"
                disabled={!prepared || Boolean(sending)}
                onChange={(event) => choose(angle, event)}
                aria-describedby={errors[angle] ? `${id}-${angle}-error` : undefined}
                className="peer sr-only"
              />
              <label
                htmlFor={`${id}-${angle}`}
                className="btn-secondary w-full px-1 text-sm peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand"
              >
                {!prepared ? "準備中…" : picked ? "変える" : "撮る・選ぶ"}
                <span className="sr-only">（{angleLabels[angle]}）</span>
              </label>
            </li>
          );
        })}
      </ul>
      {angles.map((angle) => (
        <FieldError
          key={angle}
          id={`${id}-${angle}-error`}
          message={errors[angle] && `${angleLabels[angle]}：${errors[angle]}`}
        />
      ))}
      <FieldError id={`${id}-form-error`} message={errors.form} />
      <button
        type="button"
        className="btn-primary w-full"
        disabled={!prepared || Boolean(sending)}
        onClick={send}
      >
        {sending ? `${angleLabels[sending]}を登録中…` : "登録する"}
      </button>
      {done && <Notice>写真を登録しました。</Notice>}
    </section>
  );
}

/** 送る前に縮小して JPEG にする。読み取れなければ null */
async function shrink(file: File): Promise<Blob | null> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(1, LONGEST_SIDE / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.naturalWidth * scale);
    canvas.height = Math.round(image.naturalHeight * scale);
    const context = canvas.getContext("2d");
    if (!context) return null;
    context.fillStyle = "white"; // 透明な部分が黒くなるのを防ぐ
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}
