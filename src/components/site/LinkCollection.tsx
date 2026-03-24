import { ArrowRight, ExternalLink } from 'lucide-react'

import type { LinkItem } from '@/lib/site-content'
import { cn } from '@/lib/utils'

import { SmartLink } from './SmartLink'

type LinkCollectionProps = {
  items: LinkItem[]
  view: 'cards' | 'rows'
}

export function LinkCollection({ items, view }: LinkCollectionProps) {
  if (view === 'rows') {
    return (
      <div className="grid gap-4">
        {items.map((item) => (
          <SmartLink
            key={`${item.title}-${item.href}`}
            href={item.href}
            external={item.external}
            className="group grid gap-4 rounded-3xl border border-white/10 bg-white/5 p-5 transition duration-200 hover:border-cyan-300/40 hover:bg-white/[0.08] sm:grid-cols-[1fr_auto]"
          >
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                <span className="rounded-full border border-white/10 px-2.5 py-1 uppercase tracking-[0.24em] text-[10px]">
                  {item.meta}
                </span>
                {item.badge ? (
                  <span className="rounded-full bg-cyan-300/10 px-2.5 py-1 text-[11px] font-medium text-cyan-200">
                    {item.badge}
                  </span>
                ) : null}
              </div>
              <h3 className="text-lg font-semibold text-white">{item.title}</h3>
              <p className="text-sm leading-7 text-slate-300">{item.description}</p>
            </div>
            <div className="flex items-center justify-between gap-3 text-sm font-medium text-cyan-200 sm:min-w-32 sm:justify-end">
              <span>{item.cta || '查看详情'}</span>
              {item.external ? (
                <ExternalLink className="h-4 w-4 transition group-hover:translate-x-0.5" />
              ) : (
                <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
              )}
            </div>
          </SmartLink>
        ))}
      </div>
    )
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {items.map((item) => (
        <SmartLink
          key={`${item.title}-${item.href}`}
          href={item.href}
          external={item.external}
          className={cn(
            'group rounded-[28px] border border-white/10 bg-[linear-gradient(180deg,rgba(15,23,42,0.9),rgba(15,23,42,0.6))] p-6 transition duration-200 hover:-translate-y-1 hover:border-cyan-300/50 hover:shadow-[0_16px_48px_rgba(34,211,238,0.12)]',
          )}
        >
          <div className="flex items-center justify-between gap-3">
            <span className="rounded-full border border-white/10 px-3 py-1 text-[10px] uppercase tracking-[0.24em] text-slate-300">
              {item.meta}
            </span>
            {item.badge ? (
              <span className="rounded-full bg-amber-300/12 px-3 py-1 text-[11px] font-medium text-amber-100">
                {item.badge}
              </span>
            ) : null}
          </div>
          <div className="mt-6 space-y-3">
            <h3 className="text-xl font-semibold text-white">{item.title}</h3>
            <p className="text-sm leading-7 text-slate-300">{item.description}</p>
          </div>
          <div className="mt-8 flex items-center justify-between text-sm font-medium text-cyan-200">
            <span>{item.cta || '打开内容'}</span>
            {item.external ? (
              <ExternalLink className="h-4 w-4 transition group-hover:translate-x-0.5" />
            ) : (
              <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
            )}
          </div>
        </SmartLink>
      ))}
    </div>
  )
}
