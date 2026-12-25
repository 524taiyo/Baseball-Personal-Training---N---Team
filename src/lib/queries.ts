import "server-only";
import { createClient } from "@/lib/supabase/server";

// 見える範囲はRLSで決まる。ただし管理者を兼ねる人には全選手が見えるため、
// コーチ・保護者の画面では担当・自分の子への絞り込みも行う。

const ASSIGNMENTS = `
  id, player_id, start_date, end_date, comment, canceled_at,
  items:training_assignment_items (
    id, position,
    menu:training_menus (id, name, category, purpose)
  )
` as const;

export async function listCoachPlayers(coachId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("players")
    .select(
      `id, name, positions,
       coach_players!inner (coach_id),
       issues:player_issues (id, description),
       assignments:training_assignments (start_date, end_date, canceled_at)`,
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
    .select("id, name, guardian_players!inner (guardian_id)")
    .eq("guardian_players.guardian_id", guardianId)
    .order("name");
  if (error) throw error;
  return data;
}

export async function getPlayer(playerId: string) {
  if (!isUuid(playerId)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("players")
    .select(
      `id, name, positions, throws, bats, height_cm, weight_kg,
       current_speed_kmh, target_speed_kmh, injury_notes,
       issues:player_issues (id, category, description, created_at),
       coaches:coach_players (profile:profiles (id, display_name)),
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
      `id,
       menu:training_menus (name, category, purpose, instructions),
       assignment:training_assignments!inner (player_id, start_date, end_date, comment, canceled_at)`,
    )
    .eq("id", itemId)
    .maybeSingle();
  if (error) throw error;
  if (!data || data.assignment.canceled_at) return null;
  const children = await listGuardianPlayers(guardianId);
  return children.some(({ id }) => id === data.assignment.player_id) ? data : null;
}

export async function listMenus() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("training_menus")
    .select("id, name, category, purpose")
    .order("name");
  if (error) throw error;
  return data;
}
export type MenuSummary = Awaited<ReturnType<typeof listMenus>>[number];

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
  const { data, error } = await supabase.from("players").select("id, name, positions").order("name");
  if (error) throw error;
  return data;
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);
}
