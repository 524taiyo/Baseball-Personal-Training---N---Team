import { InviteButton } from "@/components/invite-button";
import { getT } from "@/lib/i18n/server";
import type { PlayerDetail } from "@/lib/queries";

export async function Guardians({ player }: { player: PlayerDetail }) {
  const t = await getT();
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-bold">{t("保護者")}</h2>
      <div className="card space-y-4">
        {player.guardians.length === 0 && <p>{t("まだ登録されていません。")}</p>}
        {player.guardians.map(
          ({ profile }) =>
            profile && (
              <div key={profile.id} className="space-y-2 border-b border-slate-200 pb-4">
                <p className="font-bold">{profile.display_name}</p>
                <InviteButton
                  target={{ kind: "password_reset", userId: profile.id }}
                  label={t("パスワード再設定リンクを発行する")}
                  note={t("{name}さんに送るリンク", { name: profile.display_name })}
                />
              </div>
            ),
        )}
        <InviteButton
          target={{ kind: "guardian", playerId: player.id }}
          label={t("保護者の招待リンクを発行する")}
          note={t("{name}さんの保護者に送るリンク", { name: player.name })}
        />
      </div>
    </section>
  );
}
