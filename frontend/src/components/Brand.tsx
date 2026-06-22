import { Leaf } from 'lucide-react'

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`brand ${compact ? 'brand--compact' : ''}`}>
      <span className="brand__mark"><Leaf size={23} strokeWidth={2.5} /></span>
      {!compact && <span>Diet<span>Quest</span></span>}
    </div>
  )
}
