import type { Metadata } from 'next'

import { InfoPage } from '@/components/site/InfoPage'
import { createMetadata, infoPages } from '@/lib/site-content'

export const metadata: Metadata = createMetadata(
  'About GameWiki',
  infoPages.about.description,
  '/about',
)

export default function AboutPage() {
  return <InfoPage page={infoPages.about} />
}
