import type { ReactNode } from 'react'

const S = { stroke: '#272463', strokeWidth: 3.5, strokeLinecap: 'round', strokeLinejoin: 'round' } as const
const eye = (x: number, y: number, r = 2.6) => <circle cx={x} cy={y} r={r} fill="#272463" />

/** Tranh nhỏ cho từng truyện. Khung 100x100, nét dày, màu phẳng. */
const ART: Record<string, { bg: string; draw: ReactNode }> = {
  '01': { bg: '#fed7aa', draw: (
    <g {...S}>
      <path d="M14 45V30h16l10 9 11 4c5 2 6 6 5 9H14z" fill="#3f3d56" /><path d="M12 52h46" strokeWidth="6" stroke="#fff" /><path d="M12 55h46" />
      <path d="M40 76V61h16l10 9 13 4c5 2 7 6 6 9H40z" fill="#fb7a1e" /><path d="M38 83h49" strokeWidth="6" stroke="#fff" /><path d="M38 86h49M57 68l5-4M62 73l5-4" />
    </g>) },
  '02': { bg: '#fecaca', draw: (
    <g {...S}>
      <path d="M36 34c-6-7 5-9 0-17M50 32c-6-7 5-10 0-18M64 34c-6-7 5-9 0-17" fill="none" stroke="#ef4444" />
      <path d="M16 50h68c0 20-13 34-34 34S16 70 16 50z" fill="#fff" /><ellipse cx="50" cy="50" rx="34" ry="9" fill="#ef4444" />
      <path d="M38 49c5-5 11-4 15 0" fill="none" stroke="#7f1d1d" />{eye(42, 66)}{eye(58, 66)}<path d="M45 73c3 3 7 3 10 0" fill="none" />
    </g>) },
  '03': { bg: '#fef08a', draw: (
    <g {...S}>
      <path d="M50 14c5 6 4 10 0 10s-5-4 0-10z" fill="#fb923c" /><path d="M50 25v13" /><rect x="29" y="38" width="42" height="20" rx="5" fill="#fff" />
      <path d="M29 46c5 6 9 6 14 0 5 6 9 6 14 0 5 6 9 6 14 0" fill="none" stroke="#f472b6" /><rect x="19" y="58" width="62" height="25" rx="6" fill="#92522f" />
      <path d="M12 85h76" /><circle cx="33" cy="70" r="3" fill="#fde047" stroke="none" /><circle cx="50" cy="73" r="3" fill="#f472b6" stroke="none" /><circle cx="67" cy="70" r="3" fill="#fde047" stroke="none" />
    </g>) },
  '04': { bg: '#bbf7d0', draw: (
    <g {...S}>
      <circle cx="20" cy="50" r="10" fill="#d6a77a" /><circle cx="80" cy="50" r="10" fill="#d6a77a" /><circle cx="50" cy="48" r="30" fill="#8b5a3c" />
      <path d="M50 38c7-9 22-5 20 9-1 5-3 8-3 13 0 9-8 13-17 13s-17-4-17-13c0-5-2-8-3-13-2-14 13-18 20-9z" fill="#f2cfa5" />{eye(41, 47, 3.2)}{eye(59, 47, 3.2)}
      <path d="M42 62c5 5 11 5 16 0M48 55h4" fill="none" /><path d="M62 90c14 2 24-6 25-18l-6-1c-1 7-8 12-19 12z" fill="#fde047" />
    </g>) },
  '05': { bg: '#bae6fd', draw: (
    <g {...S}>
      <path d="M26 30c-6-2-9-7-8-13 6 1 10 4 12 9M74 30c6-2 9-7 8-13-6 1-10 4-12 9" fill="#fff" /><path d="M27 40c-9-4-16-2-19 4 6 6 13 7 19 4M73 40c9-4 16-2 19 4-6 6-13 7-19 4" fill="#a9673f" />
      <path d="M27 34c0-12 46-12 46 0l-3 34H30z" fill="#a9673f" /><path d="M50 25c12 0 10 14 4 20h-8c-6-6-8-20 4-20z" fill="#fff" stroke="none" /><rect x="25" y="60" width="50" height="26" rx="13" fill="#fbc4cf" />
      {eye(38, 48, 3.2)}{eye(62, 48, 3.2)}<path d="M41 71v3M59 71v3M46 80h8" />
    </g>) },
  '06': { bg: '#c7d2fe', draw: (
    <g {...S}>
      <path d="M30 60c-6-6-8-14-5-22 5-14 27-15 32-1 2 6 1 11-2 15 8 3 18 2 26-6 6 18-3 38-27 38-21 0-32-10-24-24z" fill="#fde047" /><path d="M25 37c-8 0-13 2-16 6 5 5 11 6 17 4z" fill="#fb923c" />
      {eye(39, 36, 3.2)}<path d="M46 66c6 6 15 6 21-1" fill="none" /><path d="M8 86c7-5 13-5 20 0s13 5 20 0 13-5 20 0 13 5 22 0" fill="none" stroke="#4f46e5" />
    </g>) },
  '07': { bg: '#ddd6fe', draw: (
    <g {...S}>
      <path d="M25 33c-13-6-18 5-15 26 7 2 12-1 15-8M75 33c13-6 18 5 15 26-7 2-12-1-15-8" fill="#7c4a2d" /><path d="M24 40c0-24 52-24 52 0v20c0 16-12 25-26 25S24 76 24 60z" fill="#f0c48f" />
      <path d="M58 25c12 1 18 8 18 17v8c-12 3-21-9-18-25z" fill="#7c4a2d" stroke="none" />{eye(39, 49, 3.2)}{eye(61, 49, 3.2)}<ellipse cx="50" cy="60" rx="7" ry="5" fill="#272463" />
      <path d="M50 65v4M41 69c3 4 7 4 9 0 2 4 6 4 9 0" fill="none" /><path d="M46 73h8v6c0 5-8 5-8 0z" fill="#f87171" />
    </g>) },
  '08': { bg: '#fbcfe8', draw: (
    <g {...S}>
      <path d="M67 53C64 34 72 18 87 13c2 15-3 30-14 40" fill="#2dd4bf" /><path d="M72 46c3-10 6-18 11-25" fill="none" />
      <path d="M27 63l5-32c1-8 9-6 17-3 9-4 17-4 19 4l5 31z" fill="#8b5cf6" /><path d="M28 54h44l2 10H26z" fill="#fde047" /><path d="M10 64c10 12 70 12 80 0-3 20-20 22-40 22S13 84 10 64z" fill="#8b5cf6" />
    </g>) },
  '09': { bg: '#a5b4fc', draw: (
    <g {...S}>
      <path d="M73 11c-8 3-9 15 1 19 5 2 10 0 12-4-9 1-15-7-13-15z" fill="#fde047" /><path d="M15 58c-5-15 9-25 20-21 7-9 25-9 31 0 12-3 24 8 19 21l-4 25H19z" fill="#e8a45a" />
      <path d="M33 45l8 11M48 41l8 12M63 45l7 10" stroke="#fff3dc" strokeWidth="5" />{eye(39, 67)}{eye(61, 67)}<path d="M45 73c3 3 7 3 10 0" fill="none" /><path d="M19 18v6M16 21h6M44 14v4M42 16h4" stroke="#fff" />
    </g>) },
  '10': { bg: '#fde68a', draw: (
    <g {...S}>
      <path d="M44 24c-6-6-3-13 3-10 0-6 9-6 9 0 7-2 8 5 3 10z" fill="#ef4444" /><path d="M31 43c0-26 41-26 41 0 0 10 12 14 12 26 0 11-14 17-33 17s-33-6-33-17c0-12 13-16 13-26z" fill="#fff" />
      {eye(43, 39, 3.2)}{eye(60, 39, 3.2)}<path d="M46 46l5.500 9 5.500-9z" fill="#fb923c" /><path d="M29 66c4 8 14 9 18 2M73 66c-4 8-14 9-18 2" fill="none" />
    </g>) },
}

export function Art({ id, className = '' }: { id: string; className?: string }) {
  const a = ART[id]
  return (
    <svg viewBox="0 0 100 100" aria-hidden className={`shrink-0 rounded-2xl ${className}`} style={{ background: a.bg }}>
      {a.draw}
    </svg>
  )
}
