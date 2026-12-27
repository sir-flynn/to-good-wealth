package room

import (
	"time"

	"github.com/sir-flynn/to-good-wealth/backend/internal/game"
)

// hurryAt is when a round of them takes long enough to be worth hurrying.
const hurryAt = 3

// showTime is how long the table needs to watch what has just happened: a throw and its walk, or a crossing to The Good Life.
func (r *Room) showTime(state *game.State) time.Duration {
	if r.timings.SkipBoard {
		return 0
	}
	if throw := state.LastRoll; throw != nil && throw.Seq != r.watched {
		r.watched = throw.Seq
		return throw.TravelTime()
	}
	for _, p := range state.Players {
		if state.Phase == "roll" && p.ID == state.TurnID && p.EscapedTurn == state.TurnNo {
			return game.CrossingTime()
		}
	}
	return 0
}

// autoDue is when the server next moves for a bot, or for somebody who has been away too long. The wait starts once the
// piece has arrived, so there is always time to read the card.
func (r *Room) autoDue(id string) time.Time {
	if moved, ok := r.step.movedAt[id]; ok {
		return moved.Add(r.nextTime(r.game.State().Card))
	}
	return r.step.startedAt.Add(r.step.show + r.thinkTime())
}

// nextTime is how long a move just made automatically stays up before the next.
func (r *Room) nextTime(card *game.Card) time.Duration {
	switch {
	case card == nil:
		return r.timings.BotNext
	case card.Approach != nil && card.Approach.Reveal != nil:
		return r.thinkTime() // what a stranger was really up to takes as long to read as a new card
	case card.Publicity != nil && card.Publicity.Outcome != nil && r.manyBots():
		return r.timings.BotAnswerMany
	case card.Publicity != nil && card.Publicity.Outcome != nil:
		return r.timings.BotAnswer
	}
	return r.timings.BotNext
}

func (r *Room) thinkTime() time.Duration {
	if r.step.key.phase != "card" {
		return r.timings.BotThink
	}
	if r.manyBots() {
		return r.timings.BotReadMany
	}
	return r.timings.BotRead
}

func (r *Room) manyBots() bool {
	bots := 0
	for _, p := range r.game.State().Players {
		if p.Bot {
			bots++
		}
	}
	return bots >= hurryAt
}
