import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader, setResponseHeader } from "@tanstack/react-start/server";
import { usernameLoginSchema } from "./finly/username";

/** Credential broker: emails never leave the server before the password is verified. */
export const signInWithUsername = createServerFn({ method: "POST" })
  .inputValidator((input: { username: string; password: string }) => usernameLoginSchema.parse(input))
  .handler(async ({ data }) => {
    setResponseHeader("Cache-Control", "private, no-store");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const digest = async (value: string) => {
      const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
      return Array.from(new Uint8Array(bytes), n => n.toString(16).padStart(2, "0")).join("");
    };
    // Only the platform-provided IP header is trusted. No forwarded client-supplied IPs.
    const ip = getRequestHeader("cf-connecting-ip") ?? "preview";
    const [accountLimit, addressLimit] = await Promise.all([
      supabaseAdmin.rpc("consume_username_login_attempt", { _key: await digest(`username:${data.username}`), _limit: 10 }),
      supabaseAdmin.rpc("consume_username_login_attempt", { _key: await digest(`ip:${ip}`), _limit: 30 }),
    ]);
    if (accountLimit.error || addressLimit.error) throw new Error("Sign-in is temporarily unavailable");
    if (!accountLimit.data || !addressLimit.data) throw new Error("Too many sign-in attempts. Try again in 15 minutes.");
    const profile = await supabaseAdmin.from("profiles").select("id").eq("username", data.username).maybeSingle();
    if (profile.error) throw new Error("Sign-in is temporarily unavailable");
    const account = profile.data ? await supabaseAdmin.auth.admin.getUserById(profile.data.id) : null;
    if (account?.error) throw new Error("Sign-in is temporarily unavailable");
    const email = account?.data.user?.email;
    const url = process.env["SUPABASE_URL"];
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
    if (!url || !key) throw new Error("Sign-in is temporarily unavailable");
    const { createPasswordClient } = await import("./username-auth.server");
    const client = createPasswordClient(url, key);
    // Unknown usernames also go through Auth to avoid an account-existence shortcut.
    const result = await client.auth.signInWithPassword({ email: email ?? "unknown-user@invalid.example", password: data.password });
    if (result.error || !email || !result.data.session) throw new Error("Incorrect login or password, or email not confirmed.");
    return { access_token: result.data.session.access_token, refresh_token: result.data.session.refresh_token };
  });