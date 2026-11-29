import { Column, Img, Link, Row, Section, Text } from '@react-email/components'
import { CollectionFrame, PlayButton, type CollectionProps } from './_collection.tsx'
import { SAMPLE } from './_samples.ts'

const BLURB_LENGTH = 120
const PHONE_STYLES = '@media (max-width: 480px) { .stack { display: block !important; width: 100% !important; padding: 0 0 12px !important; } }'

const shorten = (text: string) =>
  text.length <= BLURB_LENGTH ? text : `${text.slice(0, BLURB_LENGTH).replace(/\s+\S*$/, '')}…`

export default function Showcase(props: CollectionProps) {
  const { cards, theme } = props
  return (
    <CollectionFrame {...props} styles={PHONE_STYLES}>
      {cards.map((card, n) => (
        <Section key={card.link} style={{ padding: '0 14px 28px' }}>
          {/* rtl swaps the sides while the art stays first in the source, so it stays on top when a phone stacks them. */}
          <Row dir={n % 2 ? 'rtl' : 'ltr'}>
            {card.backdrop && (
              <Column className="stack" width="50%" valign="middle" style={{ padding: '0 6px' }}>
                <Link href={card.link}>
                  <Img src={card.backdrop} alt={card.title} width={274} height={154} style={{ display: 'block', width: '100%', height: 'auto', borderRadius: 6 }} />
                </Link>
              </Column>
            )}
            <Column className="stack" dir="ltr" valign="middle" style={{ padding: '0 6px', textAlign: 'left' }}>
              <Text style={{ margin: 0, fontSize: 18, fontWeight: 'bold', lineHeight: '22px', color: theme.text }}>{card.title}</Text>
              {card.year && <Text style={{ margin: '2px 0 0', fontSize: 13, color: theme.muted }}>{card.year}</Text>}
              {card.blurb && <Text style={{ margin: '6px 0 12px', fontSize: 13, lineHeight: '19px', color: theme.muted }}>{shorten(card.blurb)}</Text>}
              <PlayButton href={card.link} theme={theme} />
            </Column>
          </Row>
        </Section>
      ))}
    </CollectionFrame>
  )
}

Showcase.PreviewProps = SAMPLE
