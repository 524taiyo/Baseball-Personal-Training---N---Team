import { beforeAll, describe, expect, it } from "vitest";
import {
  admin,
  anonymous,
  createPlayer,
  createUser,
  dateFromToday,
  menuIds,
  newToken,
  playerFields,
  type Client,
  type TestUser,
} from "./local-supabase";

const DENIED = "42501";

let manager: TestUser, coach: TestUser, otherCoach: TestUser;
let guardian: TestUser, otherGuardian: TestUser, nobody: TestUser;
let player: string, otherPlayer: string, issue: string, assignment: string;
let menus: string[];

beforeAll(async () => {
  [manager, coach, otherCoach, guardian, otherGuardian, nobody] = await Promise.all([
    createUser("管理者", ["admin"]),
    createUser("コーチ", ["coach"]),
    createUser("別コーチ", ["coach"]),
    createUser("保護者", ["guardian"]),
    createUser("別保護者", ["guardian"]),
    createUser("権限なし", []),
  ]);
  player = await createPlayer("担当選手", { coach, guardian });
  otherPlayer = await createPlayer("別の選手", { coach: otherCoach, guardian: otherGuardian });
  menus = await menuIds(3);
  issue = (
    await admin
      .from("player_issues")
      .insert({ player_id: player, category: "technical", description: "軸足が不安定" })
      .select("id")
      .single()
  ).data!.id;
  assignment = await deliver(coach.client, player, 0);
});

async function deliver(client: Client, playerId: string, days: number, ids = menus.slice(0, 2)) {
  const { data, error } = await client.rpc("create_assignment", {
    p_player_id: playerId,
    p_menu_ids: ids,
    p_start_date: dateFromToday(days),
    p_weeks: 1,
    p_comment: "コメント",
  });
  if (error) throw error;
  return data;
}

const TABLES = [
  "profiles",
  "user_roles",
  "players",
  "guardian_players",
  "coach_players",
  "player_issues",
  "training_menus",
  "training_assignments",
  "training_assignment_items",
  "invitations",
] as const;

describe("未ログイン", () => {
  it.each(TABLES)("%s を読めない", async (table) => {
    const { data, error } = await anonymous().from(table).select("*");
    expect(data ?? []).toEqual([]);
    expect(error?.code).toBe(DENIED);
  });
  it("利用登録も配信もできない", async () => {
    const signUp = await anonymous().auth.signUp({ email: "x@example.com", password: "password-123" });
    expect(signUp.error).not.toBeNull();
    await expect(deliver(anonymous(), player, 20)).rejects.toMatchObject({ code: DENIED });
  });
});

describe("選手に関わりのない人", () => {
  it.each([
    ["別の保護者", () => otherGuardian],
    ["担当外のコーチ", () => otherCoach],
    ["権限のない利用者", () => nobody],
  ])("%sは選手の情報を読み書きできない", async (_, who) => {
    const { client } = who();
    const reads = await Promise.all([
      client.from("players").select("id").eq("id", player),
      client.from("player_issues").select("id").eq("player_id", player),
      client.from("guardian_players").select("*").eq("player_id", player),
      client.from("coach_players").select("*").eq("player_id", player),
      client.from("training_assignments").select("id").eq("player_id", player),
      client.from("training_assignment_items").select("id").eq("assignment_id", assignment),
      client.from("profiles").select("id").eq("id", guardian.id),
    ]);
    reads.forEach((read) => expect(read).toMatchObject({ data: [], error: null }));

    const update = await client.from("players").update({ name: "改ざん" }).eq("id", player).select();
    expect(update.data).toEqual([]);
    const cancel = await client
      .from("training_assignments")
      .update({ canceled_at: new Date().toISOString() })
      .eq("id", assignment)
      .select();
    expect(cancel.data).toEqual([]);
    const add = await client
      .from("player_issues")
      .insert({ player_id: player, category: "technical", description: "x" });
    expect(add.error?.code).toBe(DENIED);
    await expect(deliver(client, player, 20)).rejects.toMatchObject({ code: DENIED });
  });
  it("権限のない利用者はメニューも読めない", async () => {
    expect((await nobody.client.from("training_menus").select("id")).data).toEqual([]);
  });
});

