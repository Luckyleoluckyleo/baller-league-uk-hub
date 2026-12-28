# Baller League UK Hub — Living Handover Memory

> Persistent notes loaded into every `baller-maintainer` session.
> Keep this current after meaningful changes. **Never store secrets here.**

## Current state (last updated: 28 December 2026)

- **Season 4 is complete — SDS FC are the Final Four champions (28 Dec 2026).** Final: SDS FC 5-2 Wembley Rangers AFC at AO Arena, Manchester. Semi-finals: SDS FC 2-2 Prime FC (SDS won 3-2 on penalties — `shootout: {home:3, away:2}`), Wembley Rangers AFC 3-1 NDL FC. All 69 S4 matches loaded (GW12 = 3 knockout games); players/standings/reports/guide/team history/OG refreshed.
- **Shootout support (commit `d5ce190`):** `scripts/scrape.mjs` parses penalty shootout moments (flow `period >= 3`) into `match.shootout` and filters shootout kicks from goalscorers only when a shootout exists (preserves regular-time 30' goals like S4 GW5). `scrape-fixtures.mjs` handles `GAMEDAY F4` + infers `Semi-Final`/`Final` stage. Shootout result rendered on match pages (`match/[slug].astro`), generated reports (`generate-reports.mjs` — winner/title/narrative/facts), OG images, and `FinalFourBracket.astro` (winner highlight via `matchWinnerSlug`, `Pens X-Y`, finalists derived from semi winners while final pending/under way). `Match` type in `src/lib/league.ts` now has optional `shootout`.
- **Official S4 standings count playoff games:** the official standings widget now includes Final Four results on every game page (SDS P13, Wembley P13, NDL/Prime P12). Site `/table` still computes regular-season (GW≤11) standings via `standingsFor`; `verify-data.mjs` now auto-includes playoffs when official rows show `played > 11`. `verify-data` passes (11 warnings).
- **Final Four build-out (22 Dec 2026):** shared `src/components/FinalFourBracket.astro` + `src/lib/final-four.ts` power the bracket on `/final-four` and a compact version near the top of `/`.
- **GW11:** Monday 21 December 2026. **Final Four:** Monday 28 December 2026, AO Arena, Manchester. Tickets via official Fever redirect stored in `src/data/season4.json` → `finalFour`.
- **Season 4 line-up:** `yanited` = RTG FC (Danny Aarons), `rukkas-fc` = P17 FC (Alex Iwobi), new `toma` (Jay-Jay Okocha). Slugs stay legacy.
- Latest commit at time of writing: `d5ce190` feat: Final Four shootout support, semi-final results and refreshed stats (plus bot live commit `d9500ab` with the final result).

## Recent notable changes

- **Final Four night (28 Dec 2026):** semi-finals + final scraped, shootout win for SDS over Prime recorded and surfaced; final report `sds-fc-vs-wembley-rangers-afc-gw12.md` + OG generated; guide/team-history updated with SDS as S4 champion.

- **Player stats freshness fixed (15 Dec 2026):**
  - Root cause: `scripts/.cache-players/` had stale 3 Nov HTML and `scrape-players.mjs` never invalidated current-season stats; local GW10 update wrote stale stats; `verify-data.mjs` only checked S3 player goals.
  - `scrape-players.mjs`: meta/list pages now 24h TTL, active-season AJAX always force-refetched, historical seasons cached; added `--current` mode (~6s, refreshes active season only using existing metadata + list pages) used by `live-update.mjs` after results change (non-fatal, step 4/9).
  - `verify-data.mjs` now checks players.json goals vs match timeline for every season (S4 158/164 agree; remaining diffs are timeline/own-goal/parse gaps).
  - Re-scraped `players.json` → 164 players (was 146). Verified against official stats screenshot: goals Tyler Winters 17, Alfie Cerulli 15, Amin Belaid 14, Kadell Daniel 13, Sam Fitzgerald 13; assists Alfie Matthews 10, Stefan Ilic 9; shots Bilal Sayoud 81, Cerulli 78, Domingos Pires 64; minutes Archie Cunningham 293, Harvey Rees 292, Hafed Al Droubi 286; saves Archie Cunningham 75, Harry Wright 75, Dillon Barnes 67.
  - Full update run rebuilt 859 pages (new player pages/OGs/spotlights) and IndexNow submitted 626 URLs; verify-data passes with 11 historical/own-goal warnings.
- **GW10 data published** (`f05e0db`): match reports, standings/EP, players, guide, team history, OG images.
- **Automation hardened** (`e7176e5`):
  - `scripts/is-matchday.mjs`: matchday OR next day (UK time) counts as active (grace window for delayed runs); `FORCE=true`/`--force` overrides.
  - `scripts/scrape.mjs --live`: live window widened to 10 IDs back / 40 ahead.
  - `scripts/live-update.mjs`: honours `FORCE=true`.
  - `matchday-live.yml`: cron Mon 15:00–23:50 + Tue 00:00–01:50 UTC; `weekly-s4-update.yml`: Mon 23:30 + Tue 08:00 UTC fallback.
- **External cron via cron-job.org** (created 15 Dec 2026, documented in `AGENTS.md`; one-off helper `scripts/setup-external-cron.mjs`, safe to re-run):
  - Job `9084167` — "Baller League live update (Mon)" — every 10 min Mon 15:00–23:50 UTC → `matchday-live.yml`, body `{"ref":"main","inputs":{"force":"true"}}`.
  - Job `9084168` — "Baller League live update (Tue catch-up)" — every 10 min Tue 00:00–01:50 UTC → same.
  - Job `9084169` — "Baller League weekly full update (Tue)" — Tue 00:30 UTC → `weekly-s4-update.yml`, body `{"ref":"main"}`.
  - GitHub fine-grained PAT (`baller-hub-cron`) has Actions read/write on `Luckyleoluckyleo/baller-league-uk-hub`. User said it expires in **March** — recreate it before expiry and re-run `scripts/setup-external-cron.mjs` (check the exact expiry in GitHub Settings).
  - Root cause of stale GW10 site: GitHub scheduler delayed/dropped runs (no runs 12–15 Dec; the only scheduled live run fired Tue 8 Dec 04:41 and was skipped by the old exact-date gate).
- **Mobile nav fix:** `src/components/Nav.astro` mobile header is now logo + hamburger only (Tickets/Watch moved into a mobile-only quick-actions row inside the opened menu); fixed media-query order and added outside-tap/Escape/resize close handling.
- **Season 4 Final Four hub** (`c21c4f3`):
  - `/final-four` rewritten from hardcoded S3 archive to an S4 hub: hero/event facts, plain-English "What is the Final Four?" explainer (qualification, 1v4/2v3 semis, Grand Final, rules, shootout), dynamic top-four cards + stats/top scorers, TBD-seeded bracket that auto-fills after GW11/GW12 from `gamechangers.json` via `src/lib/league.ts` + `standingsFor()`, S4 table, Hall of Fame, S3 archive, watch links, FAQs, `SportsEvent` + `FAQPage` JSON-LD.
  - `src/data/season4.json` now has `finalFour` block (date, dateISO, day, doorsOpen, startTime, venue, city, ticketsUrl, format, notes, source).
  - Internal links added from `/season-4`, `/table`, `/fixtures`, and Season 4 guide prose.
  - Official reference: https://ballerleague.uk/en/post/the-ultimate-christmas-present-four-teams-one-trophy-one-unmissable-night

## Site/architecture quick map

- `src/data/`: `gamechangers.json` (authoritative matches, S1–S4), `players.json` (all seasons), `standings.json` (official tables + EP), `table.json` (team metadata/emoji + EP), `fixtures.json` (upcoming/results), `season4.json` (manual S4 intake + finalFour).
- Shared helpers: `src/lib/league.ts` (`CURRENT_SEASON`, `seasonMatches`, `playedMatches`, `standingsFor`, `formFor`, `teamColor`).
- Scripts: scrape (network) vs generate/build (pure). `npm.cmd run update` = 17 stages; `npm.cmd run live` = targeted matchday pipeline.
- Netlify: `netlify/functions/subscribe.mjs` (MailerLite newsletter; `MAILERLITE_API_KEY` in Netlify env); no other functions currently. Redirects in `netlify.toml` + generated `dist/_redirects`.
- `.opencode/`: `agent/baller-maintainer.md` (this agent), `command/gw-update.md`, `memory.md` (this file). Root `opencode.json` sets `default_agent` = `baller-maintainer` and `instructions` = `AGENTS.md` + `.opencode/memory.md`.

## Known gotchas / reminders

- `fixtures.json` `results[]` is still unread; `upcoming` drives previews. After a gameweek completes and next fixtures aren't published, `upcoming` may be `[]` legitimately.
- Match-page slugs: `/match/s{season}-{home}-vs-{away}-gw{n}`. News report slugs: `/news/{home}-vs-{away}-gw{n}` (no season prefix; historical collisions exist).
- GW11/GW12 have `type: "unknown"` Game Changers (no GCs) — don't treat as parse failure.
- Final Four ties level after 30 minutes go to penalties: shootout kicks appear as flow moments `period >= 3` and timeline minutes 30+, stored as `match.shootout` (not goalscorers/score). Only filter timeline goalscorers `minute <= 29` when `shootout` exists.
- Official S4 standings now include Final Four games (top four show P12/P13); `verify-data.mjs` includes playoffs for comparison when official rows have `played > 11`.
- Player `age` is null; one `detailed` key has `&amp;`; `verify-data` currently reports 11 acceptable warnings and prints `✅ PASS`.
- The Final Four page gets `gw11Complete` from `standings.every(played >= 11)`; once GW11 finishes it shows qualified teams/bracket teams and H2H for the seeded pairs; GW12 matches (gameweek 12) resolve to SF1 (1v4), SF2 (2v3), Final (remaining match).
- After editing `.opencode/` config/agent/instructions, opencode must be fully restarted before changes load.

## Automation behaviour (confirmed)

- **Live pipeline (every 10 min when results change):** fixtures → scrape --live → standings/EP → `scrape-players --current` → reports → guide → team history → new OG images → build.
- **Weekly full update (Tue 00:30 UTC):** full `npm run update` including players, previews, spotlights, OG people, verify, build, IndexNow.

## Pending / watch list

- Watch GW11 (21 Dec) then Final Four (28 Dec): verify live/weekly automations fire via cron-job.org; GW11 fixtures need to be picked up by `scrape-fixtures.mjs` (may appear after Monday night).
- After GW11, confirm `/final-four` shows final top four/bracket seeding; after GW12 confirm SF/Final scores + report links populate.
- PAT expiration: renew and re-run `scripts/setup-external-cron.mjs` before expiry (do not commit secrets).
- Optional SEO: submit updated `/final-four` URL in Search Console / IndexNow (IndexNow runs in full update).
