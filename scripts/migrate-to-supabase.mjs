import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://euqhubyjanqfvohxrrjl.supabase.co'
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImV1cWh1YnlqYW5xZnZvaHhycmpsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTczMTk2MTYsImV4cCI6MjA3Mjg5NTYxNn0.RMP0S2j8SVDkif8iLGOOD2Eggi_2m997OjrcgIVY4ls'

const supabase = createClient(supabaseUrl, supabaseKey)

const games = [
  {
    slug: 'craft-anime',
    title: 'Craft Anime',
    description: 'Join the global Game Wiki experts for more info.',
    image_url: 'https://ext.same-assets.com/4163919973/355705504.webp',
    rating: 5,
    category: 'Anime',
    keywords: ['anime', 'craft', 'codes'],
  },
  {
    slug: 'sorcerer-ascent',
    title: 'Sorcerer Ascent',
    description: 'Join the global Game Wiki experts for more info.',
    image_url: 'https://ext.same-assets.com/4163919973/3056536697.webp',
    rating: 5,
    category: 'RPG',
    keywords: ['magic', 'rpg', 'adventure'],
  },
  {
    slug: 'anime-paradox',
    title: 'Anime Paradox',
    description: 'Join the global Game Wiki experts for more info.',
    image_url: 'https://ext.same-assets.com/4163919973/1916590728.webp',
    rating: 5,
    category: 'Anime',
    keywords: ['anime', 'paradox', 'codes'],
  },
  {
    slug: 'solo-hunters',
    title: 'Solo Hunters',
    description: 'Join the global Game Wiki experts for more info.',
    image_url: 'https://ext.same-assets.com/4163919973/1037550665.webp',
    rating: 5,
    category: 'Action',
    keywords: ['hunter', 'action', 'solo'],
  },
]

async function migrate() {
  console.log('开始迁移数据到 Supabase...\n')

  for (const game of games) {
    console.log(`正在迁移游戏: ${game.title}`)

    const { data, error } = await supabase
      .from('games')
      .insert([game])
      .select()
      .single()

    if (error) {
      console.error(`  ❌ 迁移游戏 ${game.title} 失败:`, error.message)
      continue
    }

    console.log(`  ✓ 成功迁移游戏: ${game.title}`)

    // 创建示例文章
    const article = {
      game_id: data.id,
      slug: 'getting-started',
      title: `${game.title} Getting Started Guide`,
      description: `Learn the basics of ${game.title}`,
      content: `# Getting Started with ${game.title}

Welcome to ${game.title}! This guide will help you get started with the game.

## Basic Controls

- **Move**: WASD or Arrow Keys
- **Jump**: Space
- **Attack**: Left Click
- **Interact**: E

## Tips for Beginners

1. **Complete the tutorial** - This will teach you the basic mechanics
2. **Collect resources** - Gather materials to craft items
3. **Upgrade your equipment** - Better gear makes the game easier
4. **Join a guild** - Team up with other players for better rewards

## Common Mistakes to Avoid

- Don't rush into high-level areas
- Always save your progress
- Manage your inventory space
- Read quest descriptions carefully

## Advanced Strategies

Once you've mastered the basics, try these advanced techniques:

- Combo attacks for maximum damage
- Resource farming routes
- Optimal skill builds
- PvP tactics

Good luck and have fun!`,
      category: 'guides',
      priority: 1,
      keywords: ['beginner', 'tutorial', 'guide'],
    }

    const { error: articleError } = await supabase
      .from('articles')
      .insert([article])

    if (articleError) {
      console.error(`  ❌ 创建示例文章失败:`, articleError.message)
    } else {
      console.log(`  ✓ 创建示例文章: ${article.title}`)
    }

    console.log('')
  }

  console.log('✅ 迁移完成！')
  console.log(`\n总共迁移了 ${games.length} 个游戏`)
}

migrate().catch(console.error)
