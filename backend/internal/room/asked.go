package room

import (
	"fmt"
	"slices"
)

// questions are asked of everybody once a game is over, for whoever makes the game. Each has this many answers to choose from, and
// frontend/src/ui/logic/afterwards.ts has the words. Nobody can write anything, and what is kept is only how many chose which.
var questions = map[string]int{
	"knew": 4, // when did you know who would win?
	"next": 5, // what were you about to do next?
}

// TellUs is somebody's answer to one of them. Each is taken once a game from each seat, and the rest of the table is told nothing.
func (s *Session) TellUs(question string, option int) error {
	return s.withSeat(func(held *seat) error {
		answers := questions[question]
		switch {
		case s.room.game.State().Result == nil, option < 0, option >= answers:
			return errNotAsked
		case slices.Contains(held.told, question):
			return nil
		}
		held.told = append(held.told, question)
		s.room.manager.heard.answer(fmt.Sprintf("%s:%d", question, option))
		return nil
	})
}

// GoToBed lets somebody go while the table plays on for them. It is as if they had closed the page, only that nobody waits to see whether
// they come straight back.
func (s *Session) GoToBed() error {
	return s.withSeat(func(held *seat) error {
		if err := s.room.game.GoToBed(s.playerID); err != nil {
			return errNothingOn
		}
		held.asleep = true
		held.stir()
		s.room.touch()
		s.room.detach(s.playerID, held)
		return nil
	})
}
