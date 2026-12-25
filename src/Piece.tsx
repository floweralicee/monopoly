import { useId } from 'react'
import { colors } from './rules'

// Match the profile of the board mesh in the color picker and player list.
export function Piece({ token }: { token: string }) {
  const id = useId()
  const body = 'M4 40Q4 37 8 34Q13 27 14 15H26Q27 27 32 34Q36 37 36 40C36 48 4 48 4 40Z'
  return <svg className="piece" viewBox="0 0 40 50" aria-label={`${token} pawn`} role="img" style={{ color: colors[token] }}>
    <defs>
      <linearGradient id={id}>
        <stop stopColor="#0b1329" stopOpacity=".38"/>
        <stop offset=".28" stopColor="#fff" stopOpacity=".35"/>
        <stop offset=".55" stopColor="#fff" stopOpacity="0"/>
        <stop offset="1" stopColor="#0b1329" stopOpacity=".46"/>
      </linearGradient>
      <radialGradient id={id + 'head'} cx=".32" cy=".22" r=".8">
        <stop stopColor="white" stopOpacity=".76"/>
        <stop offset=".5" stopColor="white" stopOpacity="0"/>
        <stop offset="1" stopColor="#0b1329" stopOpacity=".43"/>
      </radialGradient>
    </defs>
    <ellipse cx="20" cy="43" rx="18" ry="6" fill="#14213a" opacity=".18"/>
    <path d={body} fill="currentColor"/>
    <path d={body} fill={`url(#${id})`}/>
    <path d="M12 24Q20 28 28 24L29 28Q20 32 11 28Z" fill="#fff9ee"/>
    <path d="M6 37Q20 44 34 37" fill="none" stroke="#121b34" strokeOpacity=".25" strokeWidth="1.5"/>
    <circle cx="20" cy="12" r="10.6" fill="currentColor"/>
    <circle cx="20" cy="12" r="10.6" fill={`url(#${id}head)`}/>
    <ellipse cx="16" cy="7" rx="2.5" ry="1.6" fill="white" opacity=".78" transform="rotate(-35 16 7)"/>
  </svg>
}
