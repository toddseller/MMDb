import { parseArgs } from 'node:util'
import { collectionCards } from './cards.ts'
import Grid from './emails/grid.tsx'
import Showcase from './emails/showcase.tsx'
import Spotlight from './emails/spotlight.tsx'
import { THEMES } from './emails/_themes.ts'
import { isoDate } from './page.ts'
import { publish } from './publish.tsx'
import { collection } from './tautulli.ts'

const LAYOUTS = { spotlight: Spotlight, showcase: Showcase, grid: Grid }
const USAGE = 'Usage: bin/collection-email "Collection Name" [--layout name] [--theme name] [--subject "..."] [--test|--send]'

const pick = <T extends object>(options: T, name: string, kind: string) => {
  if (!Object.hasOwn(options, name)) throw new Error(`Unknown ${kind} "${name}". Choose one of: ${Object.keys(options).join(', ')}`)
  return name as keyof T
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
  } })
  if (positionals.length !== 1) throw new Error(USAGE)
  if (values.test && values.send) throw new Error('Choose either --test or --send, not both')
  const layout = pick(LAYOUTS, values.layout, 'layout')
  const theme = THEMES[pick(THEMES, values.theme, 'theme')]
  const segmentId = values.test ? segment('RESEND_TEST_SEGMENT_ID') : values.send ? segment('RESEND_SEGMENT_ID') : undefined

  const { title, summary, items } = await collection(positionals[0])
  const { cards, fallbacks, failures } = await collectionCards(items, layout)
  ;[...fallbacks, ...failures].forEach((line) => console.log(line))
  // A send can't be recalled, and the preview may have looked fine before the lookup failed.
  if (values.send && failures.length) throw new Error('Nothing was sent. Run it again once the lookups work.')

  const Template = LAYOUTS[layout]
  const date = now.toLocaleDateString('en-US', { dateStyle: 'long' })
  const { url } = await publish(issuesDir, now,
    (links) => <Template date={date} title={title} hook={summary} cards={cards} theme={theme} {...links} />,
    segmentId ? { segmentId, name: `${title} ${isoDate(now)}`, subject: values.subject ?? `${title} on MYFLIX` } : undefined)
  console.log(segmentId ? `Sent to ${values.test ? 'the test segment' : 'subscribers'}: ${url}` : `Preview, nothing sent: ${url}`)
}
