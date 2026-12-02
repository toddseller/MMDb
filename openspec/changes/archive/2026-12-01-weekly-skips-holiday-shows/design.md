# Design

## Context

`run()` in `newsletter/src/run.tsx` gets the week's additions from `recentlyAdded()` and passes them to `cards()`, which groups episodes and seasons under their show with `showKey` (`group.ts`). `collection()` in `tautulli.ts` already finds a named collection in both libraries and returns its titles; it throws when no collection has the name, or when a matching one lists no titles.

## Goals / Non-Goals

**Goals:** filter before any artwork lookup, reusing `collection()` and the show key the grouping already uses.

**Non-Goals:** no setting for the collection name and no list of several collections. It is "Holiday Shows" in code, as in the 12 Days timer, and becomes a setting only if another collection ever needs it.

## Decisions

**Filter right after `recentlyAdded()`.** Collect the collection's rating keys, then drop an addition whose own key, or for a season its parent key, or for an episode its grandparent key, is among them. That is the same key `group.ts` uses for the show. The existing "nothing added" check then runs on the filtered list, so an all-holiday week sends nothing without a new branch. Alternative: filter cards after `cards()`. Rejected, because it would pay for artwork lookups of titles that are then thrown away.

**Any failure to read the collection sends the issue unfiltered.** The weekly run has no retry, so failing it would lose the whole week's issue to spare a few titles. `collection()` fails the same way for a missing name and for a Tautulli error, and both get the same answer: catch it, print `Holiday Shows not read (<message>); nothing left out`, and go on. Alternative: fail the run. Rejected for the reason above.

## Risks / Trade-offs

- [The collection is renamed and the next issue announces holiday titles] → The warning is in `journalctl --user -u mmdb-newsletter`; the name is one constant to change.
- [A title is announced and later added to the collection] → Nothing to undo; the rule only affects issues sent after the title joins.
