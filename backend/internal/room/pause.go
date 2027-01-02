package room

import (
	"slices"
	"time"

	"github.com/sir-flynn/to-good-wealth/backend/internal/game"
)

func underWay(state *game.State) bool { return state.Phase != "lobby" && state.Phase != "over" }

func (r *Room) paused() bool {
	pause := r.game.State().Pause
	return pause != nil && pause.On
}

// clock is the time as the game counts it, which stands still during a pause.
func (r *Room) clock() time.Time {
	if r.paused() {
		return r.pausedAt
	}
	return time.Now()
}

// Pause asks the table for a pause. Where somebody has already asked, it agrees, so two people asking at once both get one.
func (s *Session) Pause() error {
	return s.withPause(func(held *seat, pause *game.Pause) error {
		if pause != nil {
			s.room.agree(s.playerID)
			return nil
		}
		if time.Since(held.refused) < s.room.timings.PauseAgain {
			return errAskedNow
		}
		until := time.Now().Add(s.room.timings.PauseAsk)
		s.room.game.SetPause(&game.Pause{ByID: s.playerID, Agreed: []string{s.playerID}, Until: until.UnixMilli()})
		s.room.arm(&s.room.pausing, s.room.timings.PauseAsk, func() {
			s.room.callOff("Nobody else agreed to a pause in time.")
			s.room.commit()
		})
		return nil
	})
}

// AgreePause does nothing once the question has gone, so that agreeing too late does not ask it again.
func (s *Session) AgreePause() error {
	return s.withPause(func(_ *seat, pause *game.Pause) error {
		if pause != nil {
			s.room.agree(s.playerID)
		}
		return nil
	})
}

// Resume ends a pause, or says no to one that is being asked for. Anybody may, whoever asked for it.
func (s *Session) Resume() error {
	return s.withPause(func(_ *seat, pause *game.Pause) error {
		switch {
		case pause == nil: // somebody else was quicker
		case pause.On:
			s.room.thaw()
		case pause.ByID == s.playerID:
			s.room.callOff("")
		default:
			s.room.callOff(s.room.nameOf(s.playerID) + " would rather play on.")
		}
		return nil
	})
}

func (s *Session) withPause(fn func(*seat, *game.Pause) error) error {
	return s.change(func() error {
		state := s.room.game.State()
		if !underWay(state) {
			return errNoGame
		}
		return fn(s.room.seats[s.playerID], state.Pause)
	})
}

func (r *Room) nameOf(id string) string {
	players := r.game.State().Players
	if i := slices.IndexFunc(players, func(p *game.Player) bool { return p.ID == id }); i >= 0 {
		return players[i].Name
	}
	return "Somebody"
}

func (r *Room) agree(id string) {
	if pause := r.game.State().Pause; !slices.Contains(pause.Agreed, id) {
		pause.Agreed = append(pause.Agreed, id)
	}
}

// watchPause starts a pause once everybody who is here has agreed to it. Bots have no say, and nor has anybody who has lost their
// connection. The question goes with whoever asked it, if they leave for good, and with the game.
func (r *Room) watchPause(state *game.State) {
	pause := state.Pause
	switch {
	case pause == nil:
	case !underWay(state), !pause.On && r.seats[pause.ByID] == nil:
		r.pausing.disarm()
		r.game.SetPause(nil)
	case !pause.On && r.hasCompany() && r.everybodyHereIn(pause.Agreed):
		r.freeze(pause)
	}
}

func (r *Room) everybodyHereIn(agreed []string) bool {
	for id, s := range r.seats {
		if s.client != nil && !slices.Contains(agreed, id) {
			return false
		}
	}
	return true
}

func (r *Room) freeze(pause *game.Pause) {
	r.pausedAt = time.Now()
	pause.On, pause.Until = true, r.pausedAt.Add(r.timings.PauseMost).UnixMilli()
	r.arm(&r.pausing, r.timings.PauseMost, func() {
		r.thaw()
		r.touch() // the table has had no chance to do anything
		r.commit()
	})
}

// thaw carries on where the pause began: whatever was being waited for has as long left as it had then.
func (r *Room) thaw() {
	stood := time.Since(r.pausedAt)
	r.step.startedAt = r.step.startedAt.Add(stood)
	r.step.resultAt = r.step.resultAt.Add(stood)
	for id, moved := range r.step.movedAt {
		r.step.movedAt[id] = moved.Add(stood)
	}
	for id, back := range r.step.backAt {
		r.step.backAt[id] = back.Add(stood)
	}
	for _, s := range r.seats {
		if s.client == nil {
			s.leftAt = s.leftAt.Add(stood)
		}
	}
	r.pausing.disarm()
	r.game.SetPause(nil)
}

// callOff takes back the question, tells whoever asked it why, and keeps them from asking again at once.
func (r *Room) callOff(why string) {
	asker := r.seats[r.game.State().Pause.ByID]
	r.pausing.disarm()
	r.game.SetPause(nil)
	if asker == nil {
		return
	}
	asker.refused = time.Now()
	if asker.client != nil && why != "" {
		asker.client.Send(encode(warningMessage{"error", "not_allowed", why}))
	}
}