describe("保護者", () => {
  it("自分の子の情報と、配信されたメニューだけを読める", async () => {
    const { data: players } = await guardian.client.from("players").select("id");
    expect(players).toEqual([{ id: player }]);
    const { data: visible } = await guardian.client.from("training_menus").select("id");
    expect(visible!.map((menu) => menu.id).sort()).toEqual(menus.slice(0, 2).sort());
    const { data: names } = await guardian.client.from("profiles").select("display_name");
    expect(names!.map((row) => row.display_name).sort()).toEqual(["コーチ", "保護者"]);
  });
  it("基本情報は編集でき、課題・配信・紐付けは変更できない", async () => {
    const { client } = guardian;
    const update = await client.from("players").update({ height_cm: 151.5 }).eq("id", player).select();
    expect(update.data).toMatchObject([{ height_cm: 151.5 }]);
    const issues = await client.from("player_issues").update({ description: "x" }).eq("id", issue).select();
    expect(issues.data).toEqual([]);
    expect((await client.from("player_issues").delete().eq("id", issue).select()).data).toEqual([]);
    await expect(deliver(client, player, 20)).rejects.toMatchObject({ code: DENIED });
    const link = await client
      .from("guardian_players")
      .insert({ guardian_id: guardian.id, player_id: otherPlayer });
    expect(link.error?.code).toBe(DENIED);
    const role = await client.from("user_roles").insert({ user_id: guardian.id, role: "admin" });
    expect(role.error?.code).toBe(DENIED);
  });
  it("選手の登録も招待もできない", async () => {
    const { p_kind, ...rest } = { p_kind: "guardian" as const, p_token_hash: newToken().hash };
    const invite = await guardian.client.rpc("create_invitation", { ...rest, p_kind, p_player_id: player });
    expect(invite.error?.code).toBe(DENIED);
    const create = await guardian.client.rpc("create_player", newPlayer);
    expect(create.error?.code).toBe(DENIED);
  });
});

const newPlayer = {
  p_name: "新しい選手",
  p_positions: ["投手"],
  p_throws: playerFields.throws,
  p_bats: playerFields.bats,
  p_height_cm: 150,
  p_weight_kg: 40,
  p_current_speed_kmh: 90,
  p_target_speed_kmh: 100,
  p_injury_notes: "",
};

describe("コーチ", () => {
  it("登録した選手の担当になる", async () => {
    const { data: id } = await otherCoach.client.rpc("create_player", newPlayer);
    const { data } = await otherCoach.client.from("coach_players").select("*").eq("player_id", id!);
    expect(data).toEqual([{ coach_id: otherCoach.id, player_id: id }]);
  });
  it("重なる期間・過去の開始日・メニューなしの配信はDBが拒否する", async () => {
    await expect(deliver(coach.client, player, 6)).rejects.toMatchObject({ code: "23P01" });
    await expect(deliver(coach.client, player, -30)).rejects.toMatchObject({ code: DENIED });
    await expect(deliver(coach.client, player, 30, [])).rejects.toMatchObject({ code: "22023" });
  });
  it("同時に配信しても1件だけ成功する", async () => {
    const results = await Promise.allSettled(
      Array.from({ length: 5 }, () => deliver(coach.client, player, 60)),
    );
    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
  });
  it("取り消すと保護者から見えず、同じ期間に再配信でき、取り消しは戻せない", async () => {
    const id = await deliver(coach.client, player, 100);
    const cancel = (value: string | null) =>
      coach.client.from("training_assignments").update({ canceled_at: value }).eq("id", id).select();
    expect((await cancel(new Date().toISOString())).data).toHaveLength(1);
    const seen = await guardian.client.from("training_assignments").select("id").eq("id", id);
    expect(seen.data).toEqual([]);
    expect((await cancel(null)).data ?? []).toEqual([]);
    await expect(deliver(coach.client, player, 100)).resolves.toBeTruthy();
  });
  it("配信済みの内容や他人名義の配信は書き換えられない", async () => {
    const edit = await coach.client
      .from("training_assignments")
      .update({ comment: "変更" } as never)
      .eq("id", assignment);
    expect(edit.error?.code).toBe(DENIED);
    const forged = await coach.client.from("training_assignments").insert({
      player_id: player,
      coach_id: otherCoach.id,
      start_date: dateFromToday(200),
      end_date: dateFromToday(206),
    });
    expect(forged.error?.code).toBe(DENIED);
  });
  it("コーチは招待できない", async () => {
    for (const p_kind of ["coach", "owner"] as const) {
      const invite = await coach.client.rpc("create_invitation", {
        p_token_hash: newToken().hash,
        p_kind,
      });
      expect(invite.error?.code).toBe(DENIED);
    }
  });
});

