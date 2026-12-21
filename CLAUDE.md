@AGENTS.md

## Start of every session: Supabase move (pending)

GitHub: Pivotroom stays in `pivotroomafrica/LocalBuild` (decided
2026-12-19; `tihitina1621/pivotroom` is only a backup copy). Supabase: the
owner may still move Pivotroom to a NEW Supabase project. Before any other
work, follow
"Start-of-session check" in `docs/MOVING-GITHUB-AND-SUPABASE.md`: confirm
which repo and which Supabase project are live now, and report what is
still missing from that checklist. Don't run migrations, deploy functions
or change settings on any Supabase project until the owner has confirmed
which one is live. Remove this section once the checklist is complete.

## Deploy reminder

Whenever the owner asks about deploying, or a deploy is about to happen,
give them `docs/DEPLOY-CHECKLIST.md` as a numbered step list (adjusted to
what has already been done). Keep that file up to date when deploy steps
change.
