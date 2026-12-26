import { useEffect, useState } from 'react'
import { Studio } from './Studio'

function openStudio(): Studio | null {
  try {
    return new Studio()
  } catch {
    return null // No WebGL to spare: the picker falls back to names.
  }
}

/** The picker's renderer: null until it is ready, or for good if the browser cannot give us one. */
export function useStudio(): Studio | null {
  const [studio, setStudio] = useState<Studio | null>(null)
  useEffect(() => {
    let open: Studio | null = null
    // Let the panel itself appear first.
    const frame = requestAnimationFrame(() => {
      open = openStudio()
      setStudio(open)
    })
    return () => {
      cancelAnimationFrame(frame)
      setStudio(null)
      open?.dispose()
    }
  }, [])
  return studio
}
