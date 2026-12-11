import { describe, expect, it } from "vitest";
import postgres from "postgres";

// Run against two disposable users created with lovable auth-session --create-test-user.
// Every assertion rolls back; no real account is selected or modified by these tests.
const url = process.env["SUPABASE_DB_URL"];
const alice = process.env["FRIENDS_TEST_ALICE"];
const bob = process.env["FRIENDS_TEST_BOB"];
const suite = url && alice && bob ? describe : describe.skip;
suite("friendship access and username rules", () => {
  async function check(run: (sql: postgres.TransactionSql) => Promise<void>) {
    if (!url || !alice || !bob) throw new Error("Disposable test accounts required");
    const sql = postgres(url, { max: 1 });
    try {
      await sql.begin(async tx => {
        const users = await tx`select id from public.profiles where id in (${alice},${bob})`;
        expect(users).toHaveLength(2);
        await run(tx);
        throw new Error("ROLLBACK_TEST");
      });
    } catch (error) {
      if (!(error instanceof Error) || error.message !== "ROLLBACK_TEST") throw error;
    } finally { await sql.end(); }
  }
  async function as(sql: postgres.TransactionSql, id: string | undefined, role = "authenticated") {
    await sql`select set_config('request.jwt.claim.sub',${id ?? ""},true)`;
    await sql.unsafe(`set local role ${role === "anon" ? "anon" : "authenticated"}`);
  }
  async function pending(sql: postgres.TransactionSql) {
    await sql`delete from public.friendships where requester_id in (${alice},${bob}) and recipient_id in (${alice},${bob})`;
    const rows = await sql`insert into public.friendships(requester_id,recipient_id) values(${alice},${bob}) returning id`;
    const id = rows[0]?.["id"];
    if (typeof id !== "string") throw new Error("Missing request");
    return id;
  }
  it("one username cannot belong to two accounts", async () => check(async sql => {
    await expect(sql`insert into public.profiles(id,username) select gen_random_uuid(),username from public.profiles where id=${alice}`).rejects.toMatchObject({ code: "23505" });
  }));
  it("a saved username cannot be changed", async () => check(async sql => {
    await as(sql,alice);
    await expect(sql`update public.profiles set username='replacement_test' where id=${alice}`).rejects.toMatchObject({ code: "P0001" });
  }));
  it("the requester cannot accept their own outgoing request", async () => check(async sql => {
    const id = await pending(sql); await as(sql,alice);
    await expect(sql`select public.respond_friend_request(${id},'accept')`).rejects.toMatchObject({ code: "P0001" });
  }));
  it("the recipient can accept and read back the friendship", async () => check(async sql => {
    const id = await pending(sql); await as(sql,bob);
    await sql`select public.respond_friend_request(${id},'accept')`;
    const rows = await sql`select status from public.friendships where id=${id}`;
    expect(rows[0]?.["status"]).toBe("accepted");
  }));
  it("outsiders cannot read or accept another pair's request", async () => check(async sql => {
    const id = await pending(sql); await as(sql,"00000000-0000-4000-8000-000000000009");
    expect(await sql`select id from public.friendships where id=${id}`).toHaveLength(0);
    await expect(sql`select public.respond_friend_request(${id},'accept')`).rejects.toMatchObject({ code: "P0001" });
  }));
  it("anonymous callers cannot search usernames", async () => check(async sql => {
    await as(sql,undefined,"anon");
    await expect(sql`select * from public.find_friend('cash_test_alice_10')`).rejects.toMatchObject({ code: "42501" });
  }));
  it("participants cannot bypass request actions with direct updates", async () => check(async sql => {
    const id = await pending(sql); await as(sql,alice);
    await expect(sql`update public.friendships set status='accepted' where id=${id}`).rejects.toMatchObject({ code: "42501" });
  }));
  it("users cannot read a friend's email through profiles", async () => check(async sql => {
    await as(sql,alice);
    expect(await sql`select email from public.profiles where id=${bob}`).toHaveLength(0);
    expect(await sql`select role from public.user_roles where user_id=${alice} and role='admin'`).toHaveLength(0);
  }));
  it("either participant can remove a request", async () => check(async sql => {
    const id = await pending(sql); await as(sql,alice);
    await sql`select public.respond_friend_request(${id},'remove')`;
    expect(await sql`select id from public.friendships where id=${id}`).toHaveLength(0);
  }));
  it("duplicate or reverse requests cannot create a second friendship", async () => check(async sql => {
    await pending(sql); await as(sql,bob);
    const users = await sql`select username from public.find_friend('cash_test_alice_10')`;
    expect(users[0]?.["username"]).toBe("cash_test_alice_10");
    await expect(sql`select public.send_friend_request('cash_test_alice_10')`).rejects.toMatchObject({ code: "P0001" });
  }));
});