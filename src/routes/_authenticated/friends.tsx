import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Search, UserPlus, Users, Check, X } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/finly/AppShell";
import { UsernameField } from "@/components/finly/UsernameField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useProfile } from "@/lib/finly/account";
import { useI18n } from "@/lib/finly/i18n";
import { usernameSchema } from "@/lib/finly/username";
import { listFriends, searchFriend, sendFriendRequest, respondFriendRequest } from "@/lib/friends.functions";

export const Route = createFileRoute("/_authenticated/friends")({
  head: () => ({ meta: [
    { title: "Friends — Cashloria" },
    { name: "description", content: "Find friends by username and manage your Cashloria friend requests." },
    { property: "og:title", content: "Friends — Cashloria" },
    { property: "og:description", content: "Your friends and friend requests on Cashloria." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex, nofollow" },
  ] }),
  component: FriendsPage,
});

function FriendsPage() {
  const { user } = Route.useRouteContext();
  const { localize, t } = useI18n();
  const profile = useProfile(user.id);
  const load = useServerFn(listFriends);
  const search = useServerFn(searchFriend);
  const send = useServerFn(sendFriendRequest);
  const respond = useServerFn(respondFriendRequest);
  const qc = useQueryClient();
  const queryKey = ["friends", user.id];
  const friends = useInfiniteQuery({
    queryKey,
    initialPageParam: 0,
    queryFn: ({ pageParam }) => load({ data: { offset: pageParam } }),
    getNextPageParam: (page, _pages, offset) => page.length > 0 ? offset + page.length : undefined,
  });
  const [username, setUsername] = useState("");
  const [result, setResult] = useState<{ user_id: string; username: string } | null>(null);
  const [searched, setSearched] = useState(false);
  const [busy, setBusy] = useState(false);
  const rows = Array.from(new Map((friends.data?.pages.flat() ?? []).map(row => [row.id, row])).values());
  const existing = result ? rows.find(row => row.requester_id === result.user_id || row.recipient_id === result.user_id) : undefined;

  async function find(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    const parsed = usernameSchema.safeParse(username);
    if (!parsed.success) { toast.error(t("Use 3–24 letters, numbers or underscores; start with a letter.")); return; }
    setBusy(true); setSearched(false); setResult(null);
    try { setResult(await search({ data: { username: parsed.data } })); setSearched(true); }
    catch { toast.error(t("Could not search friends")); }
    finally { setBusy(false); }
  }

  async function act(action: () => Promise<unknown>, message: string) {
    if (busy) return;
    setBusy(true);
    try { await action(); await qc.invalidateQueries({ queryKey }); toast.success(t(message)); }
    catch (error) { toast.error(t(error instanceof Error ? error.message : "Could not update friends")); }
    finally { setBusy(false); }
  }

  return localize(<AppShell>
    <div className="mx-auto max-w-2xl space-y-7">
      <header className="flex items-center gap-3"><Users className="size-7 shrink-0 text-primary" /><h1 className="font-display text-3xl font-bold">Friends</h1></header>
      {profile.isPending ? <p role="status">Loading…</p> : profile.isError ? <div role="alert"><p>Could not load your profile</p><Button variant="outline" onClick={() => void profile.refetch()}>Try again</Button></div> : profile.data ? <UsernameField userId={user.id} username={profile.data.username} /> : null}
      <section className="space-y-3 border-t border-border pt-5">
        <h2 className="font-display text-xl font-bold">Find a friend</h2>
        <form onSubmit={find} className="space-y-2">
          <Label htmlFor="friend-username">Friend's username</Label>
          <div className="flex gap-2"><Input id="friend-username" value={username} required minLength={3} maxLength={24} onChange={e => { setUsername(e.target.value); setResult(null); setSearched(false); }} className="min-w-0 flex-1" /><Button type="submit" disabled={busy || !profile.data?.username}><Search />Search</Button></div>
        </form>
        {searched && !result && <p role="status" className="text-sm text-muted-foreground">User not found. Check the username; you cannot add yourself.</p>}
        {result && <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card p-4">
          <span data-user-content className="min-w-0 break-all font-semibold">@{result.username}</span>
          <Button disabled={busy || !!existing || friends.isPending || friends.isError} onClick={() => void act(() => send({ data: { username: result.username } }), "Friend request sent")}><UserPlus />{existing?.status === "accepted" ? "Already friends" : existing ? "Request pending" : "Add friend"}</Button>
        </div>}
      </section>
      {friends.isPending ? <p role="status">Loading friends…</p> : friends.isError ? <div role="alert"><p>Could not load friends</p><Button variant="outline" onClick={() => void friends.refetch()}>Try again</Button></div> : <>
        {(["incoming", "outgoing", "accepted"] as const).map(group => {
          const items = rows.filter(row => group === "accepted" ? row.status === "accepted" : row.status === "pending" && (group === "incoming" ? row.recipient_id === user.id : row.requester_id === user.id));
          return <section key={group} className="space-y-3 border-t border-border pt-5">
            <h2 className="font-display text-xl font-bold">{group === "incoming" ? "Incoming requests" : group === "outgoing" ? "Sent requests" : "My friends"}</h2>
            {!items.length ? <p className="text-sm text-muted-foreground">{group === "accepted" ? "No friends yet" : "No requests"}</p> : <ul className="space-y-2">{items.map(row => <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card p-4">
              <span data-user-content className="min-w-0 break-all font-semibold">@{row.username ?? "—"}</span>
              <div className="flex flex-wrap gap-2">
                {group === "incoming" && <Button size="sm" disabled={busy} onClick={() => void act(() => respond({ data: { id: row.id, action: "accept" } }), "Friend request accepted")}><Check />Accept</Button>}
                <Button size="sm" variant="outline" disabled={busy} onClick={() => void act(() => respond({ data: { id: row.id, action: "remove" } }), group === "accepted" ? "Friend removed" : "Request removed")}><X />{group === "incoming" ? "Decline" : group === "outgoing" ? "Cancel request" : "Remove friend"}</Button>
              </div>
            </li>)}</ul>}
          </section>;
        })}
      </>}
      {friends.hasNextPage && <Button variant="outline" disabled={friends.isFetchingNextPage || busy} onClick={() => void friends.fetchNextPage()}>{friends.isFetchingNextPage ? "Loading…" : "Load more"}</Button>}
      {friends.isFetchNextPageError && <p role="alert">Could not load friends</p>}
    </div>
  </AppShell>);
}