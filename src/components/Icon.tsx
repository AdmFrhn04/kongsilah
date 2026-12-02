import {
  Briefcase,
  Coffee,
  Gamepad2,
  GraduationCap,
  Heart,
  House,
  Plane,
  ShoppingBag,
  Sparkles,
  Trophy,
  UtensilsCrossed,
  Zap,
  type LucideProps,
} from 'lucide-react'
import type { ComponentType } from 'react'
import type { Category } from '../lib/types'

/** Badminton shuttlecock (not in the icon set). Same stroke style as lucide. */
export function Shuttlecock(props: LucideProps) {
  const { size = 24, strokeWidth = 2, className, ...rest } = props
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
      {...(rest as object)}
    >
      <path d="M9.5 14.5 4 3.5c3-1.2 5.5-1 8 0s5 1.2 8 0l-5.5 11" />
      <path d="M8 6l1.6 8.5M16 6l-1.6 8.5M12 4v10.5" />
      <path d="M9.5 14.5h5v2a2.5 2.5 0 0 1-5 0z" />
    </svg>
  )
}

export const CAT_ICON: Record<Category, ComponentType<LucideProps>> = {
  food: UtensilsCrossed,
  court: Shuttlecock,
  shopping: ShoppingBag,
  trip: Plane,
  bills: Zap,
  other: Sparkles,
}

/** Tint + ink colour per category (light / dark). */
export const CAT_STYLE: Record<Category, string> = {
  food: 'bg-[#FFE7C2] text-[#8A4B00] dark:bg-[#4a3a1c] dark:text-[#FFD08A]',
  court: 'bg-[#D6F0E2] text-[#14653F] dark:bg-[#1d4434] dark:text-[#8BE0B4]',
  shopping: 'bg-[#F7DCEB] text-[#8C1D55] dark:bg-[#4a2338] dark:text-[#F5A9CF]',
  trip: 'bg-[#DCE8FB] text-[#1E4C9A] dark:bg-[#22355a] dark:text-[#A9C6F5]',
  bills: 'bg-[#FFF3B8] text-[#7A6200] dark:bg-[#4a4319] dark:text-[#FFE27A]',
  other: 'bg-[#E9E3FA] text-[#4B2E9A] dark:bg-[#352c55] dark:text-[#C9B8F7]',
}

export function CatIcon({ category, size = 22 }: { category: Category; size?: number }) {
  const I = CAT_ICON[category] ?? Sparkles
  return <I size={size} strokeWidth={2.2} aria-hidden />
}

export const GROUP_ICONS: Record<string, ComponentType<LucideProps>> = {
  court: Shuttlecock,
  sport: Trophy,
  food: UtensilsCrossed,
  home: House,
  study: GraduationCap,
  trip: Plane,
  game: Gamepad2,
  coffee: Coffee,
  work: Briefcase,
  family: Heart,
}

/** Older saved groups stored an emoji; map those to an icon key. */
const LEGACY: Record<string, string> = {
  '🏸': 'court', '⚽': 'sport', '🏀': 'sport', '🍜': 'food', '🏠': 'home', '🎓': 'study', '✈️': 'trip', '🎮': 'game', '☕': 'coffee', '💼': 'work',
}

export function groupIconKey(v: string): string {
  return GROUP_ICONS[v] ? v : LEGACY[v] ?? 'court'
}

export function GroupIcon({ icon, size = 22 }: { icon: string; size?: number }) {
  const I = GROUP_ICONS[groupIconKey(icon)]
  return <I size={size} strokeWidth={2.2} aria-hidden />
}
