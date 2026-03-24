import { supabaseServer } from '@/lib/supabase/server'
import type { Game } from '@/lib/supabase/types'

export async function getAllGames(): Promise<Game[]> {
  const { data, error } = await supabaseServer
    .from('games')
    .select('*')
    .order('title', { ascending: true })

  if (error) {
    console.error('Error fetching games:', error)
    return []
  }

  return data ?? []
}

export async function getFeaturedGames(): Promise<Game[]> {
  const { data, error } = await supabaseServer
    .from('games')
    .select('*')
    .eq('is_featured', true)
    .order('title', { ascending: true })

  if (error) {
    console.error('Error fetching featured games:', error)
    return []
  }

  return data ?? []
}

export async function getGameBySlug(slug: string): Promise<Game | null> {
  const { data, error } = await supabaseServer
    .from('games')
    .select('*')
    .eq('slug', slug)
    .single()

  if (error) return null
  return data
}

export async function getGameCount(): Promise<number> {
  const { count, error } = await supabaseServer
    .from('games')
    .select('*', { count: 'exact', head: true })

  if (error) return 0
  return count ?? 0
}
