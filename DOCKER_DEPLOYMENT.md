# Docker Deployment Guide

## Overview

This project runs in Docker with Ruby 3.4, locally and on the production server, which deploys it with `bin/deploy` (see the README's Deployment section).

## File Structure

- `Dockerfile` - The Docker image, used locally and in production
- `docker-compose.yml` - The web service, with the code mounted for live reloading, and the weekly `newsletter` job
- `newsletter/` - The newsletter job's Node code, `Dockerfile` and systemd timer
- `systemd/` - The hourly Plex sync's systemd timer
- `config/puma.rb` - Puma web server configuration
- `.dockerignore` - Files to exclude from Docker builds
- `.env.example` - Template for environment variables

## Development Setup

### Quick Start

```bash
# Start development environment
docker compose up

# Or run in detached mode
docker compose up -d

# View logs
docker compose logs -f

# Stop containers
docker compose down
```

The application will be available at `http://localhost:4666`. The port is published on localhost only, so other machines on the network can't reach it; on the server, the Cloudflare tunnel reaches the container over the Docker network at `http://web:4666`.

### Features
- Live code reloading (volume mounted)
- `RACK_ENV` comes from `.env` and defaults to `development`; the production server's `.env` sets `production`
- Direct rackup server
- Source code synced to container

## Environment Variables

### Required Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL connection string | `postgres://user:pass@db-host:5432/mmdb` |
| `SESSION_SECRET` | Session encryption key (≥64 chars) | Generated secure random string |
| `JWT_SECRET` | API token signing key | Generated secure random string |

### Optional Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `WEB_CONCURRENCY` | `2` | Number of Puma workers |
| `PUMA_THREADS` | `5` | Threads per worker |
| `PORT` | `4666` | Application port |
| `PGPASS_FILE` | none | Host path of a `.pgpass` file (mode 600) with the database password; the web container reads it when `DATABASE_URL` has no password |

### API Keys

Configure these based on your external service accounts:
- `TAUTULLI_KEY`
- `TMDB_TOKEN`
- `RESEND_API_KEY` and `RESEND_SEGMENT_ID`, for the weekly newsletter only (see below)

## Generating a Secure Session Secret

```bash
# Generate a 64-byte random secret
ruby -e "require 'securerandom'; puts SecureRandom.hex(64)"
```

## Security Best Practices

1. **Never commit `.env` files** - Use `.env.example` as template
2. **Keep images updated** - Dependabot proposes base image and dependency updates each week
3. **Use strong secrets** - Generate random `SESSION_SECRET` and `JWT_SECRET` values

## Performance Tuning

### Adjust Puma Workers
```bash
# In .env file
WEB_CONCURRENCY=4  # Increase for more CPU cores
PUMA_THREADS=5     # Adjust based on workload
```

### Database Connection Pool
Ensure ActiveRecord pool size matches Puma threads in `config/database.rb`:
```ruby
pool: ENV.fetch('DB_POOL', 5).to_i
```

## Weekly newsletter

Every Sunday at midnight Pacific, the `newsletter` service emails the week's Plex additions through Resend and saves a browser copy of the issue that myflix.stream serves at `/newsletter/<date>-<random>.html`. Titles in the "Holiday Shows" collection, and new episodes of shows in it, are left out, since the 12 Days of Christmas emails present them; if the collection can't be read, the issue goes out with nothing left out and the log says "Holiday Shows not read". It runs once and exits. The `newsletter` compose profile keeps `docker compose up` from starting it, and `bin/deploy` doesn't build it: each run builds the image from the checked-out code.

**Settings** (the server's `.env`): `TAUTULLI_KEY` and `TMDB_TOKEN`, shared with the web app, plus:

| Variable | What it is |
|----------|------------|
| `RESEND_API_KEY` | A Resend key with "Full access": Resend refuses to create a broadcast with a "Sending access" key ("This API key is restricted to only send emails"). |
| `RESEND_SEGMENT_ID` | The Resend segment whose contacts receive the issue. Readers who unsubscribe stay in it and are skipped. |
| `RESEND_TEST_SEGMENT_ID` | A segment holding only your own address, for test sends of collection emails. Needed only for `--test`. |

The job runs on Pacific time (`TZ` in `docker-compose.yml`), so issue dates and the Christmas window (Dec 1 to 26) follow the Pacific calendar although the server runs on UTC.

**Issue pages** go to `~/MMDb/newsletter/issues/` (gitignored). myflix's compose file mounts that folder read-only into its nginx, so the two apps share this host path. Create it before either container first starts, or Docker creates it owned by root and the job can't write to it:

```bash
mkdir -p ~/MMDb/newsletter/issues
```

**The timer.** A systemd user timer (the `onyx` user has lingering on, so it runs without a login) starts the job. Install it once:

```bash
systemctl --user link ~/MMDb/newsletter/systemd/mmdb-newsletter.service ~/MMDb/newsletter/systemd/mmdb-newsletter.timer
systemctl --user enable --now mmdb-newsletter.timer
```

Day to day:

```bash
systemctl --user list-timers mmdb-newsletter.timer   # when it runs next
journalctl --user -u mmdb-newsletter -n 50          # what the last run printed
systemctl --user start mmdb-newsletter.service      # send this week's issue now
systemctl --user daemon-reload                      # after a pull that changed the unit files
```

**A test send** goes to another segment (for example, one holding only you) without touching the live list:

```bash
cd ~/MMDb && docker compose run --rm --build -e RESEND_SEGMENT_ID=<test segment id> newsletter
```

**Collection emails** are occasional themed emails of hand-picked titles, sent by hand and apart from the weekly issue. Make a collection in Plex first:

| In Plex | In the email |
|---------|--------------|
| Collection title | Headline (spotlight shows it only without a summary), and the name you give the command (letter case doesn't matter) |
| Collection summary | Hook line; optional. Write it to follow a name, such as "be naughty this Christmas!": sent copies read "Todd, be naughty..." from the contact's first name in Resend ("Friend" without one), and the browser copy capitalizes it |
| Titles, in the collection's order | One card each |

A movie collection and a TV collection with the same name are combined, movies first. Then, on onyx, preview, test, and send:

```bash
cd ~/MMDb
bin/collection-email "Naughty List"           # publishes a preview page and prints its address; sends nothing
bin/collection-email "Naughty List" --test    # emails RESEND_TEST_SEGMENT_ID
bin/collection-email "Naughty List" --send    # emails every subscriber
```

| Option | Values |
|--------|--------|
| `--layout` | `spotlight` (default): wide titled art over a Play button, best for 3 to 6 titles. `showcase`: art beside a short blurb, alternating, for 4 to 8. `grid`: one large title and poster tiles, for long lists. |
| `--theme` | `dark` (default), `regular`, `christmas` |
| `--subject` | The email's subject; otherwise "<collection title> on MYFLIX", or with `--day` "On the 3rd day of Christmas, MYFLIX gave to me..." |
| `--day` | 1 to 12: send one day of the 12 Days of Christmas (below) |

Spotlight's "MY" letters load from `https://mmdb.online/imgs/newsletter_my.png`, so release MMDb before the first send. The command names any title it had to show with plainer artwork, or none. If an artwork lookup fails (rather than finding nothing), `--send` sends nothing; run it again. Running `--send` twice sends twice. Test sends are real broadcasts, so unsubscribing from one removes that address from the weekly issue too.

**The 12 Days of Christmas** splits one collection over twelve emails in the song's pattern: day 1 sends the first title, day 2 the next two, up to twelve titles on day 12, so 78 titles in all. The collection's summary is each day's hook. When the collection is in both libraries, the shows are spread evenly among the movies, and each library's custom sort in Plex sets the order within movies and within shows, so the sort is the schedule. `--day N --send` refuses to send until the collection holds 78 titles; a preview or `--test` of any day works with fewer and prints how many are missing. Titles after the 78th are never used. Each day reads the collection when it runs, so don't edit it once the run starts: a change shifts every later day.

```bash
bin/collection-email "Holiday Shows" --day 12 --theme christmas --test   # check Christmas morning's email ahead of time
```

**The 12 Days timer** sends "Holiday Shows" to every subscriber at 8am Pacific from December 14 (day 1) to December 25, 2026 (day 12), in spotlight with the christmas theme. A failed run tries again every hour, up to three times. Install it once (retrying needs systemd 244 or later; check with `systemctl --version`):

```bash
systemctl --user link ~/MMDb/newsletter/systemd/mmdb-twelve-days.service ~/MMDb/newsletter/systemd/mmdb-twelve-days.timer
systemctl --user enable --now mmdb-twelve-days.timer
systemctl --user list-timers mmdb-twelve-days.timer   # should show Dec 14, 16:00 UTC next
journalctl --user -u mmdb-twelve-days -n 50          # what the last run printed
```

If a day fails all its retries, send it by hand: `bin/collection-email "Holiday Shows" --day N --layout spotlight --theme christmas --send`. The year is in the timer's schedule, so it fires no more after December 25; `systemctl --user disable --now mmdb-twelve-days.timer` tidies it away, or stops the run early.

**Templates** live in `newsletter/src/emails/`. `newsletter/src/templates.ts` lists the regular templates, which rotate weekly, and the holiday windows, which take over on their dates. To see them with sample data:

```bash
cd newsletter && npm ci && npm run preview   # React Email's preview server
```

## Plex sync

Plex sends its `library.new` webhook once, before the owner can fix a wrong match, and an import that finds nothing then is never retried. So movies and shows store the owner's Plex item ID (`plex_key`), and an hourly job, `rake plex:sync`, looks at what Plex added in the last 7 days (through Tautulli, with `TAUTULLI_KEY`):

- A movie whose Plex title or year no longer matches its linked MMDb movie is replaced: the movie Plex now names is imported and linked, and the old one leaves the owner's collection. Its row, and any rating on it, is then deleted, unless another user has the movie.
- A movie or episode MMDb doesn't have is imported the way the webhook would.

It prints one line for each movie added, deleted ("Deleted movie") or removed but kept for another user ("Removed movie"), and each episode added or still missing, and nothing when all is in order.

**Linking existing titles.** Run once after the deploy that adds `plex_key`. It is safe to repeat, and fills in only rows still unlinked:

```bash
cd ~/MMDb && docker compose exec -T web bundle exec rake plex:link < /dev/null
```

It links by name and a year within one, and links a movie whose only same-name entry has another year (printed as "Linked across years"). It prints every Plex item it left unlinked. It never changes a title, year or collection.

**The timer.** Install it once:

```bash
systemctl --user link ~/MMDb/systemd/mmdb-plex-sync.service ~/MMDb/systemd/mmdb-plex-sync.timer
systemctl --user enable --now mmdb-plex-sync.timer
```

Day to day:

```bash
systemctl --user start mmdb-plex-sync.service   # run it now
journalctl --user -u mmdb-plex-sync -n 50      # what the last runs printed
```

## Monitoring

Health check endpoint is built-in:
```bash
curl http://localhost:4666/
```
