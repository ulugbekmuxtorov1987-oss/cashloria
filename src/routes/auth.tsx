import { useI18n } from "@/lib/finly/i18n";
import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { BrandMark } from "@/components/finly/BrandMark";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { signInWithUsername } from "@/lib/username-auth.functions";
import { usernameSchema } from "@/lib/finly/username";

export const Route = createFileRoute("/auth")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Sign in — Cashloria" },
      { name: "description", content: "Sign in to Cashloria to save your progress, XP and streak." },
      { property: "og:title", content: "Sign in — Cashloria" },
      { property: "og:description", content: "Sign in to Cashloria to save your progress, XP and streak." },
      { name: "robots", content: "noindex" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const { localize, t } = useI18n();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [identity, setIdentity] = useState("");
  const [confirmation, setConfirmation] = useState(false);
  const [recover, setRecover] = useState(false);
  const [notice, setNotice] = useState("");
  const usernameSignIn = useServerFn(signInWithUsername);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) navigate({ to: "/profile", replace: true });
    });
  }, [navigate]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setNotice("");
    setBusy(true);
    try {
      if (recover) {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/reset-password` });
        if (error) throw error;
        setNotice("Password reset link sent — check your email.");
        return;
      }
      if (mode === "signin") {
        if (identity.includes("@")) {
          const { error } = await supabase.auth.signInWithPassword({ email: identity.trim(), password });
          if (error) throw new Error("Incorrect login or password, or email not confirmed.");
        } else {
          const parsed = usernameSchema.safeParse(identity);
          if (!parsed.success) throw new Error("Use 3–24 letters, numbers or underscores; start with a letter.");
          const session = await usernameSignIn({ data: { username: parsed.data, password } });
          const { error } = await supabase.auth.setSession(session);
          if (error) throw error;
        }
        navigate({ to: "/profile", replace: true });
      } else {
        const parsed = usernameSchema.safeParse(username);
        if (!parsed.success) throw new Error("Use 3–24 letters, numbers or underscores; start with a letter.");
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: window.location.origin, data: { username: parsed.data } },
        });
        if (error) {
          if (error.message.includes("Database error saving new user")) throw new Error("This username is unavailable. Choose another.");
          throw error;
        }
        if (data.session) navigate({ to: "/profile", replace: true });
        else { setConfirmation(true); setPassword(""); }
      }
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Something went wrong");
      toast.error(t(err instanceof Error ? err.message : "Something went wrong"));
    } finally {
      setBusy(false);
    }
  }

  return localize((
    <main className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-6">
        <Link to="/" className="text-sm font-semibold text-muted-foreground hover:text-foreground">
          ← Back to Cashloria
        </Link>
        <BrandMark size={40} className="mt-4" />
        <h1 className="mt-4 font-display text-2xl font-extrabold">
          {recover ? "Reset your password" : mode === "signin" ? "Welcome back to Cashloria" : "Create your Cashloria account"}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Save your XP, streak and completed lessons across devices.
        </p>

        {confirmation ? <p role="status" className="mt-5 text-sm">Check your email to confirm your account.</p> : <form onSubmit={submit} className="mt-5 space-y-4">
          {mode === "signup" || recover ? <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" autoComplete="email" required maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} />
          </div> : <div className="space-y-1.5">
            <Label htmlFor="identity">Username or email</Label>
            <Input id="identity" autoComplete="username" required maxLength={254} value={identity} onChange={e => setIdentity(e.target.value)} />
          </div>}
          {mode === "signup" && !recover && <div className="space-y-1.5">
            <Label htmlFor="username">Username</Label>
            <Input id="username" autoComplete="username" required minLength={3} maxLength={24} value={username} onChange={e => setUsername(e.target.value)} />
            <p className="text-xs text-muted-foreground">Use 3–24 letters, numbers or underscores; start with a letter.</p>
            <p className="text-xs text-muted-foreground">Your username is unique and cannot be changed after saving.</p>
          </div>}
          {!recover && <div className="space-y-1.5">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              required
              minLength={6}
              maxLength={128}
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>}
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? "Please wait…" : recover ? "Send reset link" : mode === "signin" ? "Sign in" : "Sign up"}
          </Button>
        </form>}
        {notice && <p role="alert" className="mt-3 break-words text-sm">{t(notice)}</p>}

        {mode === "signin" && !recover ? (
          <Button variant="ghost"
            type="button"
            className="mt-3 w-full text-sm font-semibold text-muted-foreground hover:text-foreground"
            disabled={busy}
            onClick={() => { setRecover(true); setNotice(""); setPassword(""); }}
          >
            Forgot password?
          </Button>
        ) : null}

        <Button variant="ghost"
          type="button"
          className="mt-4 w-full text-sm font-semibold text-primary"
          disabled={busy}
          onClick={() => { setMode(recover || confirmation ? "signin" : mode === "signin" ? "signup" : "signin"); setRecover(false); setConfirmation(false); setNotice(""); setPassword(""); }}
        >
          {recover || confirmation ? "Back to sign in" : mode === "signin" ? "Need an account? Sign up" : "Already have an account? Sign in"}
        </Button>

        <Link
          to="/learn"
          className="mt-4 block text-center text-sm font-semibold text-muted-foreground hover:text-foreground"
        >
          Continue as guest
        </Link>
      </div>
    </main>
  ));
}
