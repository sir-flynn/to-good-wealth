import { useEffect } from 'react'

/** Names the page for as long as this is on it. */
export function useTitle(title: string) {
  useEffect(() => {
    const before = document.title
    document.title = title
    return () => { document.title = before }
  }, [title])
}
