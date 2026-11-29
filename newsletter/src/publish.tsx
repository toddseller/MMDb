import { render } from '@react-email/components'
import type { ReactElement } from 'react'
import { Resend } from 'resend'
import { writePage } from './page.ts'

export type Links = { viewUrl?: string, unsubscribeUrl?: string, recipient?: string, firstName?: string }
type Broadcast = { segmentId: string, subject: string, name: string }

export const publish = async (dir: string, date: Date, email: (links: Links) => ReactElement, broadcast?: Broadcast) => {
  // Saved first, so an email never links to a page that failed to save.
  const page = await writePage(dir, date, await render(email({})))
  const url = `https://myflix.stream/newsletter/${page}`
  if (!broadcast) return { page, url }

  const html = await render(email({ viewUrl: url, unsubscribeUrl: '{{{RESEND_UNSUBSCRIBE_URL}}}', recipient: '{{{contact.email}}}', firstName: '{{{contact.first_name|Friend}}}' }))
  const { error } = await new Resend(process.env.RESEND_API_KEY).broadcasts.create(
    { ...broadcast, from: 'MYFLIX Newsletter <info@myflix.stream>', html, send: true })
  if (error) throw new Error(`Resend refused the broadcast: ${error.message}`)
  return { page, url }
}
