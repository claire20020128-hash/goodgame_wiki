'use client'

import { useState, FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import type { Game } from '@/lib/supabase/types'

interface GameFormProps {
  game?: Game
}

export function GameForm({ game }: GameFormProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    slug: game?.slug || '',
    title: game?.title || '',
    description: game?.description || '',
    image_url: game?.image_url || '',
    website_url: game?.website_url || '',
    discord_url: game?.discord_url || '',
    category: game?.category || '',
    rating: game?.rating || 5,
    is_verified: game?.is_verified || false,
    is_featured: game?.is_featured || false,
    roblox_game_url: game?.roblox_game_url || '',
    active_codes: game?.active_codes || 0,
    tags: game?.tags?.join(', ') || '',
  })

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const payload = {
        ...formData,
        tags: formData.tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      }

      const url = game ? `/api/games/${game.id}` : '/api/games'
      const method = game ? 'PUT' : 'POST'

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (!response.ok) {
        throw new Error('Failed to save game')
      }

      router.push('/admin/games')
      router.refresh()
    } catch (error) {
      console.error('Error saving game:', error)
      alert('Save failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-2xl">
      <div>
        <label className="block text-sm font-medium mb-2">
          Game Slug <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          value={formData.slug}
          onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
          placeholder="e.g. king-legacy"
          required
          disabled={!!game}
          className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded focus:border-purple-500 focus:outline-none disabled:opacity-50"
        />
        <p className="text-xs text-gray-400 mt-1">URL-friendly unique identifier (cannot be changed after creation)</p>
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">
          Game Title <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          value={formData.title}
          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
          placeholder="e.g. King Legacy"
          required
          className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded focus:border-purple-500 focus:outline-none"
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Description</label>
        <textarea
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          placeholder="Brief description of the game..."
          rows={3}
          className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded focus:border-purple-500 focus:outline-none"
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Image URL</label>
        <input
          type="url"
          value={formData.image_url}
          onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
          placeholder="https://example.com/image.jpg"
          className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded focus:border-purple-500 focus:outline-none"
        />
        {formData.image_url && (
          <div className="relative w-32 h-32 rounded overflow-hidden mt-2">
            <Image
              src={formData.image_url}
              alt="Preview"
              fill
              sizes="128px"
              quality={75}
              className="object-cover"
            />
          </div>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Roblox Game URL</label>
        <input
          type="url"
          value={formData.roblox_game_url}
          onChange={(e) => setFormData({ ...formData, roblox_game_url: e.target.value })}
          placeholder="https://www.roblox.com/games/..."
          className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded focus:border-purple-500 focus:outline-none"
        />
        <p className="text-xs text-gray-400 mt-1">Direct link to the Roblox game page</p>
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Website URL</label>
        <input
          type="url"
          value={formData.website_url}
          onChange={(e) => setFormData({ ...formData, website_url: e.target.value })}
          placeholder="https://game-website.com"
          className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded focus:border-purple-500 focus:outline-none"
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Discord URL</label>
        <input
          type="url"
          value={formData.discord_url}
          onChange={(e) => setFormData({ ...formData, discord_url: e.target.value })}
          placeholder="https://discord.gg/xxxxx"
          className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded focus:border-purple-500 focus:outline-none"
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Category</label>
        <input
          type="text"
          value={formData.category}
          onChange={(e) => setFormData({ ...formData, category: e.target.value })}
          placeholder="e.g. RPG, Action, Anime"
          className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded focus:border-purple-500 focus:outline-none"
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Tags</label>
        <input
          type="text"
          value={formData.tags}
          onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
          placeholder="e.g. roblox, anime, rpg (comma separated)"
          className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded focus:border-purple-500 focus:outline-none"
        />
        <p className="text-xs text-gray-400 mt-1">Comma-separated tags for filtering</p>
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Rating (1-5)</label>
        <input
          type="number"
          min="1"
          max="5"
          value={formData.rating}
          onChange={(e) => setFormData({ ...formData, rating: parseInt(e.target.value) })}
          className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded focus:border-purple-500 focus:outline-none"
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Active Codes Count</label>
        <input
          type="number"
          min="0"
          value={formData.active_codes}
          onChange={(e) => setFormData({ ...formData, active_codes: parseInt(e.target.value) || 0 })}
          className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded focus:border-purple-500 focus:outline-none"
        />
        <p className="text-xs text-gray-400 mt-1">Number of currently active codes for this game</p>
      </div>

      <div className="flex gap-6">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={formData.is_verified}
            onChange={(e) => setFormData({ ...formData, is_verified: e.target.checked })}
            className="w-4 h-4 accent-purple-500"
          />
          <span className="text-sm">Verified Wiki</span>
        </label>

        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={formData.is_featured}
            onChange={(e) => setFormData({ ...formData, is_featured: e.target.checked })}
            className="w-4 h-4 accent-purple-500"
          />
          <span className="text-sm">Featured on Homepage</span>
        </label>
      </div>

      <div className="flex gap-4">
        <button
          type="submit"
          disabled={loading}
          className="px-6 py-2 bg-purple-600 hover:bg-purple-700 rounded font-medium disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? 'Saving...' : game ? 'Update Game' : 'Create Game'}
        </button>
        <button
          type="button"
          onClick={() => router.back()}
          className="px-6 py-2 bg-gray-700 hover:bg-gray-600 rounded font-medium"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}
