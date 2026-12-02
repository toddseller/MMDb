# Tasks

Each task is test-first: write the test, see it fail for the right reason, then write the code.

## 1. Leaving out Holiday Shows

- [x] 1.1 Filter the week's additions against the "Holiday Shows" collection in `run()`, by the movie's key or the show's key for seasons and episodes; verify `run.test.ts` covers a holiday movie left out beside a regular one, episodes of a collected show left out, an all-holiday week sending nothing, and existing tests passing with the collection stubbed
- [x] 1.2 Send unfiltered with a printed warning when the collection can't be read; verify tests cover a missing collection and a Tautulli error on the collection lookup, each still sending the full issue
- [x] 1.3 Add one sentence to the weekly newsletter section of `DOCKER_DEPLOYMENT.md` and the README's newsletter paragraph; verify it names the collection and the warning

## 2. Integration

- [x] 2.1 Run `npm run typecheck` and `npm test` in `newsletter/` and the repo's full suites; verify all pass
- [x] 2.2 Against live Tautulli, without sending, list this week's additions with and without the filter; verify the downloaded Christmas movies already in the collection drop out and nothing else does

## Workflow follow-up

- Release before Saturday, December 5, so the December 6 issue uses it.
- Archive the change in the same PR as a second commit, `Archive weekly-skips-holiday-shows`.
