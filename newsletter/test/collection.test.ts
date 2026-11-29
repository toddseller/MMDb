import { test } from 'node:test'
import assert from 'node:assert/strict'
import { stubFetch, tautulli, tautulliData, json } from './fetch.ts'
import { collection } from '../src/tautulli.ts'

process.env.TAUTULLI_KEY = 'test-key'

const item = (rating_key: string, title: string, media_type = 'movie') => ({ rating_key, title, media_type, year: '1990', summary: `About ${title}` })

const library = (sections: Record<string, { ratingKey: string, title: string, summary: string }[]>, children: Record<string, unknown[]>) => [
  tautulli('get_collections_table', (p) => tautulliData({ data: sections[p.get('section_id')!] ?? [] })),
  tautulli('get_children_metadata', (p) => {
    assert.equal(p.get('media_type'), 'collection')
    return tautulliData({ children_list: children[p.get('rating_key')!] ?? [] })
  }),
]

const naughty = { ratingKey: '10', title: 'Naughty List', summary: 'Be naughty.' }

test('a collection is found ignoring case, with its words and its titles in Plex order', async () => {
  stubFetch(...library({ '1': [naughty] }, { '10': [item('2', 'L.A. Confidential'), item('1', 'Die Hard')] }))

  const found = await collection('naughty list')

  assert.equal(found.title, 'Naughty List')
  assert.equal(found.summary, 'Be naughty.')
  assert.deepEqual(found.items.map((i) => i.title), ['L.A. Confidential', 'Die Hard'])
  assert.equal(found.items[0].summary, 'About L.A. Confidential')
})

test('a name in both libraries lists the movies, then the TV shows', async () => {
  stubFetch(...library(
    { '1': [{ ratingKey: '10', title: 'Holiday Shows', summary: '' }], '2': [{ ratingKey: '20', title: 'Holiday Shows', summary: 'Specials.' }] },
    { '10': [item('1', 'Elf')], '20': [item('2', 'Christmas Special', 'show')] }))

  const found = await collection('Holiday Shows')

  assert.deepEqual(found.items.map((i) => i.title), ['Elf', 'Christmas Special'])
  assert.equal(found.summary, 'Specials.')
})

test('an unknown name fails, listing the names that exist', async () => {
  stubFetch(...library({ '1': [naughty], '2': [{ ratingKey: '20', title: 'Holiday Shows', summary: '' }] }, {}))

  await assert.rejects(collection('Nauhgty List'), /No collection called "Nauhgty List"\. Collections: Holiday Shows, Naughty List/)
})

test('an empty collection fails', async () => {
  stubFetch(...library({ '1': [naughty] }, { '10': [] }))

  await assert.rejects(collection('Naughty List'), /"Naughty List" has no titles/)
})

test('one empty half of a shared name fails, rather than sending the other half alone', async () => {
  const both = { '1': [{ ratingKey: '10', title: 'Holiday Shows', summary: '' }], '2': [{ ratingKey: '20', title: 'Holiday Shows', summary: '' }] }
  stubFetch(...library(both, { '10': [item('1', 'Elf')], '20': [] }))

  await assert.rejects(collection('Holiday Shows'), /"Holiday Shows" has no titles/)
})

test('a Tautulli failure fails the lookup', async () => {
  stubFetch(tautulli('get_collections_table', () => json({}, 500)))

  await assert.rejects(collection('Naughty List'), /get_collections_table answered 500/)
})
