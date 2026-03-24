import Link from 'next/link'

import {
  primaryNavigation,
  siteConfig,
  supportNavigation,
} from '@/lib/site-content'

export default function Footer() {
  return (
    <footer className="border-t border-white/10 bg-slate-950/80">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[1.4fr_1fr_1fr] lg:px-8">
        <div className="space-y-4">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-cyan-200/80">
              {siteConfig.name}
            </p>
            <h2 className="text-2xl font-semibold tracking-tight text-white">
              Your Roblox Game Wiki Hub
            </h2>
          </div>
          <p className="max-w-xl text-sm leading-7 text-slate-300">
            Codes, tier lists, guides, and articles for your favorite Roblox
            games — all in one place.
          </p>
        </div>

        <div className="space-y-4">
          <p className="text-sm font-semibold text-white">Navigation</p>
          <div className="grid gap-3 text-sm text-slate-300">
            {primaryNavigation.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="transition hover:text-cyan-200"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <p className="text-sm font-semibold text-white">Support & Legal</p>
          <div className="grid gap-3 text-sm text-slate-300">
            {supportNavigation.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="transition hover:text-cyan-200"
              >
                {item.label}
              </Link>
            ))}
            <a href={`mailto:${siteConfig.email}`} className="transition hover:text-cyan-200">
              {siteConfig.email}
            </a>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-sm text-slate-400 sm:px-6 sm:flex-row sm:items-center sm:justify-between lg:px-8">
          <p>&copy; 2026 {siteConfig.name}. All rights reserved.</p>
          <p>Your Roblox Game Wiki Hub</p>
        </div>
      </div>
    </footer>
  )
}
