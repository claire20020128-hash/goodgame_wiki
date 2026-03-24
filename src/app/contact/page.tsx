import type { Metadata } from 'next'

import { InfoPage } from '@/components/site/InfoPage'
import { createMetadata, infoPages } from '@/lib/site-content'

export const metadata: Metadata = createMetadata(
  'Contact Us',
  infoPages.contact.description,
  '/contact',
)

export default function ContactPage() {
  return <InfoPage page={infoPages.contact} />
}
