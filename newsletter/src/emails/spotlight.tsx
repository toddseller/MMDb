// Follows the email the owner made for a friend's server, measured from it at a 600px column.
import { Button, Column, Img, Link, Row, Section, Text } from '@react-email/components'
import { greet, previewText, type CollectionProps } from './_collection.tsx'
import { Frame, type Theme } from './_parts.tsx'
import { SAMPLE } from './_samples.ts'

const RULE = '#333333'
const LETTERS = 'https://mmdb.online/imgs/newsletter_my.png'

const Footer = ({ theme, unsubscribeUrl, recipient }: { theme: Theme, unsubscribeUrl?: string, recipient?: string }) => {
  const line = { margin: '0 0 16px', fontSize: 13, lineHeight: '19px', color: theme.muted }
  return (
    <Section style={{ padding: '28px 48px 44px' }}>
      <Text style={line}>Questions? With Myflix, No Support Is The Best Support!</Text>
      {unsubscribeUrl && (
        <Text style={line}>
          This informational email has been sent to you as part of your Myflix membership. If you would like to stop receiving these
          emails, please <Link href={unsubscribeUrl} style={{ color: theme.muted, textDecoration: 'underline' }}>click here to unsubscribe.</Link>{' '}
          Please do not reply to this email, as we are unable to respond from this email address.
        </Text>
      )}
      {recipient && <Text style={line}>{`This message was mailed to [${recipient}] by Myflix.`}</Text>}
      <Text style={{ ...line, margin: 0 }}>Use of the Myflix service and website is subject to our Terms of Use and Privacy Statement.</Text>
    </Section>
  )
}

export default function Spotlight({ title, hook, cards, theme, viewUrl, unsubscribeUrl, recipient, firstName }: CollectionProps) {
  const opening = greet(hook, firstName)
  return (
    <Frame theme={theme} viewUrl={viewUrl} preview={previewText({ title, hook, cards, firstName })}
      edge="4px solid #222222" footer={<Footer theme={theme} unsubscribeUrl={unsubscribeUrl} recipient={recipient} />}>
      <Row>
        <Column valign="middle" style={{ padding: '16px 20px' }}>
          <Text style={{ margin: 0, paddingLeft: 12, borderLeft: `3px solid ${theme.accent}`, fontSize: 15,
            lineHeight: '20px', color: theme.text }}>{opening || title}</Text>
        </Column>
        {/* Bottom-aligned so the art still cuts the letters off when a phone makes the hook the taller side. */}
        <Column width="50%" align="right" valign="bottom">
          <Img src={LETTERS} alt="MYFLIX" width={300} height={104} style={{ display: 'block', width: '100%', height: 'auto' }} />
        </Column>
      </Row>
      {cards.map((card) => {
        const art = card.titledArt ?? card.backdrop
        return (
          <Section key={card.link} style={{ borderBottom: `1px solid ${RULE}`, textAlign: 'center', paddingBottom: 30, marginBottom: 30 }}>
            {art && (
              <Link href={card.link}>
                <Img src={art} alt={card.title} width={600} height={338} style={{ display: 'block', width: '100%', height: 'auto' }} />
              </Link>
            )}
            {/* The solid colour is for mail clients that drop gradients. */}
            <Section style={{ height: 16, lineHeight: '16px', fontSize: 0, backgroundColor: theme.accent,
              backgroundImage: 'linear-gradient(rgba(0,0,0,0.35), rgba(0,0,0,0))' }}>&nbsp;</Section>
            {!card.titledArt && <Text style={{ margin: '16px 20px 0', fontSize: 20, fontWeight: 'bold', color: theme.text }}>{card.title}</Text>}
            <Section style={{ paddingTop: 30 }}>
              <Button href={card.link} style={{ display: 'inline-block', width: 300, maxWidth: '80%', padding: '15px 0', borderRadius: 2,
                background: theme.accent, color: '#ffffff', fontSize: 16, textAlign: 'center' }}>▶&nbsp;PLAY</Button>
            </Section>
          </Section>
        )
      })}
    </Frame>
  )
}

Spotlight.PreviewProps = SAMPLE
