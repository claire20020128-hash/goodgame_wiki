import Link from 'next/link'
import type { ReactNode } from 'react'

type SmartLinkProps = {
  href: string
  children: ReactNode
  className?: string
  external?: boolean
}

export function SmartLink({
  href,
  children,
  className,
  external,
}: SmartLinkProps) {
  const isExternal = external || href.startsWith('http')

  if (isExternal) {
    return (
      <a
        href={href}
        className={className}
        target="_blank"
        rel="noreferrer noopener"
      >
        {children}
      </a>
    )
  }

  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  )
}
