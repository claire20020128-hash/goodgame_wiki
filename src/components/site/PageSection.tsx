import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

type PageSectionProps = {
  eyebrow?: string
  title: string
  description?: string
  children: ReactNode
  className?: string
}

export function PageSection({
  eyebrow,
  title,
  description,
  children,
  className,
}: PageSectionProps) {
  return (
    <section className={cn('space-y-6', className)}>
      <div className="max-w-3xl space-y-3">
        {eyebrow ? (
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-cyan-300/80">
            {eyebrow}
          </p>
        ) : null}
        <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
          {title}
        </h2>
        {description ? (
          <p className="text-sm leading-7 text-slate-300 sm:text-base">
            {description}
          </p>
        ) : null}
      </div>
      {children}
    </section>
  )
}
