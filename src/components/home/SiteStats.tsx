import { BookOpen, Code, Gamepad2, ScrollText } from 'lucide-react'

type SiteStatsProps = {
  totalWikis: number
  totalCodes: number
  totalGuides: number
  totalArticles: number
}

const statIcons = [Gamepad2, Code, BookOpen, ScrollText]

export function SiteStats({
  totalWikis,
  totalCodes,
  totalGuides,
  totalArticles,
}: SiteStatsProps) {
  const stats = [
    { label: 'Game Wikis', value: totalWikis },
    { label: 'Codes', value: totalCodes },
    { label: 'Guides', value: totalGuides },
    { label: 'Articles', value: totalArticles },
  ]

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {stats.map((stat, i) => {
        const Icon = statIcons[i]
        return (
          <div
            key={stat.label}
            className="rounded-[28px] border border-white/10 bg-white/5 p-5"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-300/20 bg-cyan-300/10 text-cyan-200">
                <Icon className="h-4 w-4" />
              </div>
              <p className="text-sm text-slate-400">{stat.label}</p>
            </div>
            <p className="mt-3 text-3xl font-semibold text-white">
              {stat.value}
            </p>
          </div>
        )
      })}
    </div>
  )
}