describe("管理者", () => {
  it("全選手を読めるが、担当でなければ編集・配信できない", async () => {
    const { data } = await manager.client.from("players").select("id").in("id", [player, otherPlayer]);
    expect(data).toHaveLength(2);
    const update = await manager.client.from("players").update({ name: "x" }).eq("id", player).select();
    expect(update.data).toEqual([]);
    await expect(deliver(manager.client, player, 20)).rejects.toMatchObject({ code: DENIED });
  });
});

describe("招待", () => {
  const accept = (hash: string, user: TestUser) =>
    admin.rpc("accept_invitation", { p_token_hash: hash, p_user_id: user.id });

  it("担当コーチの招待で保護者が紐付き、2回目は使えない", async () => {
    const { hash } = newToken();
    const target = { p_token_hash: hash, p_kind: "guardian", p_player_id: player } as const;
    expect((await otherCoach.client.rpc("create_invitation", target)).error?.code).toBe(DENIED);
    expect((await coach.client.rpc("create_invitation", target)).error).toBeNull();

    const [mother, father] = await Promise.all([createUser("母", []), createUser("父", [])]);
    const results = await Promise.all([accept(hash, mother), accept(hash, father)]);
    expect(results.filter((result) => !result.error)).toHaveLength(1);
    const winner = results[0]!.error ? father : mother;
    expect((await winner.client.from("players").select("id")).data).toEqual([{ id: player }]);
  });
  it("期限切れは使えない", async () => {
    const { hash } = newToken();
    await admin.from("invitations").insert({
      token_hash: hash,
      kind: "coach",
      expires_at: new Date(Date.now() - 1000).toISOString(),
    });
    expect((await accept(hash, nobody)).error?.code).toBe("P0002");
  });
  it("招待の承認と再設定は、利用者が直接呼び出せない", async () => {
    const { hash } = newToken();
    const direct = await manager.client.rpc("accept_invitation", {
      p_token_hash: hash,
      p_user_id: manager.id,
    });
    expect(direct.error?.code).toBe(DENIED);
    const reset = await manager.client.rpc("consume_password_reset", { p_token_hash: hash });
    expect(reset.error?.code).toBe(DENIED);
    expect((await manager.client.from("invitations").select("*")).error?.code).toBe(DENIED);
  });
});

describe("パスワード再設定", () => {
  const issue = (by: TestUser, target: TestUser) =>
    by.client.rpc("create_invitation", {
      p_token_hash: newToken().hash,
      p_kind: "password_reset",
      p_target_user_id: target.id,
    });

  it("コーチは担当選手だけの保護者に限り発行できる", async () => {
    expect((await issue(coach, guardian)).error).toBeNull();
    expect((await issue(coach, otherGuardian)).error?.code).toBe(DENIED);
    expect((await issue(coach, manager)).error?.code).toBe(DENIED);
    expect((await issue(manager, otherGuardian)).error).toBeNull();

    const shared = await createUser("兄弟の保護者", ["guardian"]);
    await admin.from("guardian_players").insert([
      { guardian_id: shared.id, player_id: player },
      { guardian_id: shared.id, player_id: otherPlayer },
    ]);
    expect((await issue(coach, shared)).error?.code).toBe(DENIED);

    const both = await createUser("管理者兼保護者", ["guardian", "admin"]);
    await admin.from("guardian_players").insert({ guardian_id: both.id, player_id: player });
    expect((await issue(coach, both)).error?.code).toBe(DENIED);
  });
});
