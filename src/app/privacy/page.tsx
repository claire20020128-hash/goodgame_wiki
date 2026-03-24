import type { Metadata } from 'next'

import { InfoPage } from '@/components/site/InfoPage'
import { createMetadata, infoPages } from '@/lib/site-content'

export const metadata: Metadata = createMetadata(
  'Privacy Policy',
  infoPages.privacy.description,
  '/privacy',
)

export default function PrivacyPage() {
  return <InfoPage page={infoPages.privacy} />
}
