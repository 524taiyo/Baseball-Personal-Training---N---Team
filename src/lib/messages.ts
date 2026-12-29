export const MESSAGE_MAX_LENGTH = 1000;
/** 最初に出す件数。それより前は「以前の連絡を見る」で開く */
export const RECENT_MESSAGES = 50;

export function validateMessage(body: string): string | undefined {
  if (!body.trim()) return "連絡の内容を入力してください。";
  if (body.trim().length > MESSAGE_MAX_LENGTH) {
    return `連絡は${MESSAGE_MAX_LENGTH}文字以内にしてください。`;
  }
}

type Thread = {
  coach_id: string;
  coach_name: string | null;
  unread_from_coach: number;
};
type Coach = { coach_id: string; profile: { display_name: string } | null };

/** 今の担当コーチ全員と、連絡が残っている以前のコーチ。未読のある相手を上に出す */
export function listContacts(coaches: Coach[], threads: Thread[]) {
  const current = coaches.map(({ coach_id, profile }) => ({
    id: coach_id,
    name: profile?.display_name ?? "コーチ",
    unread: threads.find((thread) => thread.coach_id === coach_id)?.unread_from_coach ?? 0,
    former: false,
  }));
  const former = threads
    .filter(({ coach_id }) => !coaches.some((coach) => coach.coach_id === coach_id))
    .map(({ coach_id, coach_name, unread_from_coach }) => ({
      id: coach_id,
      name: coach_name ?? "以前の担当コーチ",
      unread: unread_from_coach,
      former: true,
    }));
  return [...current, ...former].sort((a, b) => Number(b.unread > 0) - Number(a.unread > 0));
}
