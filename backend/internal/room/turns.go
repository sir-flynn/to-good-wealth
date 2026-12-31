package room

import (
	"log/slog"
	"time"

	"github.com/sir-flynn/to-good-wealth/backend/internal/game"
)

// maxBotMoves is how many moves a bot may make in one step before it is told to finish.
const maxBotMoves = 20

type stepKey struct {
	turnNo                int
	turnID, phase, cardID string
}

// step is one stretch of waiting: a roll, a choice or a card. Its clocks do not restart when a player borrows or
// sells, so nobody can hold up the table by fiddling. A result that comes late only adds enough time to read it.
type step struct {
	key       stepKey
	startedAt time.Time
	show      time.Duration        // how long the board takes to show what led here
	movedAt   map[string]time.Time // last automatic move, per player
	backAt    map[string]time.Time // when somebody who had been sitting still pressed something
	botMoves  map[string]int
	results   int       // how many results the card has shown
	resultAt  time.Time // when the latest of them appeared
}

func keyOf(state *game.State) stepKey {
	key := stepKey{turnNo: state.TurnNo, turnID: state.TurnID, phase: state.Phase}
	if state.Card != nil {
		key.cardID = state.Card.ID
	}
	if game.IsLastQuestion(state) {
		key.turnID = "" // nobody's turn, and whoever leaves must not start everybody's time again
	}
	return key
}

// scheduleTurn sets the single turn alarm to whichever pending player runs out of time first.
func (r *Room) scheduleTurn(state *game.State) {
	r.turn.disarm()
	r.game.SetDeadline(0)
	if !r.occupied || !underWay(state) || r.paused() {
		return
	}
	now := time.Now()
	if key := keyOf(state); r.step.key != key {
		r.step = step{key: key, startedAt: now, show: r.showTime(state), movedAt: map[string]time.Time{}, backAt: map[string]time.Time{}, botMoves: map[string]int{}}
	}

	r.noteResults(state.Card, now)

	var nextID string
	var nextDue, hereDue, awayDue time.Time // the first of all, of those who are here and of those who are not
	for _, id := range r.game.Pending() {
		due := r.dueAt(id)
		if nextID == "" || due.Before(nextDue) {
			nextID, nextDue = id, due
		}
		if s := r.seats[id]; s != nil && !r.resting(id) && !r.sitsStill(id) {
			first := &awayDue
			if s.client != nil {
				first = &hereDue
			}
			if first.IsZero() || due.Before(*first) {
				*first = due
			}
		}
	}
	if nextID == "" {
		return
	}
	switch { // what the page counts down to. Nobody who is here should see the little time that is given to somebody in bed or sitting still
	case !hereDue.IsZero():
		r.game.SetDeadline(hereDue.UnixMilli())
	case !awayDue.IsZero():
		r.game.SetDeadline(awayDue.UnixMilli())
	}
	r.arm(&r.turn, nextDue.Sub(now), func() { r.moveFor(nextID) })
}

// dueAt gives a connected human their full time. One who leaves is waited for, once, and is then played for at the pace of a bot
// until they return, so an empty chair does not slow the table for the rest of the game. Somebody who sits still is played for in the same
// way, until they press something.
func (r *Room) dueAt(id string) time.Time {
	s := r.seats[id]
	if s == nil || r.resting(id) || r.sitsStill(id) {
		return r.autoDue(id)
	}
	started := r.step.startedAt
	if back, ok := r.step.backAt[id]; ok {
		started = back
	}
	due := started.Add(r.turnTime())
	if moved, ok := r.step.movedAt[id]; ok {
		due = moved.Add(min(r.timings.Turn, r.timings.AbsentAgain)) // they have already used up their time once this step
	}
	if read := r.readDue(id); read.After(due) {
		due = read
	}
	if s.client != nil {
		return due
	}
	absentDue := r.autoDue(id)
	if grace := s.leftAt.Add(r.patience(s)); grace.After(absentDue) {
		absentDue = grace
	}
	if absentDue.Before(due) {
		return absentDue
	}
	return due
}

// manyPeople is how many it takes for each to have less time. Bots do not count, as they wait for nobody and are quick themselves.
const manyPeople = 4

// turnTime is how long a connected human has. Seats are never added during a game, so it cannot shrink while somebody is thinking.
func (r *Room) turnTime() time.Duration {
	switch {
	case len(r.seats) == 1:
		return r.timings.TurnAlone
	case len(r.seats) >= manyPeople:
		return r.timings.TurnMany
	}
	return r.timings.Turn
}

// moveFor plays for a bot, or for a human who has run out of time.
func (r *Room) moveFor(id string) {
	r.noteIdle(id)
	r.step.movedAt[id] = time.Now()
	if id == r.step.key.turnID {
		r.watch.theirs = false
	}
	isBot := r.seats[id] == nil
	if isBot && r.step.botMoves[id] < maxBotMoves {
		r.step.botMoves[id]++
		action := r.game.BotAction(id)
		if r.game.Apply(id, action) == nil {
			r.commit()
			return
		}
		slog.Error("bot move refused", "action", action.Type) // why could name a player, and no name goes into the logs
	}
	if err := r.game.PlayFor(id); err != nil {
		slog.Error("idle move refused")
	}
	r.commit()
}
