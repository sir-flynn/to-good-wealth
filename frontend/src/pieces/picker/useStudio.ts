import { useEffect, useState } from 'react'
import { Studio } from './Studio'

/** The picker's renderer: null until it is ready, or for good if the browser cannot give us one. */
export function useStudio(): Studio | null {
  const [studio, setStudio] = useState<Studio | null>(null)
  useEffect(() => {
    let open: Studio | null = null
    let wanted = true
    // Let the panel itself appear first.
    const frame = requestAnimationFrame(() => {
      Studio.open(() => wanted).then((opened) => setStudio(open = opened), () => {}) // No WebGL to spare: the picker falls back to names.
    })
    return () => {
      wanted = false
      cancelAnimationFrame(frame)
      setStudio(null)
      open?.dispose()
    }
  }, [])
  return studio
}
