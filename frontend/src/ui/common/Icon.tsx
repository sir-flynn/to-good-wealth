import { ICONS, type IconName } from './icons'

export function Icon({ name, size = 24, weight = 6 }: { name: IconName; size?: number; weight?: number }) {
  const { stroke, fill } = ICONS[name]
  return (
    <svg aria-hidden="true" viewBox="0 0 100 100" width={size} height={size} style={{ flex: 'none', display: 'block' }}>
      {stroke && <path d={stroke} fill="none" stroke="currentColor" strokeWidth={weight} />}
      {fill && <path d={fill} fill="currentColor" />}
    </svg>
  )
}
