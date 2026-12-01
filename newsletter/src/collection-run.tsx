import { parseArgs } from 'node:util'
import { collectionCards } from './cards.ts'
import Grid from './emails/grid.tsx'
import Showcase from './emails/showcase.tsx'
import Spotlight from './emails/spotlight.tsx'
import { THEMES } from './emails/_themes.ts'
import { isoDate } from './page.ts'
import { publish } from './publish.tsx'
import { collection, type Item } from './tautulli.ts'

const LAYOUTS = { spotlight: Spotlight, showcase: Showcase, grid: Grid }
const USAGE = 'Usage: bin/collection-email "Collection Name" [--layout name] [--theme name] [--subject "..."] [--day 1-12] [--test|--send]'

const pick = <T extends object>(options: T, name: string, kind: string) => {
  if (!Object.hasOwn(options, name)) throw new Error(`Unknown ${kind} "${name}". Choose one of: ${Object.keys(options).join(', ')}`)
  return name as keyof T
}

// A show goes wherever the shows have fallen behind their share, so they spread evenly and no day's count drifts.
const weave = (items: Item[]) => {
  const movies = items.filter((item) => item.media_type === 'movie')
  const shows = items.filter((item) => item.media_type !== 'movie')
  let showsTaken = 0
  return items.map((_, i) => {
    if (showsTaken < Math.floor((i + 1) * shows.length / items.length)) return shows[showsTaken++]
    return movies[i - showsTaken]
  })
}

// Checked before anything is built, and never filled from another variable, so a test can't reach subscribers.
const segment = (variable: string) => {
  const id = process.env[variable]
  if (!id) throw new Error(`${variable} is not set`)
  return id
}

export const runCollection = async (argv: string[], now: Date, issuesDir: string) => {
  const { values, positionals } = parseArgs({ args: argv, allowPositionals: true, options: {
    layout: { type: 'string', default: 'spotlight' },
    theme: { type: 'string', default: 'dark' },
    subject: { type: 'string' },
    test: { type: 'boolean' },
    send: { type: 'boolean' },
    day: { type: 'string' },
  } })
  if (positionals.length !== 1) throw new Error(USAGE)
  if (values.test && values.send) throw new Error('Choose either --test or --send, not both')
  const day = values.day === undefined ? undefined : Number(values.day)
  if (day !== undefined && !(Number.isInteger(day) && day >= 1 && day <= 12)) throw new Error('The day must be 1 to 12')
  const layout = pick(LAYOUTS, values.layout, 'layout')
  const theme = THEMES[pick(THEMES, values.theme, 'theme')]
  const segmentId = values.test ? segment('RESEND_TEST_SEGMENT_ID') : values.send ? segment('RESEND_SEGMENT_ID') : undefined

  const { title, summary, items: all } = await collection(positionals[0])
  if (day && all.length < 78) {
    const count = `${title} has ${all.length} of 78 titles`
    if (values.send) throw new Error(`${count}. Nothing was sent.`)
    console.log(`${count}; ${78 - all.length} missing`)
  }
  // The song's pattern: day N unwraps the next N titles, so the 78th is the last ever used.
  const items = day ? weave(all).slice(day * (day - 1) / 2, day * (day + 1) / 2) : all
  if (items.length === 0) throw new Error(`Day ${day} has no titles`)
  const { cards, fallbacks, failures } = await collectionCards(items, layout)
  ;[...fallbacks, ...failures].forEach((line) => console.log(line))
  // A send can't be recalled, and the preview may have looked fine before the lookup failed.
  if (values.send && failures.length) throw new Error('Nothing was sent. Run it again once the lookups work.')

  const Template = LAYOUTS[layout]
  const date = now.toLocaleDateString('en-US', { dateStyle: 'long' })
  const { url } = await publish(issuesDir, now,
    (links) => <Template date={date} title={title} hook={summary} cards={cards} theme={theme} {...links} />,
    segmentId ? {
      segmentId,
      name: `${title} ${day ? `day ${day} ` : ''}${isoDate(now)}`,
      subject: values.subject ?? (day ? `On the ${day}${['st', 'nd', 'rd'][day - 1] ?? 'th'} day of Christmas, MYFLIX gave to me...` : `${title} on MYFLIX`),
    } : undefined)
  console.log(segmentId ? `Sent to ${values.test ? 'the test segment' : 'subscribers'}: ${url}` : `Preview, nothing sent: ${url}`)
}
