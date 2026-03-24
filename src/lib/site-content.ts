import type { Metadata } from 'next'

export const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.gamewiki.wiki'

export const siteConfig = {
  name: 'GameWiki',
  shortName: 'GW',
  description:
    'Your Roblox Game Wiki Hub — codes, tier lists, guides, and articles for your favorite Roblox games.',
  email: 'support@gamewiki.wiki',
  url: siteUrl,
}

export type NavItem = {
  label: string
  href: string
}

export type LinkItem = {
  title: string
  description: string
  href: string
  meta: string
  badge?: string
  cta?: string
  external?: boolean
}

export type StatItem = {
  label: string
  value: string
  detail: string
}

export type ContentSection = {
  title: string
  paragraphs: string[]
  bullets?: string[]
}

export type InfoPageContent = {
  eyebrow: string
  title: string
  description: string
  lastUpdated?: string
  sections: ContentSection[]
}

export type CollectionPageContent = {
  title: string
  description: string
  eyebrow: string
  view: 'cards' | 'rows'
  items: LinkItem[]
}

export const primaryNavigation: NavItem[] = [
  { label: 'Home', href: '/' },
  { label: 'Codes', href: '/codes' },
  { label: 'Tier List', href: '/tier-list' },
  { label: 'Guides', href: '/guides' },
  { label: 'Articles', href: '/articles' },
  { label: 'Find Wiki', href: '/wikis' },
]

export const supportNavigation: NavItem[] = [
  { label: 'About', href: '/about' },
  { label: 'Contact', href: '/contact' },
  { label: 'Privacy Policy', href: '/privacy' },
  { label: 'Terms of Service', href: '/terms' },
]

export const directoryItems: LinkItem[] = [
  {
    title: 'Codes',
    description: 'Browse active redeem codes, rewards, and gift packs across all supported games.',
    href: '/codes',
    meta: 'Directory',
    cta: 'View Codes',
  },
  {
    title: 'Tier List',
    description: 'Character, weapon, and team rankings organized by SS/S/A/B/C tiers.',
    href: '/tier-list',
    meta: 'Directory',
    cta: 'View Tier Lists',
  },
  {
    title: 'Guides',
    description: 'Beginner tutorials, advanced strategies, farming routes, and event walkthroughs.',
    href: '/guides',
    meta: 'Directory',
    cta: 'Browse Guides',
  },
  {
    title: 'Articles',
    description: 'Patch notes, update summaries, community highlights, and in-depth analysis.',
    href: '/articles',
    meta: 'Directory',
    cta: 'Read Articles',
  },
]

export const infoPages: Record<string, InfoPageContent> = {
  about: {
    eyebrow: 'About',
    title: 'About GameWiki',
    description: 'Your go-to hub for Roblox game wikis, codes, tier lists, and guides.',
    sections: [
      {
        title: 'What We Do',
        paragraphs: [
          'GameWiki is a multi-game wiki aggregator focused on Roblox games. We provide a centralized place to find codes, tier lists, guides, and articles for your favorite Roblox titles.',
          'Each game gets its own dedicated wiki hub with organized content sections, making it easy to find exactly what you need.',
        ],
      },
      {
        title: 'Our Content',
        paragraphs: [
          'We organize game content into four main categories to help you find information quickly.',
        ],
        bullets: [
          'Codes — Active redeem codes and rewards',
          'Tier Lists — Character and item rankings',
          'Guides — Walkthroughs and strategy guides',
          'Articles — News, updates, and analysis',
        ],
      },
    ],
  },
  contact: {
    eyebrow: 'Contact',
    title: 'Contact Us',
    description: 'Have questions, feedback, or business inquiries? Reach out to us.',
    sections: [
      {
        title: 'Get In Touch',
        paragraphs: [
          `General inquiries: ${siteConfig.email}`,
          'Please include relevant page links and a clear description of your question or concern.',
        ],
      },
      {
        title: 'Common Inquiries',
        paragraphs: ['We handle the following types of requests.'],
        bullets: [
          'Content partnerships and collaborations',
          'Error reports and content corrections',
          'Copyright and DMCA notices',
          'Business and advertising inquiries',
        ],
      },
    ],
  },
  privacy: {
    eyebrow: 'Privacy',
    title: 'Privacy Policy',
    description: 'How we collect, use, and protect your information.',
    lastUpdated: '2026-03-23',
    sections: [
      {
        title: 'Information We Collect',
        paragraphs: [
          'When you contact us via email, we may receive your name, email address, and message content.',
          'We also collect basic access logs including visit timestamps, page paths, device type, and browser information to maintain site stability and analyze usage patterns.',
        ],
      },
      {
        title: 'How We Use Information',
        paragraphs: ['We use collected information for the following purposes.'],
        bullets: [
          'Responding to inquiries and support requests',
          'Maintaining website security and availability',
          'Analyzing site performance',
          'Complying with applicable legal obligations',
        ],
      },
      {
        title: 'Third-Party Services',
        paragraphs: [
          'This site may contain third-party links, analytics tools, or hosting services. Third-party privacy practices are governed by their respective policies.',
        ],
      },
    ],
  },
  terms: {
    eyebrow: 'Terms',
    title: 'Terms of Service',
    description: 'Rules and conditions for using GameWiki.',
    lastUpdated: '2026-03-23',
    sections: [
      {
        title: 'Usage Rules',
        paragraphs: [
          'You may access and use this site for lawful purposes. Do not use this site in ways that could harm its security, stability, or normal operation.',
        ],
        bullets: [
          'No unauthorized scraping, attacks, or disruption',
          'No impersonation of GameWiki or misleading third parties',
          'No distribution of illegal or infringing content',
        ],
      },
      {
        title: 'Content Disclaimer',
        paragraphs: [
          'This site may reference third-party game names, trademarks, or external pages for informational purposes only. All rights belong to their respective owners.',
          'If the site contains external links, ads, or partnership content, users should exercise their own judgment when visiting third-party pages.',
        ],
      },
      {
        title: 'Limitation of Liability',
        paragraphs: [
          'This site is provided "as is" without warranties of any kind regarding content accuracy, continuous availability, or third-party link reliability.',
        ],
      },
    ],
  },
}

export const staticPagePaths = [
  '/',
  '/codes',
  '/tier-list',
  '/guides',
  '/articles',
  '/wikis',
  '/about',
  '/contact',
  '/privacy',
  '/terms',
]

export function createMetadata(
  title: string,
  description: string,
  path: string,
): Metadata {
  const canonical = `${siteUrl}${path}`

  return {
    title,
    description,
    alternates: {
      canonical,
    },
    openGraph: {
      title: `${title} | ${siteConfig.name}`,
      description,
      url: canonical,
      siteName: siteConfig.name,
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} | ${siteConfig.name}`,
      description,
    },
  }
}
