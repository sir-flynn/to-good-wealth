import { useStore } from '@react-three/fiber'
import { useEffect } from 'react'
import { useDots } from '../stage/thrift'
import { useEvening } from './evening'
import { Show } from './Show'

/** Waits with the code at hand, and begins an evening as soon as somebody sets off. */
export function Dinner() {
  const store = useStore()
  const id = useEvening((s) => s.id)
  useEffect(() => {
    if (!id) return
    const show = new Show(store.getState().gl, () => {
      const { size: { width, height }, viewport: { dpr } } = store.getState()
      return { width, height, ratio: dpr * useDots.getState().kept }
    })
    return () => { if (!show.isHome) show.end() }
  }, [id, store])
  return null
}
