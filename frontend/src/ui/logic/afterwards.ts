/** Asked of everybody once a game is over, for whoever makes the game. The server counts how many chose which, and nothing else: questions in room/asked.go has as many answers to each, in the same order. */
export interface Question { id: 'knew' | 'next'; asks: string; answers: readonly string[] }

export const QUESTIONS: readonly Question[] = [
  { id: 'knew', asks: 'When did you know who would win?', answers: ['Early on', 'About half way', 'In the last lap', 'Not until the end'] },
  { id: 'next', asks: 'What were you about to do next?', answers: ['Buy or build something', 'Go for my dream', 'Get out of The Grind', 'Catch somebody', 'Nothing much'] },
]
