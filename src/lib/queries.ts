import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

// 見える範囲はRLSで決まる。ただし管理者を兼ねる人には全選手が見えるため、
// コーチ・保護者の画面では担当・自分の子への絞り込みも行う。

const ASSIGNMENTS = `
  id, player_id, coach_id, start_date, end_date, comment, canceled_at,
  coach:profiles (display_name),
  items:training_assignment_items (
    id, position,
    menu:training_menus (id, name, areas, purpose)
  )
` as const;

const MENU = `
  id, name, areas, purpose, instructions, start_seconds, end_seconds, archived_at, created_by,
  video:videos (id, provider, external_id, title),
  tags:training_menu_tags (tag_id)
` as const;

export async function listCoachPlayers(coachId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("players")
    .select(
      `id, name, positions, ended_at,
       consents:player_consents (version),
       coach_players!inner (coach_id),
       issues:player_issues (id, description),
       assignments:training_assignments (coach_id, start_date, end_date, canceled_at)`,
    )
    .eq("coach_players.coach_id", coachId)
    .order("name");
  if (error) throw error;
  return data;
}

export async function listGuardianPlayers(guardianId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("players")
    .select(
      `id, name, positions, throws, bats, current_speed_kmh, target_speed_kmh, ended_at,
       guardian_players!inner (guardian_id),
       coaches:coach_players (coach_id, areas, profile:profiles (display_name)),
       consents:player_consents (version)`,
    )
    .eq("guardian_players.guardian_id", guardianId)
    .order("name");
  if (error) throw error;
  return data;
}

export type GuardianPlayer = Awaited<ReturnType<typeof listGuardianPlayers>>[number];

