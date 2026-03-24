import { generateArticle } from '@/lib/ai/generator'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { topic, keywords, videoUrl } = body

    if (!topic) {
      return NextResponse.json(
        { error: 'Topic is required' },
        { status: 400 }
      )
    }

    const content = await generateArticle({
      topic,
      keywords: keywords ? keywords.split(',').map((k: string) => k.trim()) : [],
      videoUrl,
    })

    return NextResponse.json({
      title: topic,
      content,
      success: true,
    })
  } catch (error) {
    console.error('Generate article error:', error)
    return NextResponse.json(
      { error: 'Failed to generate article' },
      { status: 500 }
    )
  }
}
