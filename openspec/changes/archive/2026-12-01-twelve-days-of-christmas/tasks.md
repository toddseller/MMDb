# Tasks

Each task is test-first: write the test, see it fail for the right reason, then write the code.

## 1. The day option

- [x] 1.1 Add `--day` to `runCollection`, refusing anything but 1 to 12, and send day N's slice of the collection in Plex order; verify `collection-run.test.ts` covers day 1, day 3 (titles 4 to 6), day 0 and day 13 refused with nothing written, and a run without `--day` unchanged
- [x] 1.2 Weave movies and shows by running share before slicing; verify tests cover 52 movies with 26 shows (every three titles hold one show, day 12 holds 8 and 4), each library's order kept, and movies only
- [x] 1.3 Cut the woven order at 78 and add the count guard: `--send` short fails before any lookup, preview and test print the shortfall and go on, an empty day fails; verify tests cover 70 titles on `--send` (nothing published or sent), 40 titles on `--test` day 3 (sent, "38 missing" printed), 40 titles on day 12 preview (fails, nothing written) and 80 titles (79 and 80 on no day)
- [x] 1.4 Generate the subject "On the <ordinal> day of Christmas, MYFLIX gave to me..." when `--subject` is absent, and add the day to the broadcast name; verify tests cover days 1, 2, 3, 11 and 12, and a given subject winning
- [x] 1.5 Document `--day`, the song split, the 78-title rule, the weave and the freeze in `DOCKER_DEPLOYMENT.md` and `README.md`, and add `--day` to the command's usage line; verify the documented commands match the usage line

## 2. The timer

- [x] 2.1 Add `newsletter/systemd/mmdb-twelve-days.service` (Docker wait, the day computed in Pacific time, spotlight, christmas, `--send`, hourly retry up to three times) and `mmdb-twelve-days.timer`; verify `systemd-analyze verify` passes on both, `systemd-analyze calendar '*-12-14..25 08:00:00 America/Los_Angeles'` lists 14 to 25 December, and the ExecStart shell line prints day 3 for 16 December and 13 (refused) for 26 December when run with a fixed date
- [x] 2.2 Document installing, checking (`list-timers`, `journalctl`) and disabling the timer in `DOCKER_DEPLOYMENT.md`; verify the commands match the unit names
- [x] 2.3 Add the local `.claude/run/twelve-days-day` script that reruns a given day with `--send` on onyx (local only, not committed); verify running it without a day prints usage and sends nothing

## 3. Integration

- [x] 3.1 Run `npm run typecheck` and `npm test` in `newsletter/` and the repo's full suites; verify all pass
- [x] 3.2 With live Tautulli and TMDB, preview day 1 and day 3 of "Holiday Shows" without sending; verify the titles match the woven Plex order and the shortfall is printed
- [ ] 3.3 After release, on onyx: link and enable the timer, and check onyx's systemd is 244 or newer; verify `systemctl --user list-timers mmdb-twelve-days.timer` shows 14 December 08:00 Pacific next

## Workflow follow-up

- Owner, before 13 December: grow "Holiday Shows" to 78 titles, set a custom sort in both libraries' collections, write the summary on the Movies collection, then run `--day 1 --test` and `--day 12 --test`.
- Archive the change in the same PR as a second commit, `Archive twelve-days-of-christmas`.
