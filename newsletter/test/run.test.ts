import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readdir, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { stubFetch, tautulli, tautulliData, json } from './fetch.ts'
import { run } from '../src/run.tsx'

process.env.TAUTULLI_KEY = 'test-key'
process.env.TMDB_TOKEN = 'test-token'
process.env.RESEND_API_KEY = 're_test'
process.env.RESEND_SEGMENT_ID = 'segment-1'

const NOW = new Date('2026-11-15T00:00:00')
const recent = String(Math.floor(NOW.getTime() / 1000) - 3600)
const carter = { rating_key: '1', section_id: '1', media_type: 'movie', title: 'Get Carter', year: '1971', added_at: recent }

type Collected = { rating_key: string, media_type: string }
const stocking: Collected = { rating_key: '99', media_type: 'movie' }

// "Holiday Shows" as Plex holds it: a movie half in library 1 and a TV half in library 2, each only when it has titles.
const holidayShows = (titles: Collected[]) => {
  const halves = { '1': titles.filter((t) => t.media_type === 'movie'), '2': titles.filter((t) => t.media_type !== 'movie') }
  return [
    tautulli('get_collections_table', (p) => tautulliData({ data: halves[p.get('section_id') as '1' | '2'].length
      ? [{ ratingKey: `c${p.get('section_id')}`, title: 'Holiday Shows', summary: '' }] : [] })),
    tautulli('get_children_metadata', (p) => tautulliData({ children_list: halves[p.get('rating_key')!.slice(1) as '1' | '2'] })),
  ]
}

const plex = (added: unknown[], holiday: Collected[] = [stocking]) => [
  ...holidayShows(holiday),
  tautulli('get_recently_added', () => tautulliData({ recently_added: added })),
  tautulli('get_server_identity', () => tautulliData({ machine_identifier: 'abc' })),
  tautulli('get_metadata', () => tautulliData({ guids: [] })),
]

type Broadcast = { segment_id: string, from: string, subject: string, html: string, send: boolean }

const resend = (sent: Broadcast[], status = 200) => (url: URL, init: RequestInit) => {
  if (url.host !== 'api.resend.com') return undefined
  assert.equal(`${init.method} ${url.pathname}`, 'POST /broadcasts')
  sent.push(JSON.parse(String(init.body)))
  return status === 200 ? json({ id: 'b1' }) : json({ name: 'restricted_api_key', message: 'This API key is restricted to only send emails' }, status)
}

test('a week with no additions sends nothing and writes nothing', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'issues-'))
  const sent: Broadcast[] = []
  stubFetch(...plex([]), resend(sent))

  await run(NOW, dir)

  assert.deepEqual(sent, [])
  assert.deepEqual(await readdir(dir), [])
})

test('a normal week writes one page and sends one broadcast that links to it', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'issues-'))
  const sent: Broadcast[] = []
  stubFetch(...plex([carter]), resend(sent))

  await run(NOW, dir)

  const [page] = await readdir(dir)
  assert.match(page, /^2026-11-15-.{8}\.html$/)
  assert.equal(sent.length, 1)
  const [broadcast] = sent
  assert.equal(broadcast.segment_id, 'segment-1')
  assert.equal(broadcast.from, 'MYFLIX Newsletter <info@myflix.stream>')
  assert.equal(broadcast.subject, 'Recently added to MYFLIX (Nov 15, 2026)')
  assert.equal(broadcast.send, true)
  assert.ok(broadcast.html.includes(`href="https://myflix.stream/newsletter/${page}"`))
  assert.ok(broadcast.html.includes('{{{RESEND_UNSUBSCRIBE_URL}}}'))
  assert.ok(broadcast.html.includes('{{{contact.email}}}'))
  const web = await readFile(join(dir, page), 'utf8')
  assert.match(web, /Get Carter/)
  assert.doesNotMatch(web, /RESEND_UNSUBSCRIBE_URL|contact\.email/)
})

