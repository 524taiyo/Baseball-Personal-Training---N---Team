import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import type { Enums } from "@/lib/database.types";
import { createClient } from "@/lib/supabase/server";

export type Role = Enums<"app_role">;
export type Viewer = { id: string; name: string; roles: Role[]; language: string };

export const getViewer = cache(async (): Promise<Viewer | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return null;
  const id = data.claims.sub;
  const [profile, roles] = await Promise.all([
    supabase.from("profiles").select("display_name, language").eq("id", id).maybeSingle(),
    supabase.from("user_roles").select("role").eq("user_id", id),
  ]);
  if (profile.error) throw profile.error;
  if (roles.error) throw roles.error;
  return {
    id,
    name: profile.data?.display_name ?? "",
    language: profile.data?.language ?? "ja",
    roles: roles.data.map(({ role }) => role),
  };
});

export async function requireRole(role: Role): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer) redirect("/login");
  if (!viewer.roles.includes(role)) redirect("/");
  return viewer;
}
