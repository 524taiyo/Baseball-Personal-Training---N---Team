type Coaches = { profile: { id: string } | null }[];

/**
 * 配信・返信・評価を変えられるか。変えられるのは書いた本人で、
 * 本人が担当を外れたら残りの担当が引き継ぐ（DBの can_take_over と同じ）
 */
export function canTakeOver(authorId: string | null, viewerId: string, coaches: Coaches) {
  return authorId === viewerId || !coaches.some(({ profile }) => profile?.id === authorId);
}
