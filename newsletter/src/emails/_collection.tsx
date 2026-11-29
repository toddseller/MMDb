// Shared by the collection layouts.
import { Button, Section, Text } from '@react-email/components'
import type { ReactNode } from 'react'
import type { CollectionCard } from '../cards.ts'
import { Frame, Masthead, type Theme } from './_parts.tsx'

export type CollectionProps = {
  date: string
  title: string
  hook: string
  cards: CollectionCard[]
  theme: Theme
  viewUrl?: string
  unsubscribeUrl?: string
  recipient?: string
  firstName?: string
}

// The summary is written to follow a name, as in "Todd, be naughty...", so the copy without one capitalizes it.
export const greet = (hook: string, firstName?: string) =>
  hook && (firstName ? `${firstName}, ${hook}` : hook[0].toUpperCase() + hook.slice(1))

export const PlayButton = ({ href, theme }: { href: string, theme: Theme }) => (
  <Button href={href} style={{ display: 'inline-block', padding: '11px 48px', borderRadius: 4, background: theme.accent,
    color: '#ffffff', fontSize: 15, fontWeight: 'bold', textTransform: 'uppercase' }}>▶&nbsp; Play</Button>
)

export const previewText = ({ title, hook, cards, firstName }: Pick<CollectionProps, 'title' | 'hook' | 'cards' | 'firstName'>) =>
  greet(hook, firstName) || `${title}: ${cards.slice(0, 3).map((c) => c.title).join(', ')}`

export const CollectionFrame = ({ date, title, hook, cards, theme, styles, children, firstName, ...email }: CollectionProps & { styles?: string, children: ReactNode }) => (
  <Frame theme={theme} styles={styles} preview={previewText({ title, hook, cards, firstName })} {...email}>
    <Masthead date={date} kicker="Picked for you" theme={theme} />
    <Section style={{ padding: '8px 20px 24px' }}>
      <Text style={{ margin: 0, fontSize: 34, fontWeight: 'bold', lineHeight: '40px', letterSpacing: -0.5, color: theme.text }}>{title}</Text>
      {hook && <Text style={{ margin: '10px 0 0', fontSize: 18, lineHeight: '26px', color: theme.text }}>{greet(hook, firstName)}</Text>}
    </Section>
    {children}
  </Frame>
)
