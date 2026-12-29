/** 動画とメニューを登録できる側 */
export type Side = "admin" | "coach";
type Owned = { created_by: string | null };

/** メニューとタグ。管理者は全部、コーチは自分が追加したものだけ直せる */
export function canEdit(side: Side, viewerId: string, item: Owned): boolean {
  return side === "admin" || item.created_by === viewerId;
}

/** ほかの人のドリルで使っている動画は、コーチには直せない。ほかの人のメニューまで変わるため */
export function canEditVideo(
  side: Side,
  viewerId: string,
  video: Owned & { menus: Owned[] },
): boolean {
  return [video, ...video.menus].every((item) => canEdit(side, viewerId, item));
}
