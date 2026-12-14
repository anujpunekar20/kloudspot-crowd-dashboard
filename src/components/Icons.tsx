// One small authored icon set: 24px grid, 1.75 stroke, round caps. No icon dependency.
import type { SVGProps } from 'react'

type P = SVGProps<SVGSVGElement>
const base = {
  width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
  strokeWidth: 1.75, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
} as const

export const LogoMark = (p: P) => (
  // Three timetable rows of different lengths: a crowd counted over time.
  <svg {...base} {...p}>
    <path d="M4 7h16M4 12h11M4 17h6" strokeWidth={2.25} />
  </svg>
)
export const OverviewIcon = (p: P) => (
  <svg {...base} {...p}><path d="M4 19V5M4 19h16M8 15l3.5-4 3 2.5L19 8" /></svg>
)
export const EntriesIcon = (p: P) => (
  <svg {...base} {...p}><path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" /></svg>
)
export const LogoutIcon = (p: P) => (
  <svg {...base} {...p}><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 16l-4-4 4-4M6 12h10" /></svg>
)
export const BellIcon = (p: P) => (
  <svg {...base} {...p}><path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15L6 16ZM10 21h4" /></svg>
)
export const MenuIcon = (p: P) => (
  <svg {...base} {...p}><path d="M4 7h16M4 12h16M4 17h16" /></svg>
)
export const CloseIcon = (p: P) => (
  <svg {...base} {...p}><path d="M6 6l12 12M18 6 6 18" /></svg>
)
export const ArrowUpIcon = (p: P) => (
  <svg {...base} {...p}><path d="M12 19V5M6 11l6-6 6 6" /></svg>
)
export const ArrowDownIcon = (p: P) => (
  <svg {...base} {...p}><path d="M12 5v14M6 13l6 6 6-6" /></svg>
)
export const ChevronLeftIcon = (p: P) => (
  <svg {...base} {...p}><path d="M15 6l-6 6 6 6" /></svg>
)
export const ChevronRightIcon = (p: P) => (
  <svg {...base} {...p}><path d="M9 6l6 6-6 6" /></svg>
)
