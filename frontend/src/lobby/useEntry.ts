import { useRef, useState } from 'react'
import { audio } from '../audio'
import { isWholeCode } from '../net/invite'
import { useGame } from '../net/store'
import { rememberedName, rememberName } from './playerName'

type Problem = { field: 'name' | 'code'; text: string }

const NAME_MISSING: Problem = { field: 'name', text: 'Enter a name so the others know who you are.' }
const CODE_SHORT: Problem = { field: 'code', text: 'Codes have five letters or numbers. Check yours and try again.' }

/** Checks a player's name and code, and says what to fix before anything is sent. */
export function useEntry() {
  const send = useGame((game) => game.send)
  const [name, setName] = useState(rememberedName)
  const [problem, setProblem] = useState<Problem | null>(null)
  const nameRef = useRef<HTMLInputElement>(null)
  const codeRef = useRef<HTMLInputElement>(null)

  function refuse(found: Problem) {
    audio.play('ui-error')
    setProblem(found)
    const input = found.field === 'name' ? nameRef : codeRef
    input.current?.focus()
  }

  function enter(go: (name: string) => void) {
    const tidied = name.trim()
    if (!tidied) return refuse(NAME_MISSING)
    setProblem(null)
    rememberName(tidied)
    audio.play('ui-confirm')
    go(tidied)
  }

  return {
    name,
    setName,
    nameRef,
    codeRef,
    problemWith: (field: Problem['field']) => (problem?.field === field ? problem.text : null),
    create: () => enter((as) => send({ type: 'create', name: as })),
    join: (code: string) => {
      if (isWholeCode(code)) enter((as) => send({ type: 'join', code, name: as }))
      else refuse(CODE_SHORT)
    },
  }
}
