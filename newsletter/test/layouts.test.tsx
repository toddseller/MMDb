import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { render } from '@react-email/components'
import Spotlight from '../src/emails/spotlight.tsx'
import Showcase from '../src/emails/showcase.tsx'
import Grid from '../src/emails/grid.tsx'
import { THEMES } from '../src/emails/_themes.ts'
import { previewText, type CollectionProps } from '../src/emails/_collection.tsx'

const card = (n: number) => ({
  title: `Movie ${n}`, year: '1988', blurb: `Blurb ${n}.`, link: `https://app.plex.tv/${n}`,
  poster: `https://image.tmdb.org/t/p/w342/poster${n}.jpg`, backdrop: `https://image.tmdb.org/t/p/w780/plain${n}.jpg`,
})

const issue: CollectionProps = {
  date: 'December 1, 2026', title: 'Naughty List', hook: 'Be naughty this Christmas!', theme: THEMES.dark,
  cards: [{ ...card(1), titledArt: 'https://image.tmdb.org/t/p/w780/titled1.jpg' }, card(2), card(3)],
}
const bare = { title: 'Bare Movie', link: 'https://app.plex.tv/bare' }

const count = (html: string, part: string) => html.split(part).length - 1

for (const [name, Template] of [['spotlight', Spotlight], ['showcase', Showcase], ['grid', Grid]] as const) {
  test(`${name}: the title, hook, every card's Plex link and the shared footer`, async () => {
    const html = await render(<Template {...issue} />)

    if (name !== 'spotlight') assert.match(html, />Naughty List</)
    assert.match(html, /Be naughty this Christmas!/)
    for (const n of [1, 2, 3]) assert.ok(html.includes(`href="https://app.plex.tv/${n}"`))
    assert.match(html, /Questions\? With Myflix, No Support Is The Best Support!/)
    assert.doesNotMatch(html, /View in browser|RESEND_UNSUBSCRIBE_URL|unsubscribe|mailed to/i)
  })

  test(`${name}: the email copy links to its browser copy and to unsubscribe`, async () => {
    const html = await render(<Template {...issue} viewUrl="https://myflix.stream/newsletter/x.html"
      unsubscribeUrl="{{{RESEND_UNSUBSCRIBE_URL}}}" recipient="{{{contact.email}}}" />)

    assert.match(html, /View in browser/)
    assert.match(html, /click here to unsubscribe/)
  })

  test(`${name}: takes the chosen colours`, async () => {
    assert.match(await render(<Template {...issue} theme={THEMES.christmas} />), /background:#fffaf3/)
  })

  test(`${name}: a title with no artwork keeps its name and link`, async () => {
    const html = await render(<Template {...issue} cards={[...issue.cards, bare]} />)

    assert.match(html, />Bare Movie</)
    assert.ok(html.includes('href="https://app.plex.tv/bare"'))
  })

  test(`${name}: greets the reader by name ahead of the summary`, async () => {
    const html = await render(<Template {...issue} hook="be naughty!" firstName="Todd" />)

    assert.match(html, />Todd, be naughty!</)
  })

  test(`${name}: without a name the summary starts with a capital`, async () => {
    assert.match(await render(<Template {...issue} hook="be naughty!" />), />Be naughty!</)
  })

  test(`${name}: an empty summary gets no greeting`, async () => {
    assert.doesNotMatch(await render(<Template {...issue} hook="" firstName="Todd" />), /Todd/)
  })

  test(`${name}: without a summary the title stands alone`, async () => {
    assert.equal(count(await render(<Template {...issue} hook="" />), '<p style="margin:10px 0 0'), 0)
  })
}

test('spotlight stacks wide art over a Play button, writing the title only under plain art', async () => {
  const html = await render(<Spotlight {...issue} />)

  assert.match(html, /<img[^>]*src="https:\/\/image\.tmdb\.org\/t\/p\/w780\/titled1\.jpg"/)
  assert.doesNotMatch(html, /plain1\.jpg|>Movie 1</)
  assert.match(html, /<img[^>]*src="https:\/\/image\.tmdb\.org\/t\/p\/w780\/plain2\.jpg"/)
  assert.match(html, />Movie 2</)
  assert.equal(count(html, '>▶\u00a0PLAY<'), 3)
})

test('the inbox preview is the greeted summary, else the title and the first three names', () => {
  assert.equal(previewText({ ...issue, firstName: 'Todd', hook: 'be naughty!' }), 'Todd, be naughty!')
  assert.equal(previewText({ ...issue, hook: '' }), 'Naughty List: Movie 1, Movie 2, Movie 3')
})

test('spotlight opens like the sample: the hook beside a red rule and the MY letters, with no headline or date', async () => {
  const html = await render(<Spotlight {...issue} />)

  assert.match(html, /<p[^>]*style="[^"]*border-left:3px solid #e50914[^"]*"[^>]*>Be naughty this Christmas!<\/p>/)
  assert.match(html, /<td[^>]*align="right" valign="bottom"[^>]*><img[^>]*src="https:\/\/mmdb\.online\/imgs\/newsletter_my\.png"[^>]*width="300"/)
  // The web app serves it, so the file has to ship in this repo at twice the size it is shown.
  const png = readFileSync(new URL('../../public/imgs/newsletter_my.png', import.meta.url))
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [600, 208])
  assert.doesNotMatch(html, />Naughty List<|December 1, 2026|Picked for you/)
})

