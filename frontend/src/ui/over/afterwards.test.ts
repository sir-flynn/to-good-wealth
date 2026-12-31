import { expect, it } from 'vitest'
import counts from '../../../../backend/internal/room/asked.go?raw'
import { QUESTIONS } from '../logic/afterwards'

it('has as many answers to each question as the server will count', () => {
  const counted = [...counts.matchAll(/^\t"(\w+)": (\d+),/gm)].map(([, id, answers]) => [id, Number(answers)])
  expect(QUESTIONS.map(({ id, answers }) => [id, answers.length])).toEqual(counted)
})
