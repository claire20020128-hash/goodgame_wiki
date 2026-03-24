'use client'

import Image from 'next/image'
import { useState } from 'react'

interface GameImageProps {
  src: string | null
  alt: string
  fill?: boolean
  sizes?: string
  loading?: 'lazy' | 'eager'
  quality?: number
  className?: string
  priority?: boolean
}

export default function GameImage({ src, alt, ...props }: GameImageProps) {
  const [error, setError] = useState(false)

  return (
    <Image
      src={error ? '/placeholder.png' : (src || '/placeholder.png')}
      alt={alt}
      onError={() => setError(true)}
      {...props}
    />
  )
}
