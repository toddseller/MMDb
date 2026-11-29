# Tasks

Each task is test-first: write the test, see it fail for the right reason, then write the code.

## 1. Shared pieces

- [x] 1.1 Move the head, "View in browser", container and footer of `Layout` into a shared `Frame` and add the `dark` theme beside exported `regular` and `christmas` themes; verify the existing template tests pass unchanged and the weekly HTML for the preview props is identical before and after
- [x] 1.2 Move the save-page-then-broadcast steps out of `run.tsx` into a function that takes the segment, subject, broadcast name and rendered template; verify the existing run tests pass unchanged

## 2. Reading the collection

- [x] 2.1 Add the collection lookup through Tautulli (libraries 1 and 2, title match ignoring case, titles in Plex order with summaries); verify tests cover one library, both libraries with movies first, an unknown name listing the existing names, an empty collection and a Tautulli failure
- [x] 2.2 Build cards for the titles with poster, plain backdrop, titled backdrop (spotlight) and Plex link, and report fallbacks; verify tests cover a titled backdrop, none, no TMDB ID and a failing TMDB lookup, with no title dropped

## 3. Layouts

- [x] 3.1 Add the spotlight layout with preview props; verify rendered-HTML tests find each card's art, Play link, the title text only where the art is not titled, the hook, the footer and unsubscribe link, and neither email-only link in the browser copy
- [x] 3.2 Add the showcase layout with preview props; verify the same checks plus the blurb shortened to a few lines, alternating `dir`, art first in source order and a card without art
- [x] 3.3 Add the grid layout on `HeroCard` and the tile rows with preview props; verify tests cover the first title as hero, the rest as tiles, and a first title without wide art falling back to a tile
- [x] 3.4 Screenshot all three layouts in the dark theme, and the grid in christmas, at 700, 390 and 360px using the owner's four example titles and live artwork; verify the owner approves them before any commit

- [x] 3.5 Rebuild spotlight to match the owner's sample, with the "MY" letters in `public/imgs/`; verify rendered-HTML tests cover the header, art, bar, button, divider and footer, and screenshots at 700 and 360px
- [x] 3.6 Greet readers by first name in sent collection emails; verify tests cover the sent copy, the browser copy and an empty summary

## 4. The command

- [x] 4.1 Add `src/collection.ts` with the arguments, defaults and preview, test and send behaviour; verify tests cover preview sending nothing and printing the page address, `--test` and `--send` using their own segments, both flags, an unset segment, an unknown layout or theme, the default and given subjects, an empty summary and an unwritable issues folder
- [x] 4.2 Add `bin/collection-email` with its `.gitignore` exception; verify `git status` shows it, and a quoted two-word collection name reaches the job as one argument

## 5. Docs

- [x] 5.1 Document the command, the Plex collection conventions (title, summary, order), `RESEND_TEST_SEGMENT_ID` and the preview, test, send routine in `DOCKER_DEPLOYMENT.md`, `README.md`, `.env.example` and the `docker-compose.yml` comment; verify `docker compose --profile newsletter config` still succeeds

## 6. Integration

- [x] 6.1 Run `npm run typecheck` and `npm test` in `newsletter/` and the repo's full suites; verify all pass
- [x] 6.2 With live Tautulli and TMDB, build a preview from a real collection without sending; verify the hook matches its summary, and that after the owner sets a custom order in Plex the page follows it

## Workflow follow-up

- Run the ponytail review on the uncommitted diff before the first commit, then commit the code and archive the change in the same PR (`Archive collection-emails`).
- After release, owner and onyx: add `RESEND_TEST_SEGMENT_ID` to the server `.env`, then preview, test send (check Outlook and a phone) and send.
