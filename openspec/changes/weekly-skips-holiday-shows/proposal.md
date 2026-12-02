# Proposal

## Why

The owner is downloading Christmas movies this week to fill the "Holiday Shows" collection for the 12 Days of Christmas emails (December 14 to 25). The weekly issue would announce them on Sunday, December 6, and spoil the run. Titles in that collection are presented by the 12 Days emails, so the weekly issue should leave them out. This has to ship before the December 6 issue.

## What Changes

- The weekly issue leaves out every movie in the "Holiday Shows" collection, and every show in it, including that show's new seasons and episodes.
- This is permanent, not a December window: a title added to the collection at any time is never announced in a weekly issue.
- A week whose only additions are in the collection sends no issue, the same as a week with no additions.
- If the collection can't be read (renamed, deleted, or Tautulli fails on that lookup), the issue still goes out with nothing left out, and the run says so in its log.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `weekly-newsletter`: adds a requirement that titles in the "Holiday Shows" collection are left out of the issue.

## Impact

- `newsletter/src/run.tsx`: reads the collection's titles through the existing `collection()` lookup and filters the week's additions. Tests in `newsletter/test/run.test.ts`.
- `DOCKER_DEPLOYMENT.md`: one sentence in the weekly newsletter section.
- No new settings or packages. Released through the normal tag; the newsletter image builds on each run.
