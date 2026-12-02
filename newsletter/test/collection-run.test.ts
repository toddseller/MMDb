import { test, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readdir, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { stubFetch, tautulli, tautulliData, json } from './fetch.ts'
import { runCollection } from '../src/collection-run.tsx'

process.env.TAUTULLI_KEY = 'test-key'
process.env.TMDB_TOKEN = 'test-token'
process.env.RESEND_API_KEY = 're_test'
beforeEach(() => {
  process.env.RESEND_SEGMENT_ID = 'live'
  process.env.RESEND_TEST_SEGMENT_ID = 'trial'
})

const NOW = new Date('2026-12-01T09:00:00')

type Broadcast = { segment_id: string, from: string, subject: string, name: string, html: string, send: boolean }

const stub = (summary = 'Be naughty this Christmas!') => {
  const sent: Broadcast[] = []
  const lines: string[] = []
  stubFetch(
    tautulli('get_collections_table', (p) => tautulliData({ data: p.get('section_id') === '1' ? [{ ratingKey: '10', title: 'Naughty List', summary }] : [] })),
    tautulli('get_children_metadata', () => tautulliData({ children_list: [{ rating_key: '1', media_type: 'movie', title: 'Die Hard', year: '1988', summary: '' }] })),
    tautulli('get_server_identity', () => tautulliData({ machine_identifier: 'abc' })),
    tautulli('get_metadata', () => tautulliData({ guids: [] })),
    (url, init) => {
      if (url.host !== 'api.resend.com') return undefined
      sent.push(JSON.parse(String(init.body)))
      return json({ id: 'b1' })
    })
  console.log = (line: string) => { lines.push(line) }
  return { sent, lines }
}

const log = console.log
test.afterEach(() => { console.log = log })

const issues = () => mkdtemp(join(tmpdir(), 'issues-'))

test('without a send option it only publishes a preview and prints its address', async () => {
  const dir = await issues()
  const { sent, lines } = stub()

  await runCollection(['naughty list'], NOW, dir)

  const [page] = await readdir(dir)
  assert.match(page, /^2026-12-01-.{8}\.html$/)
  assert.deepEqual(sent, [])
  assert.ok(lines.includes(`Preview, nothing sent: https://myflix.stream/newsletter/${page}`), lines.join('\n'))
  assert.ok(lines.includes('Die Hard: no artwork'))
  const web = await readFile(join(dir, page), 'utf8')
  assert.match(web, /Be naughty this Christmas!/)
  assert.match(web, /background:#000000/)
  assert.doesNotMatch(web, /unsubscribe/i)
})

for (const [flag, segment] of [['--test', 'trial'], ['--send', 'live']]) {
  test(`${flag} sends one broadcast to the ${segment} segment, linking to the saved page`, async () => {
    const dir = await issues()
    const { sent } = stub()

    await runCollection(['Naughty List', flag], NOW, dir)

    const [page] = await readdir(dir)
    assert.equal(sent.length, 1)
    assert.equal(sent[0].segment_id, segment)
    assert.equal(sent[0].from, 'MYFLIX Newsletter <info@myflix.stream>')
    assert.equal(sent[0].subject, 'Naughty List on MYFLIX')
    assert.equal(sent[0].name, 'Naughty List 2026-12-01')
    assert.equal(sent[0].send, true)
    assert.ok(sent[0].html.includes(`href="https://myflix.stream/newsletter/${page}"`))
    assert.ok(sent[0].html.includes('{{{RESEND_UNSUBSCRIBE_URL}}}'))
  })
}

test('the email greets each contact by first name, and the browser copy greets nobody', async () => {
  const dir = await issues()
  const { sent } = stub('be naughty!')

  await runCollection(['Naughty List', '--test'], NOW, dir)

  assert.ok(sent[0].html.includes('>{{{contact.first_name|Friend}}}, be naughty!<'))
  const web = await readFile(join(dir, (await readdir(dir))[0]), 'utf8')
  assert.match(web, />Be naughty!</)
  assert.doesNotMatch(web, /first_name/)
})

test('the owner can give the subject, layout and theme', async () => {
  const { sent } = stub('')

  await runCollection(['Naughty List', '--subject', 'Get a little naughty with MYFLIX', '--layout', 'grid', '--theme', 'christmas', '--test'], NOW, await issues())

  assert.equal(sent[0].subject, 'Get a little naughty with MYFLIX')
  assert.match(sent[0].html, /background:#fffaf3/)
})

for (const [why, argv, error] of [
  ['both send options', ['Naughty List', '--test', '--send'], /either --test or --send/],
  ['an unknown layout', ['Naughty List', '--layout', 'wall'], /spotlight, showcase, grid/],
  ['an unknown theme', ['Naughty List', '--theme', 'neon'], /dark, regular, christmas/],
  ['a name like an object property', ['Naughty List', '--layout', 'constructor'], /spotlight, showcase, grid/],
  ['no collection name', [], /Usage/],
  ['an unquoted two-word name', ['Naughty', 'List'], /Usage/],
  ['a misspelled option', ['Naughty List', '--sned'], /--sned/],
] as const) {
  test(`${why} fails without writing or sending`, async () => {
    const dir = await issues()
    const { sent } = stub()

    await assert.rejects(runCollection([...argv], NOW, dir), error)

    assert.deepEqual(sent, [])
    assert.deepEqual(await readdir(dir), [])
  })
}

for (const [flag, variable] of [['--test', 'RESEND_TEST_SEGMENT_ID'], ['--send', 'RESEND_SEGMENT_ID']]) {
  test(`${flag} without ${variable} fails and sends to nobody`, async () => {
    const dir = await issues()
    const { sent } = stub()
    delete process.env[variable]

    await assert.rejects(runCollection(['Naughty List', flag], NOW, dir), new RegExp(`${variable} is not set`))

    assert.deepEqual(sent, [])
    assert.deepEqual(await readdir(dir), [])
  })
}

const tmdbDown = () => {
  const { sent, lines } = stub()
  const working = globalThis.fetch
  globalThis.fetch = async (input, init) => {
    const url = new URL(String(input))
    if (url.host === 'api.themoviedb.org') return json({}, 500)
    if (url.searchParams.get('cmd') === 'get_metadata') return tautulliData({ guids: ['tmdb://562'] })
    return working(input, init)
  }
  return { sent, lines }
}

test('--send stops when an artwork lookup fails, publishing and sending nothing', async () => {
  const dir = await issues()
  const { sent, lines } = tmdbDown()

  await assert.rejects(runCollection(['Naughty List', '--send'], NOW, dir), { message: 'Nothing was sent. Run it again once the lookups work.' })

  assert.deepEqual(lines, ['Die Hard: artwork lookup failed (TMDB answered 500)'])

  assert.deepEqual(sent, [])
  assert.deepEqual(await readdir(dir), [])
})

for (const argv of [['Naughty List'], ['Naughty List', '--test']]) {
  test(`${argv[1] ?? 'a preview'} goes ahead when a lookup fails, and says so`, async () => {
    const { lines } = tmdbDown()

    await runCollection(argv, NOW, await issues())

    assert.ok(lines.includes('Die Hard: artwork lookup failed (TMDB answered 500)'), lines.join('\n'))
  })
}

test('a page that cannot be saved stops the run before anything is sent', async () => {
  const { sent } = stub()

  await assert.rejects(runCollection(['Naughty List', '--send'], NOW, '/nonexistent/issues'), /ENOENT/)
  assert.deepEqual(sent, [])
})

const titles = (prefix: string, count: number, media_type: string) =>
  Array.from({ length: count }, (_, i) => ({ rating_key: `${prefix}${i + 1}`, media_type, title: `${prefix}${i + 1}`, year: '2000', summary: '' }))

// A "Holiday Shows" collection in both libraries; the fallback lines name each title the day used, in order.
const holiday = (movies: number, shows = 0) => {
  const sent: Broadcast[] = []
  const lines: string[] = []
  stubFetch(
    tautulli('get_collections_table', (p) => tautulliData({ data: p.get('section_id') === '1'
      ? [{ ratingKey: '10', title: 'Holiday Shows', summary: 'unwrap these!' }]
      : shows ? [{ ratingKey: '20', title: 'Holiday Shows', summary: '' }] : [] })),
    tautulli('get_children_metadata', (p) => tautulliData({ children_list: p.get('rating_key') === '10' ? titles('M', movies, 'movie') : titles('S', shows, 'show') })),
    tautulli('get_server_identity', () => tautulliData({ machine_identifier: 'abc' })),
    tautulli('get_metadata', () => tautulliData({ guids: [] })),
    (url, init) => {
      if (url.host !== 'api.resend.com') return undefined
      sent.push(JSON.parse(String(init.body)))
      return json({ id: 'b1' })
    })
  console.log = (line: string) => { lines.push(line) }
  const used = () => lines.filter((line) => line.endsWith(': no artwork')).map((line) => line.split(':')[0])
  return { sent, lines, used }
}

for (const [day, expected] of [['1', ['M1']], ['3', ['M4', 'M5', 'M6']]] as const) {
  test(`day ${day} uses only its titles of the collection`, async () => {
    const { used } = holiday(78)

    await runCollection(['Holiday Shows', '--day', day], NOW, await issues())

    assert.deepEqual(used(), expected)
  })
}

for (const day of ['0', '13', 'three']) {
  test(`day ${day} is refused without writing or sending`, async () => {
    const dir = await issues()
    const { sent } = holiday(78)

    await assert.rejects(runCollection(['Holiday Shows', '--day', day, '--send'], NOW, dir), /day must be 1 to 12/)

    assert.deepEqual(sent, [])
    assert.deepEqual(await readdir(dir), [])
  })
}

test('without a day every title is used, movies first', async () => {
  const { used } = holiday(2, 1)

  await runCollection(['Holiday Shows'], NOW, await issues())

  assert.deepEqual(used(), ['M1', 'M2', 'S1'])
})

test('shows are spread evenly among the movies, one in every three', async () => {
  const { used } = holiday(52, 26)

  await runCollection(['Holiday Shows', '--day', '12'], NOW, await issues())

  assert.deepEqual(used(), ['M45', 'M46', 'S23', 'M47', 'M48', 'S24', 'M49', 'M50', 'S25', 'M51', 'M52', 'S26'])
})

test('each library keeps its own order', async () => {
  const { used } = holiday(3, 3)

  await runCollection(['Holiday Shows', '--day', '3'], NOW, await issues())

  assert.deepEqual(used(), ['S2', 'M3', 'S3'])
})

test('with movies only, the day follows the movie collection', async () => {
  const { used } = holiday(10)

  await runCollection(['Holiday Shows', '--day', '2'], NOW, await issues())

  assert.deepEqual(used(), ['M2', 'M3'])
})

test('a day is not sent while the collection is short of 78 titles', async () => {
  const dir = await issues()
  const { sent } = holiday(70)

  await assert.rejects(runCollection(['Holiday Shows', '--day', '1', '--send'], NOW, dir), /has 70 of 78 titles/)

  assert.deepEqual(sent, [])
  assert.deepEqual(await readdir(dir), [])
})

test('a short collection can still be tested, and says what is missing', async () => {
  const { sent, lines } = holiday(40)

  await runCollection(['Holiday Shows', '--day', '3', '--test'], NOW, await issues())

  assert.equal(sent.length, 1)
  assert.ok(lines.includes('Holiday Shows has 40 of 78 titles; 38 missing'), lines.join('\n'))
})

test('a day the short collection does not reach fails without writing', async () => {
  const dir = await issues()
  holiday(40)

  await assert.rejects(runCollection(['Holiday Shows', '--day', '12'], NOW, dir), /Day 12 has no titles/)

  assert.deepEqual(await readdir(dir), [])
})

test('titles after the 78th appear on no day', async () => {
  const { used } = holiday(80)

  await runCollection(['Holiday Shows', '--day', '12'], NOW, await issues())

  assert.deepEqual(used(), Array.from({ length: 12 }, (_, i) => `M${67 + i}`))
})

for (const [day, ordinal] of [['1', '1st'], ['2', '2nd'], ['3', '3rd'], ['11', '11th'], ['12', '12th']]) {
  test(`day ${day}'s subject sings the ${ordinal} day, and its broadcast is named for the day`, async () => {
    const { sent } = holiday(78)

    await runCollection(['Holiday Shows', '--day', day, '--test'], NOW, await issues())

    assert.equal(sent[0].subject, `On the ${ordinal} day of Christmas, MYFLIX gave to me...`)
    assert.equal(sent[0].name, `Holiday Shows day ${day} 2026-12-01`)
  })
}

test('a subject the owner gives wins over the day\'s', async () => {
  const { sent } = holiday(78)

  await runCollection(['Holiday Shows', '--day', '2', '--subject', 'Two for you', '--test'], NOW, await issues())

  assert.equal(sent[0].subject, 'Two for you')
})
