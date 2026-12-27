import { InviteButton } from "@/components/invite-button";
import type { PlayerDetail } from "@/lib/queries";

export function Guardians({ player }: { player: PlayerDetail }) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-bold">保護者</h2>
      <div className="card space-y-4">
        {player.guardians.length === 0 && <p>まだ登録されていません。</p>}
        {player.guardians.map(
          ({ profile }) =>
            profile && (
              <div key={profile.id} className="space-y-2 border-b border-slate-200 pb-4">
                <p className="font-bold">{profile.display_name}</p>
                <InviteButton
                  target={{ kind: "password_reset", userId: profile.id }}
                  label="パスワード再設定リンクを発行する"
                  note={`${profile.display_name}さんに送るリンク`}
                />
              </div>
            ),
        )}
        <InviteButton
          target={{ kind: "guardian", playerId: player.id }}
          label="保護者の招待リンクを発行する"
          note={`${player.name}さんの保護者に送るリンク`}
        />
      </div>
    </section>
  );
}
