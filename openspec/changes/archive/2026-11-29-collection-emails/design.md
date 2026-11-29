# Design

## Context

`newsletter/` is a one-shot Node job (React Email, Resend broadcasts) that reads Plex only through Tautulli. `src/run.tsx` gathers, renders, writes the page, then sends. `src/cards.ts` turns a rating key into a TMDB poster, backdrop and Plex link. `src/emails/_parts.tsx` holds one `Layout` (hero plus grids) with a `Theme`, used by `regular` and `christmas`.

Tautulli, checked live on 2026-11-29:

- `get_collections_table` (per `section_id`) returns each collection's `ratingKey`, `title`, `summary` and `childCount`.
- `get_children_metadata` (`media_type=collection`) returns the titles with `rating_key`, `media_type`, `title`, `year` and `summary`.
- Movie and TV collections are separate even with the same name.

The look to match for spotlight is the owner's 2017 example: a dark page, a short hook, four wide titled images each over a red Play button.

## Goals / Non-Goals

**Goals:**

- A new email needs only a Plex collection and one command.
- Layouts take the same `Card` list the weekly job builds, so the weekly rotation can adopt them later.

**Non-Goals:**

- Weekly rotation of the new layouts, and how they would show the weekly labels ("8 episodes") or cope with a very long week.
- Scheduling, a name in the subject or in the weekly issue, a limit on how many titles a layout takes, and changes to the weekly issue's output.

## Decisions

**Entry point.** `src/collection.ts`, wrapped by a committed `bin/collection-email` so the owner types a short command on onyx:

```
bin/collection-email "Naughty List" [--layout spotlight|showcase|grid] [--theme dark|regular|christmas] [--subject "..."] [--test|--send]
```

The script runs `docker compose run --rm --build -T newsletter node_modules/.bin/tsx src/collection.ts "$@"`, so it uses the checked-out code and the job's existing environment. Arguments go through `node:util` `parseArgs`. Alternative: a web page in MMDb, rejected as far more work for an occasional task.

**Words live in Plex.** Title and summary come from the collection, so no campaign file or code change per email. Only the subject is a command option, because Plex has no third text field worth borrowing.

**Layout and theme are separate options.** The existing `Theme` type already carries the colours. `dark` is added; `regular` and `christmas` are exported from their templates. The christmas weekly banner stays with the weekly template.

**Shared frame.** The head, "View in browser", container and footer move out of `Layout` into a `Frame` that the weekly layout and the three collection layouts share. Grid reuses `HeroCard` and the tile rows. The weekly HTML must not change, which the existing template tests guard.

**Showcase alternation.** Even rows set `dir="rtl"` on the row (with `ltr` back on the text), so the art is first in source order and stays on top when columns stack on a phone, while Outlook still alternates sides.

**Spotlight follows the owner's sample.** Asked for during implementation: the layout copies the measurements of the owner's 2017 email at a 600px column, so it has its own header and footer and does not use the collection frame. The "MY" letters are an image, since mail clients can't be relied on to draw shapes: the owner's 3000px ribbon M beside a Y drawn to its stroke width, slant and colours (left arm and stem one bright ribbon, right arm dark behind it), oversized so the first picture cuts them off. The web app serves it from `https://mmdb.online/imgs/newsletter_my.png`. Alternative: `cdn.myflix.stream`, which needs a manual upload.

**Greeting.** Resend fills `{{{contact.first_name|Friend}}}` in the sent copy only. The summary is written to follow a name, so copies without one capitalize it.

**Titled artwork.** For spotlight only, ask TMDB `/{movie|tv}/{id}/images?include_image_language=en` and take the first backdrop, at `w780`. These are the ones with lettering; the default `backdrop_path` is usually textless and is what showcase and the fallback use. All four titles of the owner's example had several.

**Delivery is shared.** The save-page-then-broadcast steps move out of `run.tsx` into one function used by both, keeping the page-before-send rule. A preview writes the same kind of page, so what is previewed is what the browser copy will look like.

**Failed lookups.** Only `--send` stops on one: a preview or test is for looking at, and shows the error. A 404 counts as missing artwork, or a wrong ID in Plex would block that collection for good.

**Segments.** `--send` uses `RESEND_SEGMENT_ID`, `--test` uses `RESEND_TEST_SEGMENT_ID`. An unset value fails before rendering, and `--test` never falls back to the live segment.

## Risks / Trade-offs

- [The letters load from mmdb.online] → They appear only after a release has put the file there, and in old emails for as long as it stays.
- [On a phone the hook wraps taller than the letters] → They sit at the bottom of the header, so the art still cuts them off and black shows above.
- [Tautulli may not keep a collection's custom order] → Check against a reordered collection before finishing; if it doesn't, stop and ask, since the spec promises Plex's order.
- [`--send` reaches everyone at once] → It is never the default; the documented routine is preview, test, send.
- [Running `--send` twice sends twice] → Accepted: by hand and occasional.
- [A long collection makes a very long spotlight email, and Gmail clips large HTML] → Visible in the preview; use grid for long lists.
- [Preview pages pile up in `newsletter/issues/`] → Small files with unguessable names; delete by hand if wanted.
- [Unsubscribing from a test send unsubscribes that contact from everything] → Note it in the deploy doc.

## Migration Plan

1. Merge and release. Nothing runs on its own.
2. Add `RESEND_TEST_SEGMENT_ID` (the owner's existing test segment) to the server's `.env`.
3. On onyx: preview, test send, then send.

Rollback is reverting the release; the weekly timer is unaffected.
