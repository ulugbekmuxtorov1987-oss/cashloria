import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { usernameSchema } from "./finly/username";

export const listFriends = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { offset: number }) => z.object({ offset: z.number().int().min(0).max(100000) }).parse(input))
  .handler(async ({ context, data: input }) => {
    setResponseHeader("Cache-Control", "private, no-store");
    const { data, error } = await context.supabase.rpc("my_friendships_page", { _offset: input.offset });
    if (error) throw new Error("Could not load friends");
    return data;
  });

export const searchFriend = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { username: string }) => z.object({ username: usernameSchema }).parse(input))
  .handler(async ({ data, context }) => {
    setResponseHeader("Cache-Control", "private, no-store");
    const result = await context.supabase.rpc("find_friend", { _username: data.username });
    if (result.error) throw new Error("Could not search friends");
    return result.data[0] ?? null;
  });

export const sendFriendRequest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { username: string }) => z.object({ username: usernameSchema }).parse(input))
  .handler(async ({ data, context }) => {
    setResponseHeader("Cache-Control", "private, no-store");
    const result = await context.supabase.rpc("send_friend_request", { _username: data.username });
    if (result.error) throw new Error(result.error.message);
    return { ok: true };
  });

export const respondFriendRequest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string; action: "accept" | "remove" }) => z.object({ id: z.string().uuid(), action: z.enum(["accept", "remove"]) }).parse(input))
  .handler(async ({ data, context }) => {
    setResponseHeader("Cache-Control", "private, no-store");
    const result = await context.supabase.rpc("respond_friend_request", { _id: data.id, _action: data.action });
    if (result.error) throw new Error(result.error.message);
    return { ok: true };
  });