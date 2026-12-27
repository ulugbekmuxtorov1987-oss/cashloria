import { useState } from "react";
import { toast } from "sonner";
import { useI18n } from "@/lib/finly/i18n";
import { useUpdateProfile } from "@/lib/finly/account";
import { usernameSchema } from "@/lib/finly/username";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function UsernameField({ userId, username }: { userId: string; username: string | null }) {
  const { localize, t } = useI18n();
  const [value, setValue] = useState("");
  const update = useUpdateProfile(userId);
  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (update.isPending) return;
    const parsed = usernameSchema.safeParse(value);
    if (!parsed.success) { toast.error(t("Use 3–24 letters, numbers or underscores; start with a letter.")); return; }
    try {
      await update.mutateAsync({ username: parsed.data });
      toast.success(t("Username saved"));
    } catch { toast.error(t("This username is unavailable. Choose another.")); }
  }
  return localize(<div className="space-y-2">
    <Label htmlFor="profile-username">Username</Label>
    {username ? <p data-user-content className="break-all font-semibold">@{username}</p> : <form onSubmit={save} className="flex flex-wrap gap-2">
      <Input id="profile-username" autoComplete="username" required minLength={3} maxLength={24} value={value} onChange={e => setValue(e.target.value)} className="min-w-0 flex-1 basis-40" />
      <Button type="submit" disabled={update.isPending}>{update.isPending ? "Saving…" : "Save username"}</Button>
    </form>}
    <p className="text-sm text-muted-foreground">Your username is unique and cannot be changed after saving.</p>
    {!username && <p className="text-sm text-muted-foreground">Use 3–24 letters, numbers or underscores; start with a letter.</p>}
  </div>);
}