package room

import (
	"time"

	"github.com/sir-flynn/to-good-wealth/backend/internal/game"
)

// manyBots is when a round of them takes long enough to be worth hurrying.
const manyBots = 3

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
		if card := r.game.State().Card; card != nil && card.Approach != nil && card.Approach.Reveal != nil {
			return moved.Add(r.thinkTime()) // what a stranger was really up to takes as long to read as a new card
		}
		return moved.Add(r.timings.BotNext)
	}
	return r.step.startedAt.Add(r.step.show + r.thinkTime())
}

func (r *Room) thinkTime() time.Duration {
	if r.step.key.phase != "card" {
		return r.timings.BotThink
	}
	bots := 0
	for _, p := range r.game.State().Players {
		if p.Bot {
			bots++
		}
	}
	if bots >= manyBots {
		return r.timings.BotReadMany
	}
	return r.timings.BotRead
}
