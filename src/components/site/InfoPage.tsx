import type { InfoPageContent } from '@/lib/site-content'

type InfoPageProps = {
  page: InfoPageContent
}

export function InfoPage({ page }: InfoPageProps) {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <section className="rounded-[32px] border border-white/10 bg-[linear-gradient(180deg,rgba(15,23,42,0.96),rgba(15,23,42,0.72))] px-6 py-10 sm:px-8">
        <div className="max-w-3xl space-y-4">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-cyan-200/80">
            {page.eyebrow}
          </p>
          <h1 className="text-4xl font-semibold tracking-tight text-white sm:text-5xl">
            {page.title}
          </h1>
          <p className="text-base leading-8 text-slate-300">{page.description}</p>
          {page.lastUpdated ? (
            <p className="text-sm text-slate-400">最后更新：{page.lastUpdated}</p>
          ) : null}
        </div>
      </section>

      <div className="grid gap-4">
        {page.sections.map((section) => (
          <section
            key={section.title}
            className="rounded-[28px] border border-white/10 bg-white/5 px-6 py-6 sm:px-8"
          >
            <div className="space-y-4">
              <h2 className="text-xl font-semibold text-white sm:text-2xl">
                {section.title}
              </h2>
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph} className="text-sm leading-7 text-slate-300 sm:text-base">
                  {paragraph}
                </p>
              ))}
              {section.bullets ? (
                <ul className="grid gap-2 text-sm text-slate-300 sm:text-base">
                  {section.bullets.map((bullet) => (
                    <li
                      key={bullet}
                      className="rounded-2xl border border-white/8 bg-slate-950/40 px-4 py-3"
                    >
                      {bullet}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
