import { Inbox } from 'lucide-react'

type EmptyStateProps = {
  message: string
}

export function EmptyState({ message }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[28px] border border-dashed border-white/10 bg-white/[0.02] px-6 py-12 text-center">
      <Inbox className="mb-4 h-10 w-10 text-slate-500" />
      <p className="text-sm text-slate-400">{message}</p>
    </div>
  )
}