export async function getPlayer(playerId: string) {
  if (!isUuid(playerId)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("players")
    .select(
      `id, name, positions, throws, bats, height_cm, weight_kg,
       current_speed_kmh, target_speed_kmh, injury_notes, ended_at,
       consents:player_consents (version, agreed_at),
       issues:player_issues (id, category, description, created_at, tags:player_issue_tags (tag_id)),
       coaches:coach_players (areas, profile:profiles (id, display_name)),
       guardians:guardian_players (profile:profiles (id, display_name))`,
    )
    .eq("id", playerId)
    .order("created_at", { referencedTable: "player_issues" })
    .maybeSingle();
  if (error) throw error;
  return data;
}
export type PlayerDetail = NonNullable<Awaited<ReturnType<typeof getPlayer>>>;

export async function getCoachPlayer(coachId: string, playerId: string) {
  const player = await getPlayer(playerId);
  return player?.coaches.some(({ profile }) => profile?.id === coachId) ? player : null;
}

export async function listAssignments(playerId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("training_assignments")
    .select(ASSIGNMENTS)
    .eq("player_id", playerId)
    .order("position", { referencedTable: "training_assignment_items" });
  if (error) throw error;
  return data;
}
export type AssignmentDetail = Awaited<ReturnType<typeof listAssignments>>[number];

/** 保護者向け。取り消した配信は、管理者を兼ねる人にも見せない */
export async function listFamilyAssignments(playerId: string) {
  return (await listAssignments(playerId)).filter((assignment) => !assignment.canceled_at);
}

export async function getFamilyItem(guardianId: string, itemId: string) {
  if (!isUuid(itemId)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("training_assignment_items")
    .select(
      `id, menu_id,
       menu:training_menus (
         name, areas, purpose, instructions, start_seconds, end_seconds,
         video:videos (provider, external_id)
       ),
       assignment:training_assignments!inner (
         player_id, start_date, end_date, comment, canceled_at,
         coach:profiles (display_name),
         player:players (ended_at)
       )`,
    )
    .eq("id", itemId)
    .maybeSingle();
  if (error) throw error;
  if (!data || data.assignment.canceled_at) return null;
  const children = await listGuardianPlayers(guardianId);
  return children.some(
    ({ id, consents }) => id === data.assignment.player_id && consents.length > 0,
  )
    ? data
    : null;
}

export async function listMenus() {
  const supabase = await createClient();
  const { data, error } = await supabase.from("training_menus").select(MENU).order("name");
  if (error) throw error;
  return data;
}
export type MenuSummary = Awaited<ReturnType<typeof listMenus>>[number];

export async function listActiveMenus() {
  return (await listMenus()).filter((menu) => !menu.archived_at);
}

export async function getMenu(menuId: string) {
  if (!isUuid(menuId)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("training_menus")
    .select(MENU)
    .eq("id", menuId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function listTags() {
  const supabase = await createClient();
  const { data, error } = await supabase.from("tags").select("id, name").order("name");
  if (error) throw error;
  return data;
}

export async function listTagsWithUsage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tags")
    .select(
      "id, name, created_by, menus:training_menu_tags (count), issues:player_issue_tags (count)",
    )
    .order("name");
  if (error) throw error;
  return data.map(({ menus, issues, ...tag }) => ({
    ...tag,
    menuCount: menus[0]?.count ?? 0,
    issueCount: issues[0]?.count ?? 0,
  }));
}

const VIDEO = `
  id, provider, external_id, title, source, created_by,
  menus:training_menus (id, name, areas, start_seconds, end_seconds, archived_at, created_by)
` as const;

export async function listVideos() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("videos")
    .select(VIDEO)
    .order("title")
    .order("start_seconds", { referencedTable: "training_menus" });
  if (error) throw error;
  return data;
}
export type VideoDetail = Awaited<ReturnType<typeof listVideos>>[number];

export async function getVideo(videoId: string) {
  if (!isUuid(videoId)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("videos")
    .select(VIDEO)
    .eq("id", videoId)
    .order("start_seconds", { referencedTable: "training_menus" })
    .maybeSingle();
  if (error) throw error;
  return data;
}

const SUBMISSION = `
  id, player_id, menu_id, storage_path, created_at, feedback, feedback_at, feedback_by, feedback_read_at,
  replier:profiles!feedback_by (display_name),
  menu:training_menus (name)
` as const;

export async function listSubmissions(playerId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("video_submissions")
    .select(SUBMISSION)
    .eq("player_id", playerId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}

/** 1つのドリルへの提出（新しい順）。動画には15分だけ有効なURLを付ける */
export async function listDrillSubmissions(playerId: string, menuId: string) {
  if (!isUuid(menuId)) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("video_submissions")
    .select(SUBMISSION)
    .eq("player_id", playerId)
    .eq("menu_id", menuId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  const paths = data.flatMap(({ storage_path }) => storage_path ?? []);
  const signed =
    paths.length > 0
      ? await supabase.storage.from("submissions").createSignedUrls(paths, 15 * 60)
      : { data: [], error: null };
  if (signed.error) throw signed.error;
  return data.map((submission) => ({
    ...submission,
    url: signed.data.find(({ path }) => path && path === submission.storage_path)?.signedUrl,
  }));
}
export type Submission = Awaited<ReturnType<typeof listDrillSubmissions>>[number];

export async function listUnreviewed(coachId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("video_submissions")
    .select(
      `id, menu_id, created_at,
       menu:training_menus (name),
       player:players!inner (id, name, coach_players!inner (coach_id))`,
    )
    .eq("player.coach_players.coach_id", coachId)
    .is("feedback", null)
    .not("storage_path", "is", null)
    .order("created_at");
  if (error) throw error;
  return data;
}

export async function getPhotoConsent(playerId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("photo_consents")
    .select("version, agreed_at")
    .eq("player_id", playerId)
    .is("withdrawn_at", null)
    .maybeSingle();
  if (error) throw error;
  return data;
}

/** 撮影日ごとの写真と評価（新しい順）。写真には15分だけ有効なURLを付ける */
export async function listPhotoSessions(playerId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("photo_sessions")
    .select(
      `id, taken_on, evaluation, evaluated_by,
       evaluator:profiles!evaluated_by (display_name),
       photos:body_photos (angle, storage_path)`,
    )
    .eq("player_id", playerId)
    .order("taken_on", { ascending: false });
  if (error) throw error;
  const paths = data.flatMap(({ photos }) => photos.map(({ storage_path }) => storage_path));
  const signed =
    paths.length > 0
      ? await supabase.storage.from("photos").createSignedUrls(paths, 15 * 60)
      : { data: [], error: null };
  if (signed.error) throw signed.error;
  return data.map((session) => ({
    ...session,
    photos: session.photos.map(({ angle, storage_path }) => ({
      angle,
      url: signed.data.find(({ path }) => path === storage_path)?.signedUrl,
    })),
  }));
}
export type PhotoSession = Awaited<ReturnType<typeof listPhotoSessions>>[number];

/** 指導を終えた選手の写真・動画ファイルが、消し切れずに残っているか */
export async function playerFilesRemain(playerId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("player_files_remain", { p_player_id: playerId });
  if (error) throw error;
  return data;
}

export async function listUsers() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, display_name, user_roles (role)")
    .order("display_name");
  if (error) throw error;
  return data;
}

export async function listAllPlayers() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("players")
    .select("id, name, positions, ended_at, consents:player_consents (version)")
    .order("name");
  if (error) throw error;
  return data;
}

/** 新しい方から limit 件を、古い順に返す。more は、それより前があるか */
export async function listMessages(playerId: string, coachId: string, limit = 1000) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("messages")
    .select(
      "id, from_coach, body, created_at, read_at, sender:profiles!messages_sender_id_fkey (display_name)",
    )
    .eq("player_id", playerId)
    .eq("coach_id", coachId)
    .order("created_at", { ascending: false })
    .limit(Math.min(limit + 1, 1000));
  if (error) throw error;
  return { messages: data.slice(0, limit).reverse(), more: data.length > limit };
}

export async function listMessageThreads(playerId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("message_threads", { p_player_id: playerId });
  if (error) throw error;
  return data;
}

/** 球速と体重の記録。古い順 */
export async function listMeasurements(playerId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("player_measurements")
    .select("measured_on, current_speed_kmh, weight_kg")
    .eq("player_id", playerId)
    .order("measured_on");
  if (error) throw error;
  return data;
}

/** 新しい順。通知と同じ内容で、30日で消える */
export const listNotices = cache(async (userId: string) => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("notices")
    .select("id, title, body, url, created_at, read_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw error;
  return data;
});

/** 自分あての未読の連絡がある選手 */
export async function listUnreadPlayers(coachId: string): Promise<Set<string>> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("messages")
    .select("player_id")
    .eq("coach_id", coachId)
    .eq("from_coach", false)
    .is("read_at", null);
  if (error) throw error;
  return new Set(data.map(({ player_id }) => player_id));
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);
}
