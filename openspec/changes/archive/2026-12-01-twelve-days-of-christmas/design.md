# Design

## Context

`bin/collection-email` runs `newsletter/src/collection.ts` in the newsletter container. `runCollection` in `collection-run.tsx` parses the options, calls `collection()` in `tautulli.ts` (movie collection's children, then the TV collection's, each in Plex order, every item carrying `media_type`), builds cards with TMDB art through `collectionCards`, and hands the rendered email to `publish`. The weekly newsletter already runs from a systemd user timer on onyx (`newsletter/systemd/mmdb-newsletter.*`), which waits for Docker and runs the compose service with `--build`.

## Goals / Non-Goals

**Goals:**
- One run of the existing command per day, with the day as its only new input.
- Look up artwork only for the day's titles, not the whole collection.

**Non-Goals:**
- No snapshot of the collection; the owner freezes it by agreement.
- No alert when every retry fails; the owner checks `journalctl` and reruns by hand.
- No per-day hooks or layouts.
- Nothing reusable for other holidays: the timer names the collection, dates and theme directly. A later run (another year, another series) edits the unit.

## Decisions

**Everything day-specific lives in `runCollection`.** After `collection()` returns, and only when `--day` is given: split the items into movies (`media_type === 'movie'`) and the rest, weave them, cut the order at 78, check the count, take the day's slice, then pass that slice to `collectionCards` as today. Without `--day` nothing changes. Alternative: a new entry point for the twelve days. Rejected, because it would duplicate the option parsing, guards and publishing the command already has.

**Weave by running share.** Walk positions 1 to T (T = movies + shows). Position i is a show when the shows taken so far fall behind `floor(i * S / T)`, otherwise a movie. This is the Bresenham line rule. It spreads the shows as evenly as integers allow, keeps each list's order, and gives an exact count over any span, so no day's share drifts. Alternative: round each day's show count separately. Rejected, because the rounding errors add up across the days and a title could be skipped or repeated.

**Weave first, then cut at 78.** Extra titles drop from the end of the woven order, so the 78 that are used keep the same mix. The guard counts the woven order before the cut.

**Slice by triangular numbers.** Day N is `order.slice(N*(N-1)/2, N*(N+1)/2)`. When the slice is empty (a preview of a late day while the collection is still short), the run fails like a collection with no titles.

**The count guard sits beside the existing failed-lookup guard.** It runs before artwork lookups, so a short `--send` fails fast and costs nothing. For a preview or a test it prints "N of 78 titles; M missing" and goes on.

**The subject is generated only when `--subject` is absent.** The ordinal comes from a small lookup: `1st`, `2nd`, `3rd`, otherwise `th`. That is correct for 1 to 12, the only days allowed. The broadcast name gains the day ("Holiday Shows day 3 2026-12-16"), so the twelve broadcasts can be told apart in Resend.

**The timer computes the day in the shell.** `mmdb-twelve-days.service` runs `bin/collection-email "Holiday Shows" --day <n> --layout spotlight --theme christmas --send` through `/bin/sh -c`, with n = Pacific day of month minus 13. In a unit file, `%` and `$` must be written `%%` and `$$`. An out-of-range n is refused by the command's own 1-to-12 check, so a misfire on another date sends nothing. `mmdb-twelve-days.timer` uses `OnCalendar=2026-12-14..25 08:00:00 America/Los_Angeles` and `Persistent=true`, like the weekly timer. The year is pinned because `*-12-14..25` would fire again next December if the timer were left enabled. Alternative: compute the day in TypeScript from `now` (`--day today`). Rejected: it would add a date and time-zone parse to the command for a single caller.

**Retries come from systemd.** `Restart=on-failure`, `RestartSec=1h`, plus `StartLimitIntervalSec=5h` and `StartLimitBurst=4` in `[Unit]`. That allows the first run and three retries, and the limit resets before the next morning. `Restart=` on a `Type=oneshot` unit needs systemd 244 or later; check onyx's version when installing.

**Manual rerun.** `.claude/run/twelve-days-day` takes a day number, SSHes to onyx and runs the same command with `--send`. The owner uses it only when all of a day's retries have failed.

## Risks / Trade-offs

- [The collection is edited during the run, so later days shift, and a title can repeat or be missed] → Frozen by agreement; the README and the proposal say so.
- [Resend accepts the broadcast but the process fails afterwards, so a retry sends twice] → The send is the last step and nothing after it can fail except the final log line. Accepted.
- [Onyx is down past 08:00 and comes back on a later date, so `Persistent=true` sends that date's day and the missed day is skipped] → The owner reruns the missed day by hand if wanted.
- [Onyx is down across one 8am and comes back before the next, so the catch-up run computes the new date's day and 8am sends it again] → An `ExecCondition` skips any run before 8am Pacific, so 8am sends the day once; the missed day is rerun by hand.
- [Twelve full-width images on day 12 make a long email] → The owner checks with `--day 12 --test` before the 14th and can change the layout in the unit.
- [Every retry fails and the day is silently missed] → The owner checks `journalctl --user -u mmdb-twelve-days`. An alert is deliberately left out.

## Migration Plan

1. Merge and release before December 13. The newsletter image builds on each run, so no deploy step is needed beyond `git pull` on onyx.
2. On onyx: `systemctl --user link` the two units, then `enable --now mmdb-twelve-days.timer`, then `systemctl --user list-timers` to confirm December 14, 08:00 Pacific is next.
3. Before the 14th, the owner runs `--day 1 --test` and `--day 12 --test` once the collection holds 78 titles.
4. Rollback: `systemctl --user disable --now mmdb-twelve-days.timer`. Because the year is pinned, the timer has nothing left to fire after December 25, 2026; disabling it is tidy but optional.
