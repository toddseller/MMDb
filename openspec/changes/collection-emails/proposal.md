# Proposal

## Why

The weekly issue only announces what is new. The owner also wants occasional themed emails of hand-picked titles (holiday lineups, "non-Christmas Christmas movies"), like one they made for a friend's server, in more than one style. The Christmas season starts December 1.

## What Changes

- A command, run by hand, that builds an email from a Plex collection: the collection's title names it, its summary is the hook line, and its movies and shows are the cards.
- Three layouts to choose from: **spotlight** (stacked wide art with a Play button each), **showcase** (art and a blurb in alternating rows) and **grid** (the weekly issue's hero and poster tiles).
- Sent emails greet each reader by first name. Spotlight copies the owner's earlier email, with new "MY" ribbon letters served from `public/imgs/`.
- Three colour themes, chosen separately from the layout: dark, regular and christmas.
- By default the command only builds a preview page. Sending to the test segment and sending to everyone each have to be asked for.
- A new optional setting, `RESEND_TEST_SEGMENT_ID`, for the test send.
- The weekly issue does not change. Reusing the new layouts in its rotation is a later change.

## Capabilities

### New Capabilities

- `collection-email`: themed emails built by hand from a Plex collection, with a choice of layout and colours, preview, test send and real send.

### Modified Capabilities

None.

## Impact

- `newsletter/`: a new entry point, three layouts on the shared email parts, a collection lookup through Tautulli, titled artwork from TMDB.
- `bin/collection-email` (new) and the `.gitignore` exception for it.
- `.env.example`, `README.md`, `DOCKER_DEPLOYMENT.md`; `RESEND_TEST_SEGMENT_ID` in the server's `.env`.
- Uses the same Resend sender, live segment, unsubscribe handling and `/newsletter/` pages as the weekly issue. No new packages.
