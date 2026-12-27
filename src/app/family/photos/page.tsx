import { FamilyFrame } from "@/components/family/family-frame";
import { ConsentText } from "@/components/consent-text";
import { PhotoBoard } from "@/components/photo/photo-board";
import { ConsentForm, WithdrawButton } from "@/components/photo/photo-controls";
import { PhotoUpload } from "@/components/photo/photo-upload";
import { todayInTokyo } from "@/lib/assignments";
import { CONSENT_VERSION, consentText } from "@/lib/consent";
import { getPhotoConsent, listPhotoSessions } from "@/lib/queries";
import { formatDateTime } from "@/lib/submissions";

export default async function FamilyPhotosPage({ searchParams }: PageProps<"/family/photos">) {
  const { player: requested, left, right } = await searchParams;
  return (
    <FamilyFrame path="/family/photos" requested={requested}>
      {async (player) => {
        const [consent, sessions] = await Promise.all([
          getPhotoConsent(player.id),
          listPhotoSessions(player.id),
        ]);
        return (
          <>
            {!player.ended_at &&
              (consent ? (
                <PhotoUpload key={player.id} playerId={player.id} today={todayInTokyo()} />
              ) : (
                <section className="card space-y-4">
                  <h2 className="text-lg font-bold">写真を登録する前に</h2>
                  <p>写真の登録には、保護者の同意が必要です。次の説明を読んでください。</p>
                  <ConsentText version={CONSENT_VERSION} sections={consentText(CONSENT_VERSION)} />
                  <ConsentForm key={player.id} playerId={player.id} playerName={player.name} />
                </section>
              ))}
            {(consent || sessions.length > 0) && (
              <PhotoBoard
                sessions={sessions}
                playerId={player.id}
                side="family"
                left={left}
                right={right}
              />
            )}
            {consent && (
              <section className="card space-y-4">
                <h2 className="text-lg font-bold">写真への同意</h2>
                <p>{formatDateTime(consent.agreed_at)}に同意済みです。</p>
                <details>
                  <summary className="flex min-h-11 cursor-pointer items-center font-bold text-brand">
                    説明文を読み返す
                  </summary>
                  <ConsentText version={consent.version} sections={consentText(consent.version)} />
                </details>
                <WithdrawButton playerId={player.id} />
              </section>
            )}
          </>
        );
      }}
    </FamilyFrame>
  );
}
