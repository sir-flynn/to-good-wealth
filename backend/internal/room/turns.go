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
	botMoves  map[string]int
	results   int       // how many results the card has shown
	resultAt  time.Time // when the latest of them appeared
}

func keyOf(state *game.State) stepKey {
	key := stepKey{turnNo: state.TurnNo, turnID: state.TurnID, phase: state.Phase}
	if state.Card != nil {
		key.cardID = state.Card.ID
	}
	return key
}

// scheduleTurn sets the single turn alarm to whichever pending player runs out of time first.
func (r *Room) scheduleTurn(state *game.State) {
	r.turn.disarm()
	r.game.SetDeadline(0)
	if !r.occupied || state.Phase == "lobby" || state.Phase == "over" {
		return
	}
	now := time.Now()
	if key := keyOf(state); r.step.key != key {
		r.step = step{key: key, startedAt: now, show: r.showTime(state), movedAt: map[string]time.Time{}, botMoves: map[string]int{}}
	}

	r.noteResults(state.Card, now)

	var nextID string
	var nextDue, humanDue time.Time
	for _, id := range r.game.Pending() {
		due := r.dueAt(id)
		if nextID == "" || due.Before(nextDue) {
			nextID, nextDue = id, due
		}
		if r.seats[id] != nil && (humanDue.IsZero() || due.Before(humanDue)) {
			humanDue = due
		}
	}
	if nextID == "" {
		return
	}
	if !humanDue.IsZero() {
		r.game.SetDeadline(humanDue.UnixMilli())
	}
	r.arm(&r.turn, nextDue.Sub(now), func() { r.moveFor(nextID) })
}

// dueAt gives a connected human their full time. One who leaves gets a grace period, once, and is then played for at the
// pace of a bot until they return, so an empty chair does not slow the table for the rest of the game.
func (r *Room) dueAt(id string) time.Time {
	s := r.seats[id]
	if s == nil {
		return r.autoDue(id)
	}
	due := r.step.startedAt.Add(r.turnTime())
	if moved, ok := r.step.movedAt[id]; ok {
		due = moved.Add(min(r.timings.Turn, r.timings.Absent)) // they have already used up their time once this step
	}
	if read := r.readDue(id); read.After(due) {
		due = read
	}
	if s.client != nil {
		return due
	}
	absentDue := r.autoDue(id)
	if grace := s.leftAt.Add(r.timings.Absent); grace.After(absentDue) {
		absentDue = grace
	}
	if absentDue.Before(due) {
		return absentDue
	}
	return due
}

// turnTime is how long a connected human has. Seats are never added during a game, so it cannot shrink while somebody is thinking.
func (r *Room) turnTime() time.Duration {
	if len(r.seats) == 1 {
		return r.timings.TurnAlone
	}
	return r.timings.Turn
}

// moveFor plays for a bot, or for a human who has run out of time.
func (r *Room) moveFor(id string) {
	r.step.movedAt[id] = time.Now()
	isBot := r.seats[id] == nil
	if isBot && r.step.botMoves[id] < maxBotMoves {
		r.step.botMoves[id]++
		action := r.game.BotAction(id)
		err := r.game.Apply(id, action)
		if err == nil {
			r.commit()
			return
		}
		slog.Error("bot move refused", "action", action.Type, "error", err)
	}
	action := r.game.IdleAction(id)
	if err := r.game.Apply(id, action); err != nil {
		slog.Error("idle move refused", "action", action.Type, "error", err)
	}
	r.commit()
}
