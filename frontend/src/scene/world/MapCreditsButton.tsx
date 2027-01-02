import { lazy, Suspense, useState } from 'react'
import { audio } from '../../audio'
import { PartBoundary } from '../../PartBoundary'
import { HAS_WORLD } from './useWay'
import { MAPS_BY } from './mapsBy'

// the list of maps is long, and nobody waits for it
const MapCredits = lazy(() => import('./MapCredits').then(module => ({ default: module.MapCredits })))

/** The way to everybody whose maps are in this build, whether or not anybody has flown. Nothing at all in a build without maps. */
export function MapCreditsButton({ className = 'button', there = HAS_WORLD }: { className?: string; there?: boolean }) {
  const [open, setOpen] = useState(false)
  if (!there) return null
  return (
    <>
      <button
        type="button"
        className={className}
        aria-haspopup="dialog"
        onClick={() => {
          audio.play('ui-click')
          setOpen(true)
        }}
      >
        {MAPS_BY}
      </button>
      {open && <PartBoundary problem="The credits could not be fetched." onLeave={() => setOpen(false)}><Suspense><MapCredits onClose={() => setOpen(false)} /></Suspense></PartBoundary>}
    </>
  )
}
