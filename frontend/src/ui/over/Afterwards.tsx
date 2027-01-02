import { useState } from 'react'
import { useGame } from '../../net/store'
import { Button } from '../common/Button'
import text from '../common/text.module.css'
import { QUESTIONS } from '../logic/afterwards'
import styles from './Afterwards.module.css'

/** Two questions for whoever makes the game, one at a time. Nobody has to answer, and nobody else is told. */
export function Afterwards() {
  const send = useGame((game) => game.send)
  const [at, setAt] = useState(0)
  const question = QUESTIONS[at]
  if (!question) return <p className={text.quiet} role="status">Thank you. That helps.</p>
  return (
    <section className={styles.asked} aria-label="A question for you">
      <p><strong>{question.asks}</strong></p>
      <div className={styles.answers}>
        {question.answers.map((answer, option) => (
          <Button
            key={answer}
            className={styles.answer}
            onClick={() => {
              send({ type: 'tellUs', question: question.id, option })
              setAt(at + 1)
            }}
          >
            {answer}
          </Button>
        ))}
      </div>
      <p className={text.quiet}>If you like. It helps to make the game better, and is only counted: no name is kept with it.</p>
    </section>
  )
}
