import { useEffect, useState } from 'react'

const measure = () => ({ width: window.innerWidth, height: window.innerHeight })

export function useWindowSize() {
  const [size, setSize] = useState(measure)
  useEffect(() => {
    const onResize = () => setSize(measure())
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])
  return size
}
