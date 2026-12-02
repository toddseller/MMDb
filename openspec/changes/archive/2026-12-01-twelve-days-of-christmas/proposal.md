# Proposal

## Why

The owner wants a "12 Days of Christmas" run: one email a day from December 14 to Christmas Day, each unwrapping part of the "Holiday Shows" collection, the way the song adds one gift a day. The collection email command can send a whole collection once, but it can't split one across days or send without the owner at the keyboard. The first email has to go out on Monday, December 14.

## What Changes

- A `--day N` option (1 to 12) on `bin/collection-email`. It sends that day's share of the collection in the song's pattern: day 1 gets one title, day 2 the next two, and so on up to twelve on day 12, which is 78 titles in all.
- With `--day`, the movies and shows are woven into one order, so the shows spread evenly through the twelve days instead of all coming last. Within each library the collection's own Plex sort still decides the order, so the owner arranges the schedule in Plex.
- A count guard. A day's send refuses to go out while the collection holds fewer than 78 titles, and titles after the 78th are ignored. A preview or a test of any day still works with fewer titles, so the owner can check a day before the 14th.
- With `--day`, the subject is generated, "On the 3rd day of Christmas, MYFLIX gave to me...". The collection's summary is still the hook.
- A systemd user timer on onyx (`mmdb-twelve-days`) sends the day's email at 08:00 Pacific on December 14 to 25, with the christmas theme and spotlight layout. A failed run retries hourly, up to three times.
- The weekly issue does not change. On Sunday, December 20 both emails go out.
- The collection is frozen by agreement from December 14 to 25. Nothing snapshots it, so an edit during the run would shift the later days.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `collection-email`: adds the day option, its title order and slicing, the count guard, the generated subject and the daily timed send. The rule that a collection is used whole, in Plex's order with movies first, now holds only when no day is given.

## Impact

- `newsletter/src/collection-run.tsx`: the `--day` option, the weaving, the slice, the guard and the subject. Tests in `newsletter/test/collection-run.test.ts`.
- `newsletter/systemd/`: a new `mmdb-twelve-days.service` and `.timer`, installed and enabled on onyx by December 13.
- `.claude/run/`: a script for rerunning one day by hand if all of its retries fail.
- `README.md` and `DOCKER_DEPLOYMENT.md`: the option and the timer.
- No new packages, settings or segments. The send uses the live segment the collection email already uses.
- Owner's work outside the code: grow "Holiday Shows" to 78 titles, set a custom sort in both libraries' collections, and write the summary on the Movies collection.
