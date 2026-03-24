import type { Metadata } from 'next'

import { InfoPage } from '@/components/site/InfoPage'
import { createMetadata, infoPages } from '@/lib/site-content'

export const metadata: Metadata = createMetadata(
  'Terms of Service',
  infoPages.terms.description,
  '/terms',
)

export default function TermsPage() {
  return <InfoPage page={infoPages.terms} />
}
