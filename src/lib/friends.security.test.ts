import { beforeAll, afterAll, afterEach, describe, expect, it } from "vitest";
import { type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { createPasswordClient } from "./username-auth.server";

// Provision only disposable test accounts through Auth APIs and remove them by returned IDs.
// No managed-table writes, role impersonation or real-user credentials are used.
const suite = process.env["SUPABASE_URL"] && process.env["SUPABASE_PUBLISHABLE_KEY"] && process.env["SUPABASE_SERVICE_ROLE_KEY"] ? describe : describe.skip;
suite("friendship access and username rules", () => {
  let a: SupabaseClient<Database>, b: SupabaseClient<Database>, c: SupabaseClient<Database>, anon: SupabaseClient<Database>;
  let alice = "", bob = "", charlie = "", aliceUsername = "", bobUsername = "", createdRequest: string | null = null;
  const disposableIds: string[] = [];
  beforeAll(async () => {
    const url = process.env["SUPABASE_URL"], key = process.env["SUPABASE_PUBLISHABLE_KEY"];
    if (!url || !key) throw new Error("Cloud test configuration missing");
    const secret = process.env["SUPABASE_SERVICE_ROLE_KEY"];
    if (!secret) throw new Error("Test provisioning unavailable");
    const admin = createPasswordClient(url, secret);
    const clients: SupabaseClient<Database>[] = [];
    for (let index = 0; index < 3; index++) {
      const email = `agent-test+${crypto.randomUUID()}@example.com`;
      const password = `T-${crypto.randomUUID()}!`;
      const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
      if (!created.data.user) throw new Error("Could not provision disposable test account");
      disposableIds.push(created.data.user.id);
      const client = createPasswordClient(url, key);
      if ((await client.auth.signInWithPassword({ email, password })).error) throw new Error("Could not sign in disposable account");
      clients.push(client);
    }
    const first = clients[0], second = clients[1], third = clients[2];
    if (!first || !second || !third) throw new Error("Three disposable clients required");
    a = first; b = second; c = third;
    anon = createPasswordClient(url, key);
    const pa = await a.from("profiles").select("id,username").single();
    const pb = await b.from("profiles").select("id,username").single();
    const pc = await c.from("profiles").select("id").single();
    if (!pa.data || !pb.data || !pc.data) throw new Error("Test profiles missing");
    charlie = pc.data.id;
    alice = pa.data.id; bob = pb.data.id;
    aliceUsername = pa.data.username ?? `test_a_${crypto.randomUUID().slice(0,8)}`;
    bobUsername = pb.data.username ?? `test_b_${crypto.randomUUID().slice(0,8)}`;
    if (!pa.data.username) expect((await a.from("profiles").update({ username: aliceUsername }).eq("id",alice)).error).toBeNull();
    if (!pb.data.username) expect((await b.from("profiles").update({ username: bobUsername }).eq("id",bob)).error).toBeNull();
  }, 30000);
  afterAll(async () => {
    const url = process.env["SUPABASE_URL"], secret = process.env["SUPABASE_SERVICE_ROLE_KEY"];
    if (!url || !secret) return;
    const admin = createPasswordClient(url, secret);
    for (const id of disposableIds) expect((await admin.auth.admin.deleteUser(id)).error).toBeNull();
  }, 30000);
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
    const result = await c.from("profiles").update({ username: aliceUsername.toUpperCase() }).eq("id",charlie);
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