test('a December issue uses the Christmas template', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'issues-'))
  const sent: Broadcast[] = []
  const december = new Date('2026-12-13T00:00:00')
  stubFetch(...plex([{ ...carter, added_at: String(Math.floor(december.getTime() / 1000) - 3600) }]), resend(sent))

  await run(december, dir)

  assert.match(sent[0].html, /Fresh under the tree\./)
})

test('a page that cannot be saved stops the run before anything is sent', async () => {
  const sent: Broadcast[] = []
  stubFetch(...plex([carter]), resend(sent))

  await assert.rejects(run(NOW, '/nonexistent/issues'), /ENOENT/)
  assert.deepEqual(sent, [])
})

test('a refused broadcast fails the run', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'issues-'))
  stubFetch(...plex([carter]), resend([], 401))

  await assert.rejects(run(NOW, dir), /Resend refused the broadcast: This API key is restricted to only send emails/)
})

test('a late run still covers the week since the Sunday midnight before the last one', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'issues-'))
  const sent: Broadcast[] = []
  const mondayRerun = new Date('2026-11-16T09:00:00')
  const justAfterThePreviousSunday = String(new Date('2026-11-08T01:00:00').getTime() / 1000)
  stubFetch(...plex([{ ...carter, added_at: justAfterThePreviousSunday }]), resend(sent))

  await run(mondayRerun, dir)

  assert.equal(sent.length, 1)
  assert.match(sent[0].html, /Get Carter/)
})

const krampus = { ...carter, rating_key: '2', title: 'Krampus', year: '2015' }
const santaClauses = (n: number) => ({ rating_key: `e${n}`, section_id: '2', media_type: 'episode', title: `Chapter ${n}`,
  parent_rating_key: '51', grandparent_rating_key: '50', grandparent_title: 'The Santa Clauses', media_index: String(n), added_at: recent })

const page = async (dir: string) => readFile(join(dir, (await readdir(dir))[0]), 'utf8')

test('a movie in Holiday Shows is left out of the issue', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'issues-'))
  stubFetch(...plex([krampus, carter], [{ rating_key: '2', media_type: 'movie' }]), resend([]))

  await run(NOW, dir)

  const web = await page(dir)
  assert.match(web, /Get Carter/)
  assert.doesNotMatch(web, /Krampus/)
})

test('episodes of a show in Holiday Shows are left out of the issue', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'issues-'))
  stubFetch(...plex([santaClauses(1), santaClauses(2), carter], [stocking, { rating_key: '50', media_type: 'show' }]), resend([]))

  await run(NOW, dir)

  const web = await page(dir)
  assert.match(web, /Get Carter/)
  assert.doesNotMatch(web, /Santa Clauses/)
})

test('a week of only Holiday Shows titles sends nothing and writes nothing', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'issues-'))
  const sent: Broadcast[] = []
  stubFetch(...plex([krampus], [{ rating_key: '2', media_type: 'movie' }]), resend(sent))

  await run(NOW, dir)

  assert.deepEqual(sent, [])
  assert.deepEqual(await readdir(dir), [])
})

for (const [why, collectionRoutes] of [
  ['no collection is called Holiday Shows', holidayShows([])],
  ['Tautulli fails on the collection lookup', [tautulli('get_collections_table', () => json({}, 500))]],
] as const) {
  test(`when ${why}, the issue goes out with nothing left out and a warning`, async () => {
    const dir = await mkdtemp(join(tmpdir(), 'issues-'))
    const sent: Broadcast[] = []
    const lines: string[] = []
    const log = console.log
    console.log = (line: string) => { lines.push(line) }
    stubFetch(...collectionRoutes, ...plex([krampus, carter]).slice(2), resend(sent))

    try { await run(NOW, dir) } finally { console.log = log }

    assert.equal(sent.length, 1)
    assert.match(await page(dir), /Krampus/)
    assert.ok(lines.some((line) => /^Holiday Shows not read \(.+\); nothing left out$/.test(line)), lines.join('\n'))
  })
}
