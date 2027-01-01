import { execFileSync } from "node:child_process";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../src/lib/database.types";

// npm run db:start で起動した、PC内のテスト用DBの接続情報を使う
const status = JSON.parse(
  execFileSync("npx", ["supabase", "status", "-o", "json"], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
    shell: process.platform === "win32",
  }),
) as { API_URL: string; PUBLISHABLE_KEY: string; SECRET_KEY: string };
export const LOCAL_URL = status.API_URL;
export const LOCAL_PUBLISHABLE_KEY = status.PUBLISHABLE_KEY;
export const LOCAL_SECRET_KEY = status.SECRET_KEY;
export const PASSWORD = "test-password-1";

export type Client = SupabaseClient<Database>;
export type Role = Database["public"]["Enums"]["app_role"];

const options = { auth: { persistSession: false, autoRefreshToken: false } };
export const admin: Client = createClient<Database>(LOCAL_URL, LOCAL_SECRET_KEY, options);
export const anonymous = (): Client =>
  createClient<Database>(LOCAL_URL, LOCAL_PUBLISHABLE_KEY, options);

export function must<R extends { data: unknown; error: unknown }>(result: R) {
  if (result.error || !result.data) {
    throw new Error(`準備に失敗: ${JSON.stringify(result.error)}`);
  }
  return result.data as NonNullable<Extract<R, { error: null }>["data"]>;
}

export type TestUser = { id: string; email: string; name: string; client: Client };

export async function createUser(name: string, roles: Role[]): Promise<TestUser> {
  const email = `${randomUUID()}@example.com`;
  const { user } = must(
    await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true }),
  );
  const id = user!.id;
  must(await admin.from("profiles").insert({ id, display_name: name }).select());
  if (roles.length > 0) {
    must(await admin.from("user_roles").insert(roles.map((role) => ({ user_id: id, role }))).select());
  }
  const client = anonymous();
  must(await client.auth.signInWithPassword({ email, password: PASSWORD }));
  return { id, email, name, client };
}

export const playerFields = {
  positions: ["投手"],
  throws: "right",
  bats: "left",
  height_cm: 150,
  weight_kg: 42,
  current_speed_kmh: 90,
  target_speed_kmh: 100,
} as const;

/** consent: false なら、名前だけを登録した同意待ちの選手を作る */
export async function createPlayer(
  name: string,
  links: { coach?: TestUser; guardian?: TestUser; consent?: boolean } = {},
): Promise<string> {
  const { id } = must(
    await admin
      .from("players")
      .insert(
        links.consent === false
          ? { name }
          : { ...playerFields, positions: [...playerFields.positions], name },
      )
      .select("id")
      .single(),
  );
  if (links.consent !== false) {
    must(await admin.from("player_consents").insert({ player_id: id, version: 1 }).select());
  }
  if (links.coach) {
    must(await admin.from("coach_players").insert({ coach_id: links.coach.id, player_id: id }).select());
  }
  if (links.guardian) {
    must(
      await admin
        .from("guardian_players")
        .insert({ guardian_id: links.guardian.id, player_id: id })
        .select(),
    );
  }
  return id;
}

export async function menuIds(count: number): Promise<string[]> {
  return must(await admin.from("training_menus").select("id").order("name").limit(count)).map(
    (menu) => menu.id,
  );
}

export function newToken() {
  const token = randomBytes(32).toString("base64url");
  return { token, hash: createHash("sha256").update(token).digest("hex") };
}

export function dateFromToday(days: number): string {
  const today = new Date(Date.now() + 9 * 60 * 60 * 1000);
  today.setUTCDate(today.getUTCDate() + days);
  return today.toISOString().slice(0, 10);
}

/** 画面やAPIから呼べない処理を、テスト用DBの中で直接動かす */
export function runSql(sql: string): string {
  const container = execFileSync("docker", ["ps", "--filter", "name=supabase_db_", "--format", "{{.Names}}"], {
    encoding: "utf8",
  }).trim();
  return execFileSync("docker", ["exec", container, "psql", "-U", "postgres", "-Atc", sql], {
    encoding: "utf8",
  }).trim();
}
