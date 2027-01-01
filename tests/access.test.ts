import { beforeAll, describe, expect, it } from "vitest";
import type { Enums } from "../src/lib/database.types";
import {
  admin,
  anonymous,
  createPlayer,
  createUser,
  dateFromToday,
  menuIds,
  newToken,
  playerFields,
  runSql,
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
  "tags",
  "videos",
  "training_menu_tags",
  "player_issue_tags",
  "video_submissions",
  "photo_consents",
  "photo_sessions",
  "body_photos",
  "player_consents",
  "push_devices",
  "push_keys",
  "messages",
  "line_links",
  "notices",
  "player_measurements",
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

describe("通知の送り先と鍵", () => {
  it("ログインしていても、管理者でも、利用者の接続からは読み書きできない", async () => {
    for (const { client, id } of [manager, coach, guardian]) {
      const denied = await Promise.all([
        client.from("push_devices").select("*"),
        client.from("push_keys").select("*"),
        client.from("line_links").select("*"),
        client.from("line_links").insert({ user_id: id, line_user_id: `U${"0".repeat(32)}` }),
        client
          .from("push_devices")
          .insert({ user_id: id, endpoint: "https://web.push.apple.com/x", p256dh: "x", auth: "x" }),
        client.from("push_keys").insert({ public_key: "x", private_key: "x" }),
        client.rpc("ensure_push_keys", { p_public_key: "x", p_private_key: "x" }),
      ]);
      denied.forEach(({ error }) => expect(error?.code).toBe(DENIED));
    }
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

const newPlayer = { p_name: "新しい選手" };

describe("コーチ", () => {
  it("登録した選手の担当になる", async () => {
    const { data: id } = await otherCoach.client.rpc("create_player", newPlayer);
    const { data } = await otherCoach.client.from("coach_players").select("*").eq("player_id", id!);
    expect(data).toMatchObject([{ coach_id: otherCoach.id, player_id: id }]);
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

describe("複数の担当コーチ", () => {
  let shared: string, second: TestUser, parent: TestUser, first: string;
  const all = ["pitching", "conditioning", "batting", "fielding"] as const;
  const change = (
    user: TestUser,
    name: "set_player_coach" | "remove_player_coach",
    target: TestUser,
    areas: Enums<"menu_area">[] = [...all],
  ) => {
    const ids = { p_player_id: shared, p_coach_id: target.id };
    return name === "set_player_coach"
      ? user.client.rpc(name, { ...ids, p_areas: areas })
      : user.client.rpc(name, ids);
  };

  beforeAll(async () => {
    [second, parent] = await Promise.all([
      createUser("2人目", ["coach"]),
      createUser("共通の保護者", ["guardian"]),
    ]);
    shared = await createPlayer("2人が担当", { coach, guardian: parent });
    first = await deliver(coach.client, shared, 0);
  });

  it("担当を変えられるのは管理者だけで、コーチ以外は担当にできず、最後の1人は外せない", async () => {
    for (const user of [coach, second, parent, nobody]) {
      expect((await change(user, "set_player_coach", second)).error?.code).toBe(DENIED);
      expect((await change(user, "remove_player_coach", coach)).error?.code).toBe(DENIED);
    }
    expect((await change(manager, "set_player_coach", parent)).error?.code).toBe(DENIED);
    expect((await change(manager, "remove_player_coach", coach)).error?.code).toBe("55000");
    expect((await second.client.from("players").select("id").eq("id", shared)).data).toEqual([]);
    expect((await change(manager, "set_player_coach", second)).error).toBeNull();
    expect((await second.client.from("players").select("id").eq("id", shared)).data).toHaveLength(1);
  });

  it("同じ期間にそれぞれ配信でき、自分の配信どうしは重ねられず、互いの名前と配信が見える", async () => {
    await deliver(second.client, shared, 0);
    await expect(deliver(second.client, shared, 3)).rejects.toMatchObject({ code: "23P01" });
    for (const { client } of [coach, second, parent]) {
      const { data } = await client
        .from("training_assignments")
        .select("coach:profiles (display_name)")
        .eq("player_id", shared);
      expect(data!.map((row) => row.coach?.display_name).sort()).toEqual(["2人目", "コーチ"]);
    }
  });

  it("配信できるのは担当の分野のメニューだけで、分野を変えられるのは管理者だけ", async () => {
    const add = async (areas: Enums<"menu_area">[]) =>
      (
        await admin
          .from("training_menus")
          .insert({ name: `分野${newToken().token}`, areas, purpose: "目的", instructions: ["立つ"] })
          .select("id")
          .single()
      ).data!.id;
    const [pitching, batting, both] = await Promise.all([
      add(["pitching"]),
      add(["batting"]),
      add(["pitching", "batting"]),
    ]);
    expect((await change(second, "set_player_coach", second)).error?.code).toBe(DENIED);
    expect((await change(manager, "set_player_coach", second, [])).error?.code).toBe("23514");
    expect((await change(manager, "set_player_coach", second, ["batting"])).error).toBeNull();

    await expect(deliver(second.client, shared, 30, [pitching])).rejects.toMatchObject({ code: DENIED });
    // 1つでも分野外があれば、全体を配信しない
    await expect(deliver(second.client, shared, 30, [batting, pitching])).rejects.toMatchObject({
      code: DENIED,
    });
    await expect(deliver(second.client, shared, 30, [batting, both])).resolves.toBeTruthy();
    // もう1人の分野には影響しない
    await expect(deliver(coach.client, shared, 30, [pitching])).resolves.toBeTruthy();

    const direct = await second.client.from("coach_players").update({ areas: [...all] } as never).eq("player_id", shared);
    expect(direct.error?.code).toBe(DENIED);
  });

  it("配信・返信・評価を変えられるのは本人だけで、担当を外れたら残りの担当が引き継ぐ", async () => {
    const { data: submission } = await admin
      .from("video_submissions")
      .insert({ player_id: shared, menu_id: menus[0]!, submitted_by: parent.id })
      .select("id")
      .single();
    const { data: session } = await admin
      .from("photo_sessions")
      .insert({ player_id: shared, taken_on: dateFromToday(0) })
      .select("id")
      .single();
    const reply = (user: TestUser) =>
      user.client.rpc("save_feedback", { p_submission_id: submission!.id, p_feedback: user.name });
    const evaluate = (user: TestUser) =>
      user.client.rpc("save_evaluation", { p_session_id: session!.id, p_evaluation: user.name });
    const cancel = (user: TestUser) =>
      user.client
        .from("training_assignments")
        .update({ canceled_at: new Date().toISOString() })
        .eq("id", first)
        .select();
    for (const save of [reply, evaluate]) {
      expect((await save(coach)).error).toBeNull();
      expect((await save(second)).error?.code).toBe(DENIED);
      expect((await save(coach)).error).toBeNull();
    }
    expect((await cancel(second)).data).toEqual([]);

    // ほかに担当がいる間は、写真と動画が消える「指導の終了」はできない
    const end = await coach.client.rpc("end_coaching", { p_player_id: shared });
    expect(end.error?.code).toBe("55000");

    expect((await change(manager, "remove_player_coach", coach)).error).toBeNull();
    expect((await coach.client.from("players").select("id").eq("id", shared)).data).toEqual([]);
    expect((await reply(coach)).error?.code).toBe(DENIED);
    expect((await reply(second)).error).toBeNull();
    expect((await evaluate(second)).error).toBeNull();
    expect((await cancel(second)).data).toHaveLength(1);
    expect((await second.client.rpc("end_coaching", { p_player_id: shared })).error).toBeNull();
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

describe("メニュー・動画・タグ", () => {
  const unique = () => newToken().token.slice(0, 11);
  const newMenu = () => ({
    p_name: `ドリル${unique()}`,
    p_areas: ["pitching" as const],
    p_purpose: "目的",
    p_instructions: ["立つ"],
    p_tag_ids: [] as string[],
  });
  async function addVideo(fields = {}) {
    return manager.client
      .from("videos")
      .insert({ provider: "youtube", external_id: unique(), title: "動画", source: "own", ...fields })
      .select("id")
      .single();
  }

  it("保護者と役割のない人は追加も変更もできず、コーチは管理者の分を変えられない", async () => {
    const video = (await addVideo()).data!.id;
    const tag = (await admin.from("tags").select("id").limit(1).single()).data!.id;
    for (const { client } of [guardian, nobody]) {
      const denied = await Promise.all([
        client.rpc("save_menu", newMenu()),
        client.from("videos").insert({ provider: "youtube", external_id: unique(), title: "x", source: "own" }),
        client.from("tags").insert({ name: unique() }),
      ]);
      denied.forEach(({ error }) => expect(error?.code).toBe(DENIED));
    }
    for (const { client } of [coach, guardian, nobody]) {
      const denied = await Promise.all([
        client.rpc("save_menu", { ...newMenu(), p_menu_id: menus[0] }),
        client.from("training_menu_tags").insert({ menu_id: menus[2]!, tag_id: tag }),
      ]);
      denied.forEach(({ error }) => expect(error?.code).toBe(DENIED));
      const ignored = await Promise.all([
        client.from("training_menus").update({ name: "x" }).eq("id", menus[0]!).select(),
        client.from("tags").update({ name: "x" }).eq("id", tag).select(),
        client.from("tags").delete().eq("id", tag).select(),
        client.from("videos").update({ title: "x" }).eq("id", video).select(),
        client.from("videos").delete().eq("id", video).select(),
        client.from("training_menu_tags").delete().eq("tag_id", tag).select(),
      ]);
      ignored.forEach(({ data }) => expect(data).toEqual([]));
    }
  });

  it("コーチはタグを追加でき、名前を直せるのは自分の分だけ。削除は管理者だけ", async () => {
    const name = unique();
    const added = await coach.client.from("tags").insert({ name }).select("id, created_by").single();
    expect(added.data?.created_by).toBe(coach.id);
    const { id } = added.data!;
    const forged = await coach.client.from("tags").insert({ name: unique(), created_by: otherCoach.id });
    expect(forged.error?.code).toBe(DENIED);
    const taken = await otherCoach.client.from("tags").update({ created_by: otherCoach.id }).eq("id", id);
    expect(taken.error?.code).toBe(DENIED);
    const rename = async (user: TestUser) =>
      (await user.client.from("tags").update({ name: unique() }).eq("id", id).select()).data!.length;
    expect([await rename(coach), await rename(otherCoach), await rename(manager)]).toEqual([1, 0, 1]);
    const remove = async (user: TestUser) =>
      (await user.client.from("tags").delete().eq("id", id).select()).data!.length;
    expect([await remove(coach), await remove(otherCoach), await remove(manager)]).toEqual([0, 0, 1]);
  });

  it("コーチは動画とメニューを追加でき、直せるのは自分の分だけ", async () => {
    const tag = (await admin.from("tags").select("id").limit(1).single()).data!.id;
    const fields = () => ({
      provider: "youtube" as const,
      external_id: unique(),
      title: "動画",
      source: "own" as const,
    });
    const added = await coach.client.from("videos").insert(fields()).select("id, created_by").single();
    expect(added.data?.created_by).toBe(coach.id);
    const video = added.data!.id;
    const segment = { p_video_id: video, p_start_seconds: 1, p_end_seconds: 5 };
    const draft = { ...newMenu(), ...segment, p_tag_ids: [tag] };
    const own = (await coach.client.rpc("save_menu", draft)).data!;
    expect(own).toBeTruthy();
    expect((await coach.client.rpc("save_menu", { ...draft, p_menu_id: own })).error).toBeNull();
    const rename = async (user: TestUser) =>
      (await user.client.from("videos").update({ title: "直した" }).eq("id", video).select()).data!.length;
    expect(await rename(coach)).toBe(1);

    // 追加した人を偽ることも、後から変えることもできない
    const forged = await coach.client.from("videos").insert({ ...fields(), created_by: otherCoach.id });
    expect(forged.error?.code).toBe(DENIED);
    const taken = await otherCoach.client
      .from("training_menus")
      .update({ created_by: otherCoach.id })
      .eq("id", own);
    expect(taken.error?.code).toBe(DENIED);

    // ほかのコーチは見て使えるが、直せない
    const { client } = otherCoach;
    expect((await client.from("training_menus").select("id").eq("id", own)).data).toHaveLength(1);
    expect((await client.rpc("save_menu", { ...draft, p_menu_id: own })).error?.code).toBe(DENIED);
    const ignored = await Promise.all([
      client.from("training_menus").update({ archived_at: new Date().toISOString() }).eq("id", own).select(),
      client.from("training_menu_tags").delete().eq("menu_id", own).select(),
      client.from("videos").delete().eq("id", video).select(),
    ]);
    ignored.forEach(({ data }) => expect(data).toEqual([]));
    expect(await rename(otherCoach)).toBe(0);

    // ほかの人がドリルを作った後は、動画を追加した本人も直せない
    expect((await client.rpc("save_menu", { ...newMenu(), ...segment })).error).toBeNull();
    expect(await rename(coach)).toBe(0);
    expect(await rename(manager)).toBe(1);
  });

  it("管理者でもメニューは削除できず、不正な区間や利用条件の未確認はDBが拒否する", async () => {
    const remove = await manager.client.from("training_menus").delete().eq("id", menus[0]!);
    expect(remove.error?.code).toBe(DENIED);
    const p_video_id = (await addVideo()).data!.id;
    const times = [[40, 40], [-1, 5], [5, undefined]] as const;
    for (const [p_start_seconds, p_end_seconds] of times) {
      const saved = await manager.client.rpc("save_menu", {
        ...newMenu(),
        p_video_id,
        p_start_seconds,
        p_end_seconds,
      });
      expect(saved.error?.code).toBe("23514");
    }
    expect((await addVideo({ source: "other" })).error?.code).toBe("23514");
    // IDの形はサービスごとに決まっている
    expect((await addVideo({ provider: "x" })).error?.code).toBe("23514");
    expect((await addVideo({ provider: "instagram", external_id: "a/../b" })).error?.code).toBe("23514");
    expect((await addVideo({ provider: "instagram" })).error).toBeNull();
    expect((await addVideo({ source: "other", terms_confirmed: true })).error).toBeNull();
  });

  it("1本の動画を複数のドリルで使え、使用中は動画を削除できない", async () => {
    const p_video_id = (await addVideo()).data!.id;
    for (const [p_start_seconds, p_end_seconds] of [[15, 40], [65, 90]] as const) {
      const saved = await manager.client.rpc("save_menu", {
        ...newMenu(),
        p_video_id,
        p_start_seconds,
        p_end_seconds,
      });
      expect(saved.error).toBeNull();
    }
    const remove = await manager.client.from("videos").delete().eq("id", p_video_id);
    expect(remove.error?.code).toBe("23503");
  });

  it("保護者には配信された動画だけが見え、使わないメニューは新しく配信できない", async () => {
    const p_video_id = (await addVideo()).data!.id;
    const segment = { p_video_id, p_start_seconds: 1, p_end_seconds: 5 };
    const menu = (await manager.client.rpc("save_menu", { ...newMenu(), ...segment })).data!;
    const see = async (user: TestUser) =>
      (await user.client.from("videos").select("id").eq("id", p_video_id)).data!.length;
    expect(await see(guardian)).toBe(0);
    await deliver(coach.client, player, 300, [menu]);
    expect([await see(guardian), await see(otherGuardian), await see(nobody)]).toEqual([1, 0, 0]);

    const archive = await manager.client
      .from("training_menus")
      .update({ archived_at: new Date().toISOString() })
      .eq("id", menu)
      .select();
    expect(archive.data).toHaveLength(1);
    await expect(deliver(coach.client, player, 400, [menu])).rejects.toMatchObject({ code: DENIED });
    const seen = await guardian.client.from("training_menus").select("id").eq("id", menu);
    expect(seen.data).toHaveLength(1);
  });

  it("メニューには分野が1つ以上必要で、重複は除いて決まった順に保存する", async () => {
    const none = await manager.client.rpc("save_menu", { ...newMenu(), p_areas: [] });
    expect(none.error?.code).toBe("23514");
    const { data: id } = await manager.client.rpc("save_menu", {
      ...newMenu(),
      p_areas: ["fielding", "pitching", "fielding"],
    });
    const { data } = await admin.from("training_menus").select("areas").eq("id", id!).single();
    expect(data!.areas).toEqual(["pitching", "fielding"]);
  });

  it("課題のタグは担当コーチだけが変更でき、保護者にタグの一覧は見えない", async () => {
    const { data: tag } = await admin.from("tags").select("id").limit(1).single();
    const save = (user: TestUser, tagIds: string[]) =>
      user.client.rpc("save_issue", {
        p_player_id: player,
        p_category: "technical",
        p_description: "軸足が不安定",
        p_tag_ids: tagIds,
        p_issue_id: issue,
      });
    for (const user of [guardian, otherCoach, manager, nobody]) {
      expect((await save(user, [tag!.id])).error?.code).toBe(DENIED);
    }
    expect((await save(coach, [tag!.id])).error).toBeNull();
    const read = (user: TestUser) =>
      user.client.from("player_issue_tags").select("tag_id").eq("issue_id", issue);
    expect((await read(coach)).data).toEqual([{ tag_id: tag!.id }]);
    expect((await read(otherCoach)).data).toEqual([]);
    expect((await guardian.client.from("tags").select("id")).data).toEqual([]);
    expect((await save(coach, [])).error).toBeNull();
    expect((await read(coach)).data).toEqual([]);
  });
});

describe("練習動画", () => {
  const bucket = (user: { client: Client }) => user.client.storage.from("submissions");
  const video = new Blob(["dummy"], { type: "video/mp4" });
  const pathFor = (playerId: string, menuId: string) =>
    `${playerId}/${menuId}/${crypto.randomUUID()}.mp4`;
  const upload = (user: { client: Client }, path: string, body = video) =>
    bucket(user).upload(path, body, { contentType: body.type });
  async function submit(user: TestUser) {
    const path = pathFor(player, menus[0]!);
    expect((await upload(user, path)).error).toBeNull();
    const { data, error } = await user.client.rpc("submit_video", { p_path: path });
    expect(error).toBeNull();
    return { id: data!, path };
  }

  it("自分の子の配信中のドリルにだけ、決めた形式で送れる", async () => {
    for (const user of [otherGuardian, coach, manager, nobody, { client: anonymous() }]) {
      expect((await upload(user, pathFor(player, menus[0]!))).error).not.toBeNull();
    }
    const denied = [
      pathFor(player, menus[2]!), // 配信していないドリル
      pathFor(otherPlayer, menus[0]!),
      `${player}/x.mp4`,
      `${player}/${menus[0]}/../../${otherPlayer}/${crypto.randomUUID()}.mp4`,
    ];
    for (const path of denied) expect((await upload(guardian, path)).error).not.toBeNull();
    const image = new Blob(["x"], { type: "image/png" });
    expect((await upload(guardian, pathFor(player, menus[0]!), image)).error).not.toBeNull();
    // 動画を送らずに、記録だけを作ることはできない
    const missing = await guardian.client.rpc("submit_video", { p_path: pathFor(player, menus[0]!) });
    expect(missing.error?.code).toBe("P0002");
  });

  it("関係者だけが動画と記録を見られ、他の人は消すこともできない", async () => {
    const { id, path } = await submit(guardian);
    for (const user of [guardian, coach, manager]) {
      expect((await bucket(user).createSignedUrl(path, 60)).error).toBeNull();
      expect((await user.client.from("video_submissions").select("id").eq("id", id)).data).toHaveLength(1);
    }
    for (const user of [otherGuardian, otherCoach, nobody]) {
      expect((await bucket(user).createSignedUrl(path, 60)).error).not.toBeNull();
      expect((await bucket(user).download(path)).error).not.toBeNull();
      expect((await user.client.from("video_submissions").select("id").eq("id", id)).data).toEqual([]);
    }
    expect((await bucket({ client: anonymous() }).download(path)).error).not.toBeNull();
    for (const user of [otherGuardian, otherCoach, coach, manager]) {
      expect((await bucket(user).remove([path])).data ?? []).toEqual([]);
      const remove = await user.client.rpc("delete_submission", { p_submission_id: id });
      expect(remove.error?.code).toBe(DENIED);
    }
    expect((await bucket(guardian).download(path)).error).toBeNull();
  });

  it("返信できるのは担当コーチだけで、既読にできるのは保護者だけ", async () => {
    const { id } = await submit(guardian);
    const reply = (user: TestUser) =>
      user.client.rpc("save_feedback", { p_submission_id: id, p_feedback: "よい動き" });
    for (const user of [guardian, otherCoach, manager]) {
      expect((await reply(user)).error?.code).toBe(DENIED);
    }
    expect((await reply(coach)).error).toBeNull();
    const readAt = async () =>
      (await admin.from("video_submissions").select("feedback_read_at").eq("id", id).single()).data!
        .feedback_read_at;
    const read = (user: TestUser) =>
      user.client.rpc("mark_feedback_read", { p_submission_ids: [id] });
    await read(otherGuardian);
    await read(coach);
    expect(await readAt()).toBeNull();
    await read(guardian);
    expect(await readAt()).not.toBeNull();
    // 返信を直すと未読に戻る
    await reply(coach);
    expect(await readAt()).toBeNull();
    const direct = await guardian.client
      .from("video_submissions")
      .update({ feedback: "改ざん" } as never)
      .eq("id", id);
    expect(direct.error?.code).toBe(DENIED);
  });

  it("動画は最新と前回の2本だけが残り、返信は消えない", async () => {
    const [first, second, third] = [await submit(guardian), await submit(guardian), await submit(guardian)];
    const { data } = await guardian.client
      .from("video_submissions")
      .select("id, storage_path")
      .eq("player_id", player)
      .not("storage_path", "is", null);
    expect(data!.map((row) => row.id).sort()).toEqual([second.id, third.id].sort());
    const old = await admin.from("video_submissions").select("id").eq("id", first.id);
    expect(old.data).toHaveLength(1);

    await coach.client.rpc("save_feedback", { p_submission_id: third.id, p_feedback: "よい" });
    for (const { id } of [second, third]) {
      expect((await guardian.client.rpc("delete_submission", { p_submission_id: id })).error).toBeNull();
    }
    const left = await admin
      .from("video_submissions")
      .select("id, storage_path, feedback")
      .in("id", [second.id, third.id]);
    expect(left.data).toEqual([{ id: third.id, storage_path: null, feedback: "よい" }]);
  });
});

describe("身体写真と指導の終了", () => {
  const photos = (user: { client: Client }) => user.client.storage.from("photos");
  const image = new Blob(["dummy"], { type: "image/jpeg" });
  const pathFor = (playerId: string) => `${playerId}/${crypto.randomUUID()}.jpg`;
  const consent = (user: TestUser, id: string) =>
    user.client.rpc("give_photo_consent", { p_player_id: id, p_version: 1 });
  const save = (user: { client: Client }, path: string, takenOn = dateFromToday(0)) =>
    user.client.rpc("save_photo", { p_path: path, p_taken_on: takenOn, p_angle: "front" });
  async function newPlayer(agree = true) {
    const id = await createPlayer("写真の選手", { coach, guardian });
    if (agree) expect((await consent(guardian, id)).error).toBeNull();
    return id;
  }
  async function addPhoto(user: TestUser, playerId: string) {
    const path = pathFor(playerId);
    expect((await photos(user).upload(path, image)).error).toBeNull();
    expect((await save(user, path)).error).toBeNull();
    const { data } = await admin
      .from("photo_sessions")
      .select("id")
      .eq("player_id", playerId)
      .single();
    return { path, session: data!.id };
  }

  it("同意できるのは保護者だけで、同意がなければ登録できない", async () => {
    const id = await newPlayer(false);
    for (const user of [guardian, coach]) {
      expect((await photos(user).upload(pathFor(id), image)).error).not.toBeNull();
      expect((await save(user, pathFor(id))).error?.code).toBe(DENIED);
    }
    for (const user of [coach, manager, otherGuardian, nobody]) {
      expect((await consent(user, id)).error?.code).toBe(DENIED);
    }
    await consent(guardian, id);
    await addPhoto(guardian, id);
    await addPhoto(coach, id);
    for (const user of [manager, otherCoach, otherGuardian, nobody, { client: anonymous() }]) {
      expect((await photos(user).upload(pathFor(id), image)).error).not.toBeNull();
    }
    const png = new Blob(["x"], { type: "image/png" });
    expect((await photos(guardian).upload(pathFor(id), png)).error).not.toBeNull();
    // 写真を送らずに記録だけを作れず、未来の日付も使えない
    expect((await save(guardian, pathFor(id))).error?.code).toBe("P0002");
    expect((await save(guardian, pathFor(id), dateFromToday(1))).error?.code).toBe("22023");
  });

  it("写真と評価を見られるのは担当コーチと保護者だけ。管理者も見られない", async () => {
    const id = await newPlayer();
    const { path, session } = await addPhoto(guardian, id);
    for (const user of [guardian, coach]) {
      expect((await photos(user).createSignedUrl(path, 60)).error).toBeNull();
      expect((await user.client.from("body_photos").select("angle").eq("session_id", session)).data).toHaveLength(1);
    }
    for (const user of [manager, otherCoach, otherGuardian, nobody]) {
      expect((await photos(user).createSignedUrl(path, 60)).error).not.toBeNull();
      expect((await photos(user).download(path)).error).not.toBeNull();
      expect((await photos(user).remove([path])).data ?? []).toEqual([]);
      expect((await user.client.from("photo_sessions").select("id").eq("id", session)).data).toEqual([]);
      expect((await user.client.from("body_photos").select("angle").eq("session_id", session)).data).toEqual([]);
      const remove = await user.client.rpc("delete_session_photos", { p_session_id: session });
      expect(remove.error?.code).toBe(DENIED);
    }
    expect((await photos({ client: anonymous() }).download(path)).error).not.toBeNull();
  });

  it("評価は担当コーチだけが書け、写真を消しても残る", async () => {
    const id = await newPlayer();
    const { path, session } = await addPhoto(coach, id);
    const evaluate = (user: TestUser) =>
      user.client.rpc("save_evaluation", { p_session_id: session, p_evaluation: "姿勢がよい" });
    for (const user of [guardian, manager, otherCoach]) {
      expect((await evaluate(user)).error?.code).toBe(DENIED);
    }
    expect((await evaluate(coach)).error).toBeNull();
    const remove = () => guardian.client.rpc("delete_session_photos", { p_session_id: session });
    // ファイルが残っているうちは、消えたことにしない
    expect((await remove()).error?.code).toBe("55000");
    await photos(guardian).remove([path]);
    expect((await remove()).error).toBeNull();
    const { data } = await guardian.client
      .from("photo_sessions")
      .select("evaluation, photos:body_photos (angle)")
      .eq("id", session);
    expect(data).toEqual([{ evaluation: "姿勢がよい", photos: [] }]);
  });

  it("同意の取り消しは保護者だけができ、写真が残っていれば完了しない", async () => {
    const id = await newPlayer();
    const { path } = await addPhoto(guardian, id);
    const withdraw = (user: TestUser) =>
      user.client.rpc("withdraw_photo_consent", { p_player_id: id });
    for (const user of [coach, manager, otherGuardian]) {
      expect((await withdraw(user)).error?.code).toBe(DENIED);
    }
    expect((await withdraw(guardian)).error?.code).toBe("55000");
    await photos(guardian).remove([path]);
    expect((await withdraw(guardian)).error).toBeNull();
    expect((await photos(guardian).upload(pathFor(id), image)).error).not.toBeNull();
    const left = await admin.from("photo_sessions").select("id").eq("player_id", id);
    expect(left.data).toEqual([]);
  });

  it("指導を終えると新しい配信・動画・写真が止まり、ファイルを消すまで再開できない", async () => {
    const id = await newPlayer();
    await deliver(coach.client, id, 0);
    const { path: photo } = await addPhoto(guardian, id);
    const video = `${id}/${menus[0]}/${crypto.randomUUID()}.mp4`;
    const clip = new Blob(["x"], { type: "video/mp4" });
    const videos = (user: TestUser) => user.client.storage.from("submissions");
    expect((await videos(guardian).upload(video, clip)).error).toBeNull();
    expect((await guardian.client.rpc("submit_video", { p_path: video })).error).toBeNull();
    // 終了する前は、コーチは動画を消せない
    expect((await videos(coach).remove([video])).data).toEqual([]);

    const end = (user: TestUser) => user.client.rpc("end_coaching", { p_player_id: id });
    const resume = (user: TestUser) => user.client.rpc("resume_coaching", { p_player_id: id });
    for (const user of [guardian, manager, otherCoach]) {
      expect((await end(user)).error?.code).toBe(DENIED);
    }
    expect((await end(coach)).error).toBeNull();
    await expect(deliver(coach.client, id, 7)).rejects.toMatchObject({ code: DENIED });
    expect((await photos(coach).upload(pathFor(id), image)).error).not.toBeNull();
    const again = `${id}/${menus[0]}/${crypto.randomUUID()}.mp4`;
    expect((await videos(guardian).upload(again, clip)).error).not.toBeNull();
    expect((await consent(guardian, id)).error?.code).toBe(DENIED);
    expect((await guardian.client.from("players").update({ ended_at: null } as never).eq("id", id)).error?.code).toBe(DENIED);

    expect((await coach.client.rpc("player_files_remain", { p_player_id: id })).data).toBe(true);
    expect((await resume(coach)).error?.code).toBe("55000");
    expect((await videos(otherCoach).remove([video])).data).toEqual([]);
    expect((await photos(coach).remove([photo])).data).toHaveLength(1);
    expect((await videos(coach).remove([video])).data).toHaveLength(1);
    expect((await coach.client.rpc("player_files_remain", { p_player_id: id })).data).toBe(false);
    for (const user of [guardian, manager]) {
      expect((await resume(user)).error?.code).toBe(DENIED);
    }
    expect((await resume(coach)).error).toBeNull();
    // 再開しても、写真への同意はもう一度必要
    expect((await photos(coach).upload(pathFor(id), image)).error).not.toBeNull();
  });

  it("終了から1年たった選手と、ほかに選手のいない保護者だけが自動で消える", async () => {
    const [alone, shared] = await Promise.all([
      createUser("1人だけの保護者", ["guardian"]),
      createUser("きょうだいの保護者", ["guardian"]),
    ]);
    const yearsAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();
    const create = async (guardianUser: TestUser, endedAt: string | null) => {
      const id = await createPlayer("終了した選手", { coach, guardian: guardianUser });
      await admin.from("players").update({ ended_at: endedAt }).eq("id", id);
      return id;
    };
    const [old, oldShared, recent, current] = await Promise.all([
      create(alone, yearsAgo(367)),
      create(shared, yearsAgo(367)),
      create(shared, yearsAgo(360)),
      create(shared, null),
    ]);
    const withFile = await createPlayer("消し残し", { coach, guardian });
    await admin.storage.from("photos").upload(pathFor(withFile), image);
    await admin.from("players").update({ ended_at: yearsAgo(367) }).eq("id", withFile);

    runSql("select private.purge_ended_players()");
    const ids = [old, oldShared, recent, current, withFile];
    const { data } = await admin.from("players").select("id").in("id", ids);
    expect(data!.map((row) => row.id).sort()).toEqual([recent, current, withFile].sort());
    expect((await admin.auth.admin.getUserById(alone.id)).data.user).toBeNull();
    expect((await admin.auth.admin.getUserById(shared.id)).data.user).not.toBeNull();
    expect((await admin.auth.admin.getUserById(coach.id)).data.user).not.toBeNull();
    expect(runSql("select count(*) from cron.job where jobname = 'purge-ended-players'")).toBe("1");
  });
});

describe.each([
  ["AI検索", "use_ai_search", "count"],
  ["音声入力", "use_voice_input", "voice_count"],
] as const)("%sの上限", (_, rpc, column) => {
  const use = (client: Client) => client.rpc(rpc);
  it("コーチだけが使え、1日の上限で止まる", async () => {
    runSql("delete from private.ai_usage");
    for (const user of [guardian, manager, nobody, { client: anonymous() }]) {
      expect((await use(user.client)).error?.code).toBe(DENIED);
    }
    expect((await use(coach.client)).data).toBe(true);
    runSql(`update private.ai_usage set ${column} = 199`);
    expect((await use(coach.client)).data).toBe(true);
    expect((await use(otherCoach.client)).data).toBe(false);
    expect(runSql(`select ${column} from private.ai_usage`)).toBe("200");
    // 日が変われば、また使える
    runSql("update private.ai_usage set day = day - 1");
    expect((await use(coach.client)).data).toBe(true);
    runSql("delete from private.ai_usage");
  });
});

describe("保護者の同意", () => {
  const consent = (user: { client: Client }, id: string) =>
    user.client.rpc("give_player_consent", { p_player_id: id, p_version: 1 });
  const profile = { ...playerFields, positions: [...playerFields.positions] };

  it("同意の前は名前しか登録できず、同意すると登録できる", async () => {
    const id = await createPlayer("同意待ち", { coach, guardian, consent: false });
    const issueOf = (user: TestUser) =>
      user.client
        .from("player_issues")
        .insert({ player_id: id, category: "technical", description: "課題" });
    const edit = (user: TestUser, values: object) =>
      user.client.from("players").update(values).eq("id", id).select("id");

    for (const user of [coach, guardian]) {
      expect((await edit(user, profile)).error?.code).toBe(DENIED);
      expect((await edit(user, { injury_notes: "肩の痛み" })).error?.code).toBe(DENIED);
    }
    expect((await edit(coach, { name: "名前の直し" })).data).toHaveLength(1);
    expect((await issueOf(coach)).error?.code).toBe(DENIED);
    await expect(deliver(coach.client, id, 0)).rejects.toMatchObject({ code: DENIED });
    expect(
      (await guardian.client.rpc("give_photo_consent", { p_player_id: id, p_version: 1 })).error,
    ).toBeNull();
    const photo = `${id}/${crypto.randomUUID()}.jpg`;
    const image = new Blob(["x"], { type: "image/jpeg" });
    expect((await guardian.client.storage.from("photos").upload(photo, image)).error).not.toBeNull();

    // 同意できるのは、その選手の保護者だけ
    for (const user of [coach, manager, otherGuardian, nobody, { client: anonymous() }]) {
      expect((await consent(user, id)).error?.code).toBe(DENIED);
    }
    const forged = await coach.client.from("player_consents").insert({ player_id: id, version: 1 });
    expect(forged.error?.code).toBe(DENIED);
    expect((await consent(guardian, id)).error).toBeNull();
    expect((await consent(guardian, id)).error).toBeNull();
    const seen = await coach.client.from("player_consents").select("agreed_by").eq("player_id", id);
    expect(seen.data).toEqual([{ agreed_by: guardian.id }]);
    const hidden = await otherCoach.client.from("player_consents").select("*").eq("player_id", id);
    expect(hidden.data).toEqual([]);

    // 体格などは、一部だけでは登録できない
    expect((await edit(guardian, { height_cm: 150 })).error?.code).toBe("23514");
    expect((await edit(guardian, profile)).data).toHaveLength(1);
    expect((await issueOf(coach)).error).toBeNull();
    await expect(deliver(coach.client, id, 0)).resolves.toBeTruthy();
  });
});

describe("選手の完全な削除", () => {
  it("管理者だけが、ファイルを消した後に、記録と保護者のアカウントを消せる", async () => {
    const [alone, shared] = await Promise.all([
      createUser("この選手だけの保護者", ["guardian"]),
      createUser("ほかにも子がいる保護者", ["guardian"]),
    ]);
    const id = await createPlayer("消す選手", { coach, guardian: alone });
    await admin.from("guardian_players").insert({ guardian_id: shared.id, player_id: id });
    await createPlayer("残る選手", { coach, guardian: shared });
    await deliver(coach.client, id, 0);
    const file = `${id}/${crypto.randomUUID()}.jpg`;
    await admin.storage.from("photos").upload(file, new Blob(["x"], { type: "image/jpeg" }));

    const stop = (client: Client) => client.rpc("stop_player", { p_player_id: id });
    const remove = (client: Client) => client.rpc("delete_player", { p_player_id: id });
    for (const client of [coach.client, alone.client, nobody.client, anonymous()]) {
      expect((await stop(client)).error?.code).toBe(DENIED);
      expect((await remove(client)).error?.code).toBe(DENIED);
    }
    // 新しい登録を止める前と、ファイルが残っている間は消せない
    expect((await remove(manager.client)).error?.code).toBe("55000");
    expect((await stop(manager.client)).error).toBeNull();
    await expect(deliver(coach.client, id, 20)).rejects.toMatchObject({ code: DENIED });
    expect((await remove(manager.client)).error?.code).toBe("55000");
    await admin.storage.from("photos").remove([file]);
    expect((await remove(manager.client)).error).toBeNull();

    expect((await admin.from("players").select("id").eq("id", id)).data).toEqual([]);
    for (const table of ["training_assignments", "player_consents"] as const) {
      expect((await admin.from(table).select("*").eq("player_id", id)).data).toEqual([]);
    }
    expect((await admin.auth.admin.getUserById(alone.id)).data.user).toBeNull();
    expect((await admin.auth.admin.getUserById(shared.id)).data.user).not.toBeNull();
    expect((await admin.auth.admin.getUserById(coach.id)).data.user).not.toBeNull();
  });
});

describe("選手の登録", () => {
  it("管理者は担当コーチを選べる。コーチは自分の担当としてだけ登録できる", async () => {
    const create = (client: Client, coachId?: string) =>
      client.rpc("create_player", { p_name: "登録の確認", p_coach_id: coachId });
    const created = await manager.client.rpc("create_player", {
      p_name: "登録の確認",
      p_coach_id: coach.id,
      p_areas: ["fielding", "batting"],
    });
    const { data } = await admin
      .from("coach_players")
      .select("coach_id, areas")
      .eq("player_id", created.data!);
    expect(data).toEqual([{ coach_id: coach.id, areas: ["batting", "fielding"] }]);
    // コーチは分野を選べない
    const chosen = await coach.client.rpc("create_player", { p_name: "x", p_areas: ["batting"] });
    expect(chosen.error?.code).toBe(DENIED);
    // 担当にできるのはコーチだけ
    expect((await create(manager.client, guardian.id)).error?.code).toBe(DENIED);
    expect((await create(coach.client, otherCoach.id)).error?.code).toBe(DENIED);
    expect((await create(guardian.client, coach.id)).error?.code).toBe(DENIED);
    expect((await create(coach.client)).error).toBeNull();
  });
});

describe("コーチと保護者の連絡", () => {
  let coach2: TestUser;
  let child: string;
  const send = async (user: TestUser, coachId: string, body = "本文", id = child) =>
    (await user.client.rpc("send_message", { p_player_id: id, p_coach_id: coachId, p_body: body }))
      .error?.code;
  const bodies = async (user: TestUser) =>
    (await user.client.from("messages").select("body").eq("player_id", child)).data!.map(
      ({ body }) => body,
    );
  const read = (user: TestUser, coachId: string) =>
    user.client.rpc("mark_messages_read", {
      p_player_id: child,
      p_coach_id: coachId,
      p_until: new Date(Date.now() + 60_000).toISOString(),
    });
  const unread = async () =>
    (await admin.from("messages").select("body").eq("player_id", child).is("read_at", null))
      .data!.length;

  beforeAll(async () => {
    coach2 = await createUser("2人目", ["coach"]);
    child = await createPlayer("連絡の選手", { coach, guardian });
    await admin.from("coach_players").insert({ coach_id: coach2.id, player_id: child });
    expect(await send(coach, coach.id, "コーチから")).toBeUndefined();
    expect(await send(guardian, coach.id, "保護者から")).toBeUndefined();
  });

  it("読めるのは、相手のコーチ・保護者・管理者だけ", async () => {
    for (const user of [coach, guardian, manager]) {
      expect((await bodies(user)).sort()).toEqual(["コーチから", "保護者から"]);
    }
    for (const user of [coach2, otherCoach, otherGuardian, nobody]) {
      expect(await bodies(user)).toEqual([]);
      const threads = await user.client.rpc("message_threads", { p_player_id: child });
      expect(threads.data).toEqual([]);
    }
  });
  it("関係のない人、ほかのコーチの相手、管理者は送れない", async () => {
    for (const user of [coach2, otherCoach, otherGuardian, nobody, manager]) {
      expect(await send(user, coach.id)).toBe(DENIED);
    }
    for (const user of [otherCoach, manager]) expect(await send(user, user.id)).toBe(DENIED);
    expect(await send(guardian, otherCoach.id)).toBe(DENIED);
    expect(await send(guardian, coach.id, " ")).toBe("23514");
    expect(await send(guardian, coach.id, "あ".repeat(1001))).toBe("23514");
  });
  it("表へ直接書いたり、直したり、消したりできない", async () => {
    for (const { client, id } of [coach, guardian, manager]) {
      const row = { player_id: child, coach_id: coach.id, sender_id: id, body: "偽", from_coach: true };
      const results = await Promise.all([
        client.from("messages").insert(row),
        client.from("messages").update({ body: "変更" }).eq("player_id", child),
        client.from("messages").delete().eq("player_id", child),
      ]);
      results.forEach(({ error }) => expect(error?.code).toBe(DENIED));
    }
  });
  it("既読になるのは、受け取った人が開いた分だけ", async () => {
    for (const user of [manager, coach2, otherGuardian]) await read(user, coach.id);
    expect(await unread()).toBe(2);
    await read(coach, coach.id);
    expect(await unread()).toBe(1);
    await read(guardian, coach.id);
    expect(await unread()).toBe(0);
  });
  it("同意の前、指導の終了後、担当から外れた後は送れない", async () => {
    const waiting = await createPlayer("同意待ち", { coach, guardian, consent: false });
    expect(await send(coach, coach.id, "本文", waiting)).toBe(DENIED);
    expect(await send(guardian, coach.id, "本文", waiting)).toBe(DENIED);
    await admin.from("coach_players").delete().eq("coach_id", coach.id).eq("player_id", child);
    expect(await send(coach, coach.id)).toBe(DENIED);
    expect(await send(guardian, coach.id)).toBe(DENIED);
    expect(await bodies(coach)).toEqual([]);
    expect(await bodies(guardian)).toHaveLength(2);
    expect(await send(guardian, coach2.id)).toBeUndefined();
    await admin.from("players").update({ ended_at: new Date().toISOString() }).eq("id", child);
    expect(await send(guardian, coach2.id)).toBe(DENIED);
    await admin.from("players").delete().eq("id", child);
    expect((await admin.from("messages").select("id").eq("player_id", child)).data).toEqual([]);
  });
});

describe("アプリの中のお知らせ", () => {
  it("本人だけが読めて、既読にできる。担当から外れると読めず、選手の情報と一緒に消える", async () => {
    const child = await createPlayer("お知らせの選手", { coach, guardian });
    const base = { player_id: child, title: "題", body: "文", url: "/coach" };
    const { data } = await admin
      .from("notices")
      .insert([{ ...base, user_id: coach.id }])
      .select("id");
    const ids = data!.map(({ id }) => id);
    const read = async (user: TestUser) =>
      (await user.client.from("notices").select("read_at").eq("player_id", child)).data!;
    for (const user of [guardian, manager, otherCoach]) {
      expect(await read(user)).toEqual([]);
      await user.client.rpc("mark_notices_read", { p_ids: ids });
    }
    expect(await read(coach)).toEqual([{ read_at: null }]);
    const forged = await coach.client.from("notices").insert({ ...base, user_id: guardian.id });
    expect(forged.error?.code).toBe(DENIED);
    await coach.client.rpc("mark_notices_read", { p_ids: ids });
    expect((await read(coach))[0]!.read_at).not.toBeNull();
    await admin.from("coach_players").delete().eq("player_id", child);
    expect(await read(coach)).toEqual([]);
    await admin.from("players").delete().eq("id", child);
    expect((await admin.from("notices").select("id").in("id", ids)).data).toEqual([]);
    expect(runSql("select count(*) from cron.job where jobname = 'purge-old-notices'")).toBe("1");
  });
});

describe("球速と体重の記録", () => {
  it("担当コーチと保護者だけが記録して消せ、プロフィールの変更も残る", async () => {
    const child = await createPlayer("記録の選手", { coach, guardian });
    const record = (user: TestUser, speed: number, weight = 43) =>
      user.client.rpc("record_measurement", {
        p_player_id: child,
        p_speed: speed,
        p_weight: weight,
      });
    const read = async (user: TestUser) =>
      (
        await user.client
          .from("player_measurements")
          .select("current_speed_kmh, weight_kg")
          .eq("player_id", child)
      ).data!;
    expect(await read(guardian)).toEqual([{ current_speed_kmh: 90, weight_kg: 42 }]);
    for (const user of [manager, otherCoach, otherGuardian]) {
      expect((await record(user, 99)).error?.code).toBe(DENIED);
    }
    expect(await read(otherCoach)).toEqual([]);
    expect(await read(otherGuardian)).toEqual([]);

    // 同じ日は上書きし、プロフィールの数字も変わる
    expect((await record(guardian, 92)).error).toBeNull();
    expect((await record(coach, 93)).error).toBeNull();
    expect(await read(guardian)).toEqual([{ current_speed_kmh: 93, weight_kg: 43 }]);
    const { data } = await admin.from("players").select("current_speed_kmh").eq("id", child);
    expect(data).toEqual([{ current_speed_kmh: 93 }]);
    await guardian.client.from("players").update({ weight_kg: 44 }).eq("id", child);
    expect(await read(coach)).toEqual([{ current_speed_kmh: 93, weight_kg: 44 }]);
    expect((await record(coach, 900)).error).not.toBeNull();

    const row = { player_id: child, measured_on: "2026-01-01", current_speed_kmh: 1, weight_kg: 1 };
    const forged = await coach.client.from("player_measurements").insert(row);
    expect(forged.error?.code).toBe(DENIED);
    const remove = (user: TestUser) =>
      user.client.from("player_measurements").delete().eq("player_id", child).select();
    expect((await remove(otherCoach)).data).toEqual([]);

    // 指導の終了後は、読めるが変えられない
    await admin.from("players").update({ ended_at: new Date().toISOString() }).eq("id", child);
    expect((await record(coach, 94)).error?.code).toBe(DENIED);
    expect((await remove(guardian)).data).toEqual([]);
    expect(await read(guardian)).toHaveLength(1);
    await admin.from("players").update({ ended_at: null }).eq("id", child);
    expect((await remove(guardian)).data).toHaveLength(1);
  });

  it("同意の前は記録できない", async () => {
    const child = await createPlayer("同意前の記録", { coach, guardian, consent: false });
    const { error } = await coach.client.rpc("record_measurement", {
      p_player_id: child,
      p_speed: 90,
      p_weight: 42,
    });
    expect(error?.code).toBe(DENIED);
  });
});
