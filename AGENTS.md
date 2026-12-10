<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Use semantic global design tokens and shared Button controls for Cashloria presentation; this keeps themes and accessibility consistent.
- Store last-opened lesson as a device-local navigation preference separate from cloud learning results; this avoids altering completion data or the database schema.
- Localize presentation trees through the shared i18n boundary and notifications through its text translator; retain English keys, form values and authored content so switching languages never mutates application data.
- Keep usernames normalized and immutable on private profiles; broker username/password sign-in server-side with durable attempt limits so anonymous clients cannot resolve usernames to emails.
- Keep friendships participant-private and mutate them through caller-checked SQL functions; expose only usernames for friend discovery to prevent leaking profiles or learning progress.
