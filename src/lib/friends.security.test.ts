import { beforeAll, afterEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

// Integration tests use only approved disposable auth-session users, through the Data API.
// Run with FRIENDS_TEST_SESSION_A/B/C naming session JSON files, never real user credentials.
const paths = ["A", "B", "C"].map(letter => process.env[`FRIENDS_TEST_SESSION_${letter}`]);
const suite = paths.every(Boolean) ? describe : describe.skip;
suite("friendship access and username rules", () => {
  let a: SupabaseClient<Database>, b: SupabaseClient<Database>, c: SupabaseClient<Database>, anon: SupabaseClient<Database>;
  let alice = "", bob = "", aliceUsername = "", bobUsername = "", createdRequest: string | null = null;
  beforeAll(async () => {
    const url = process.env["SUPABASE_URL"], key = process.env["SUPABASE_PUBLISHABLE_KEY"];
    if (!url || !key) throw new Error("Cloud test configuration missing");
    const clients: SupabaseClient<Database>[] = [];
    for (const path of paths) {
      if (!path) throw new Error("Disposable test sessions required");
      const saved = JSON.parse(readFileSync(path, "utf8")) as { session: { access_token: string } };
      const client = createClient<Database>(url, key, { global: { headers: { Authorization: `Bearer ${saved.session.access_token}` } }, auth: { persistSession: false, autoRefreshToken: false } });
      const verified = await client.auth.getUser(saved.session.access_token);
      if (!verified.data.user?.email?.startsWith("agent-test+")) throw new Error("Refusing to modify a non-test account");
      clients.push(client);
    }
    const first = clients[0], second = clients[1], third = clients[2];
    if (!first || !second || !third) throw new Error("Three disposable clients required");
    a = first; b = second; c = third;
    anon = createClient<Database>(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    const pa = await a.from("profiles").select("id,username").single();
    const pb = await b.from("profiles").select("id,username").single();
    if (!pa.data || !pb.data) throw new Error("Test profiles missing");
    alice = pa.data.id; bob = pb.data.id;
    aliceUsername = pa.data.username ?? `test_a_${crypto.randomUUID().slice(0,8)}`;
    bobUsername = pb.data.username ?? `test_b_${crypto.randomUUID().slice(0,8)}`;
    if (!pa.data.username) expect((await a.from("profiles").update({ username: aliceUsername }).eq("id",alice)).error).toBeNull();
    if (!pb.data.username) expect((await b.from("profiles").update({ username: bobUsername }).eq("id",bob)).error).toBeNull();
  });
  afterEach(async () => {
    if (createdRequest) {
      await a.rpc("respond_friend_request", { _id: createdRequest, _action: "remove" });
      createdRequest = null;
    }
  });
  async function pending() {
    const result = await a.rpc("send_friend_request", { _username: bobUsername });
    expect(result.error).toBeNull();
    if (!result.data) throw new Error("Request missing");
    createdRequest = result.data;
    return result.data;
  }
  it("one username cannot belong to two accounts, including uppercase duplicates", async () => {
    const result = await c.from("profiles").update({ username: aliceUsername.toUpperCase() });
    expect(result.error?.code).toBe("23505");
  });
  it("a saved username cannot be changed", async () => {
    const result = await a.from("profiles").update({ username: "replacement_test" }).eq("id",alice);
    expect(result.error?.code).toBe("P0001");
  });
  it("the requester cannot accept their own outgoing request", async () => {
    const id = await pending();
    expect((await a.rpc("respond_friend_request",{ _id: id, _action: "accept" })).error?.code).toBe("P0001");
  });
  it("the recipient can accept and read back the friendship", async () => {
    const id = await pending();
    expect((await b.rpc("respond_friend_request",{ _id: id, _action: "accept" })).error).toBeNull();
    expect((await b.from("friendships").select("status").eq("id",id).single()).data?.status).toBe("accepted");
  });
  it("outsiders cannot read or accept another pair's request", async () => {
    const id = await pending();
    expect((await c.from("friendships").select("id").eq("id",id)).data).toEqual([]);
    expect((await c.rpc("respond_friend_request",{ _id: id, _action: "accept" })).error?.code).toBe("P0001");
  });
  it("anonymous callers cannot search usernames", async () => {
    expect((await anon.rpc("find_friend",{ _username: aliceUsername })).error?.code).toBe("42501");
  });
  it("participants cannot bypass request actions with direct updates", async () => {
    const id = await pending();
    expect((await a.from("friendships").update({ status: "accepted" }).eq("id",id)).error?.code).toBe("42501");
  });
  it("users cannot read a friend's email or grant themselves admin", async () => {
    expect((await a.from("profiles").select("email").eq("id",bob)).data).toEqual([]);
    expect((await a.from("user_roles").insert({ user_id: alice, role: "admin" })).error).not.toBeNull();
  });
  it("either participant can remove a request", async () => {
    const id = await pending();
    expect((await b.rpc("respond_friend_request",{ _id: id, _action: "remove" })).error).toBeNull();
    expect((await a.from("friendships").select("id").eq("id",id)).data).toEqual([]);
    createdRequest = null;
  });
  it("duplicate or reverse requests cannot create a second friendship", async () => {
    await pending();
    expect((await b.rpc("send_friend_request",{ _username: aliceUsername })).error?.message).toBe("A friendship or request already exists");
  });
  it("cannot request friendship with yourself", async () => {
    expect((await a.rpc("send_friend_request",{ _username: aliceUsername })).error?.message).toBe("You cannot add yourself");
  });
  it("search returns only public username identity", async () => {
    const result = await a.rpc("find_friend",{ _username: bobUsername.toUpperCase() });
    expect(result.data).toEqual([{ user_id: bob, username: bobUsername }]);
  });
});