test('spotlight puts the title in the header when there is no summary', async () => {
  assert.match(await render(<Spotlight {...issue} hook="" />), /<p[^>]*border-left:3px[^>]*>Naughty List<\/p>/)
})

test('spotlight runs art edge to edge over a red bar, then a wide Play button and a divider', async () => {
  const html = await render(<Spotlight {...issue} />)

  assert.match(html, /<img[^>]*src="[^"]*titled1\.jpg"[^>]*width="600"/)
  assert.equal(count(html, 'style="height:16px'), 3)
  assert.equal(count(html, 'border-bottom:1px solid #333333'), 3)
  assert.match(html, /<a[^>]*style="[^"]*width:300px/)
})

test("spotlight's footer is the sample's: plain, with no wordmark", async () => {
  const html = await render(<Spotlight {...issue} unsubscribeUrl="{{{RESEND_UNSUBSCRIBE_URL}}}" recipient="{{{contact.email}}}" />)

  assert.doesNotMatch(html, /logo_red/)
  assert.match(html, /This informational email has been sent to you as part of your Myflix membership\./)
  assert.match(html, /This message was mailed to \[\{\{\{contact\.email\}\}\}\] by Myflix\./)
})

test('showcase alternates sides with the art first in the source', async () => {
  const html = await render(<Showcase {...issue} />)

  assert.equal(count(html, 'dir="rtl"'), 1)
  assert.ok(html.indexOf('plain1.jpg') < html.indexOf('>Movie 1<'))
  assert.ok(html.indexOf('plain2.jpg') < html.indexOf('>Movie 2<'))
  assert.match(html, /@media \(max-width: 480px\) \{ \.stack/)
  assert.equal(count(html, '>▶\u00a0 Play<'), 3)
})

test('showcase cuts a long blurb at a word', async () => {
  const html = await render(<Showcase {...issue} cards={[{ ...card(1), blurb: `${'word '.repeat(60)}end` }]} />)

  const [, blurb] = html.match(/>((?:word )+word…)</)!
  assert.ok(blurb.length <= 121, `${blurb.length} characters`)
})

test('grid shows the first title large and the rest as poster tiles', async () => {
  const html = await render(<Grid {...issue} />)

  assert.match(html, /plain1\.jpg/)
  assert.match(html, /Play in Plex/)
  assert.doesNotMatch(html, /poster1\.jpg|plain2\.jpg/)
  assert.match(html, /poster2\.jpg/)
  assert.match(html, /poster3\.jpg/)
})

test('grid makes the first title a tile when it has no wide art', async () => {
  const html = await render(<Grid {...issue} cards={[{ ...card(1), backdrop: undefined }, card(2)]} />)

  assert.doesNotMatch(html, /Play in Plex/)
  assert.match(html, /poster1\.jpg/)
  assert.match(html, /poster2\.jpg/)
})
