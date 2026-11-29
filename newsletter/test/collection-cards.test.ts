import { test } from 'node:test'
import assert from 'node:assert/strict'
import { stubFetch, tautulli, tautulliData, json } from './fetch.ts'
import { collectionCards } from '../src/cards.ts'
import type { Item } from '../src/tautulli.ts'

process.env.TAUTULLI_KEY = 'test-key'
process.env.TMDB_TOKEN = 'test-token'

const hard: Item = { rating_key: '1', media_type: 'movie', title: 'Die Hard', year: '1988', summary: 'A cop.' }
const special: Item = { rating_key: '2', media_type: 'show', title: 'Special', year: '', summary: '' }

const plex = (guids: Record<string, string[]> = { '1': ['tmdb://562'], '2': ['tmdb://99'] }) => [
  tautulli('get_server_identity', () => tautulliData({ machine_identifier: 'abc' })),
  tautulli('get_metadata', (p) => tautulliData({ guids: guids[p.get('rating_key')!] ?? [] })),
]

const tmdb = (titled: string[], art: object = { poster_path: '/p.jpg', backdrop_path: '/plain.jpg' }) => (url: URL) => {
  if (url.host !== 'api.themoviedb.org') return undefined
  if (!url.pathname.endsWith('/images')) return json(art)
  assert.equal(url.searchParams.get('include_image_language'), 'en')
  return json({ backdrops: titled.map((file_path) => ({ file_path })) })
}

const LINK = (key: string) => `https://app.plex.tv/desktop/#!/server/abc/details?key=%2Flibrary%2Fmetadata%2F${key}`

test('spotlight takes the first English backdrop, the one with lettering', async () => {
  stubFetch(...plex(), tmdb(['/titled.jpg', '/other.jpg']))

  const { cards, fallbacks } = await collectionCards([hard], 'spotlight')

  assert.deepEqual(cards, [{
    title: 'Die Hard', year: '1988', blurb: 'A cop.', link: LINK('1'),
    poster: 'https://image.tmdb.org/t/p/w342/p.jpg',
    backdrop: 'https://image.tmdb.org/t/p/w780/plain.jpg',
    titledArt: 'https://image.tmdb.org/t/p/w780/titled.jpg',
  }])
  assert.deepEqual(fallbacks, [])
})

test('spotlight names a title that has no titled artwork', async () => {
  stubFetch(...plex(), tmdb([]))

  const { cards, fallbacks } = await collectionCards([hard], 'spotlight')

  assert.equal(cards[0].titledArt, undefined)
  assert.equal(cards[0].backdrop, 'https://image.tmdb.org/t/p/w780/plain.jpg')
  assert.deepEqual(fallbacks, ['Die Hard: no titled artwork, using the plain one'])
})

test('the other layouts never ask for titled artwork, and a show is looked up as TV', async () => {
  const calls = stubFetch(...plex(), tmdb([]))

  const { fallbacks } = await collectionCards([special], 'showcase')

  assert.deepEqual(calls.filter((c) => c.host === 'api.themoviedb.org').map((c) => c.pathname), ['/3/tv/99'])
  assert.deepEqual(fallbacks, [])
})

const failing = (status: number) => (url: URL) => url.host === 'api.themoviedb.org' ? json({}, status) : undefined

for (const layout of ['spotlight', 'showcase', 'grid'] as const) {
  test(`${layout}: a title with no TMDB ID or a failing lookup stays, and is named`, async () => {
    stubFetch(...plex({ '2': ['tmdb://99'] }), failing(500))

    const { cards, fallbacks, failures } = await collectionCards([hard, special], layout)

    assert.deepEqual(cards.map((c) => [c.title, c.link, c.backdrop, c.poster]),
      [['Die Hard', LINK('1'), undefined, undefined], ['Special', LINK('2'), undefined, undefined]])
    assert.deepEqual(fallbacks, ['Die Hard: no artwork'])
    assert.deepEqual(failures, ['Special: artwork lookup failed (TMDB answered 500)'])
  })
}

test('a failed titled lookup is a failure, not missing artwork', async () => {
  stubFetch(...plex(), (url) => url.host !== 'api.themoviedb.org' ? undefined :
    url.pathname.endsWith('/images') ? json({}, 500) : json({ backdrop_path: '/plain.jpg' }))

  const { cards, failures, fallbacks } = await collectionCards([hard], 'spotlight')

  assert.equal(cards[0].backdrop, 'https://image.tmdb.org/t/p/w780/plain.jpg')
  assert.deepEqual(failures, ['Die Hard: artwork lookup failed (TMDB answered 500)'])
  assert.deepEqual(fallbacks, [])
})

test("a TMDB ID that TMDB doesn't know is missing artwork, so it can't block a send for good", async () => {
  stubFetch(...plex(), failing(404))

  const { failures, fallbacks } = await collectionCards([hard], 'spotlight')

  assert.deepEqual(failures, [])
  assert.deepEqual(fallbacks, ['Die Hard: no artwork'])
})

test('an empty answer from Tautulli is a failure, since a title with no IDs still lists none', async () => {
  stubFetch(tautulli('get_server_identity', () => tautulliData({ machine_identifier: 'abc' })), tautulli('get_metadata', () => tautulliData({})))

  const { failures, fallbacks } = await collectionCards([hard], 'spotlight')

  assert.deepEqual(failures, ['Die Hard: artwork lookup failed (Tautulli gave no metadata)'])
  assert.deepEqual(fallbacks, [])
})

test('only TMDB saying 404 is forgiven, not Tautulli', async () => {
  stubFetch(tautulli('get_server_identity', () => tautulliData({ machine_identifier: 'abc' })), tautulli('get_metadata', () => json({}, 404)))

  assert.deepEqual((await collectionCards([hard], 'spotlight')).failures, ['Die Hard: artwork lookup failed (get_metadata answered 404)'])
})

test("a season or episode is never looked up, since its TMDB ID isn't a show's", async () => {
  const calls = stubFetch(...plex(), tmdb([]))

  const { cards, fallbacks } = await collectionCards([{ ...special, media_type: 'season' }, { ...hard, media_type: 'episode' }], 'showcase')

  assert.ok(!calls.some((c) => c.host === 'api.themoviedb.org'))
  assert.deepEqual(cards.map((c) => c.backdrop), [undefined, undefined])
  assert.deepEqual(fallbacks, ['Special: no artwork', 'Die Hard: no artwork'])
})

test("grid's first title is checked for the wide art it is shown with", async () => {
  stubFetch(...plex(), tmdb([], { poster_path: '/p.jpg' }))
  assert.deepEqual((await collectionCards([hard], 'grid')).fallbacks, ['Die Hard: no wide artwork, shown as a tile'])

  stubFetch(...plex(), tmdb([], { backdrop_path: '/plain.jpg' }))
  assert.deepEqual((await collectionCards([hard, special], 'grid')).fallbacks, ['Special: no artwork'])
})
