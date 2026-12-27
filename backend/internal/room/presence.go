package room

import (
	"slices"
	"time"

	"github.com/sir-flynn/to-good-wealth/backend/internal/game"
)

func (r *Room) hasCompany() bool {
	for _, s := range r.seats {
		if s.client != nil {
			return true
		}
	}
	return false
}

// watchSeats pauses an empty room, wakes it when somebody returns, and frees lobby seats left empty too long.
// Seats are safe while the room is paused, so a host can leave the page to share the code.
func (r *Room) watchSeats(state *game.State) {
	occupied := r.hasCompany()
	if occupied && !r.occupied {
		r.empty.disarm()
		r.step = step{}
		r.restartGrace()
	}
	if !occupied && !r.empty.armed {
		r.arm(&r.empty, r.timings.Empty, r.close)
	}
	r.occupied = occupied
	r.playing.Store(state.Phase != "lobby" && state.Phase != "over")
	if occupied {
		r.emptySince.Store(0)
	} else {
		r.emptySince.CompareAndSwap(0, time.Now().UnixMilli())
	}

	for id, s := range r.seats {
		if state.Phase == "lobby" {
			s.away = 0
		}
		waiting := occupied && s.client == nil && state.Phase == "lobby"
		if waiting && !s.gone.armed {
			r.arm(&s.gone, r.timings.LobbyGone, func() { r.removeHuman(id) })
		}
		if !waiting && s.gone.armed {
			s.gone.disarm()
		}
	}
}

// restartGrace gives everyone still missing the full wait again, since the whole table was away.
func (r *Room) restartGrace() {
	for _, s := range r.seats {
		if s.client == nil {
			s.leftAt = time.Now()
		}
	}
}

// touch notes that a human did something, which puts off closing the room as forgotten.
func (r *Room) touch() { r.arm(&r.idle, r.timings.Idle, r.close) }

func (r *Room) removeHuman(id string) {
	r.seats[id].gone.disarm()
	delete(r.seats, id)
	if len(r.seats) == 0 {
		r.close()
		return
	}
	r.game.RemovePlayer(id)
	r.commit()
}

// patience is how long the table waits for somebody who has just dropped. A single drop is worth waiting for, but a connection that
// comes and goes must not hold everybody up each time.
func (r *Room) patience(s *seat) time.Duration {
	return max(r.timings.AbsentAgain, r.timings.Absent-s.away)
}

// attach connects a client to a seat, replacing whatever held it before.
func (r *Room) attach(id string, s *seat, client Client) {
	if s.client != nil {
		s.client.Drop(DropReplaced)
	} else if r.occupied && r.playing.Load() {
		s.away += time.Since(s.leftAt)
	}
	s.client = client
	r.touch()
	r.game.SetConnected(id, true)
	client.Send(encode(joinedMessage{"joined", r.code, id, s.token}))
	r.commit()
}

func (r *Room) detach(id string, s *seat) {
	s.client = nil
	s.leftAt = time.Now()
	r.game.SetConnected(id, false)
	r.commit()
}

// evict takes a bot or a person out of the lobby, and tells a person that they were removed.
func (r *Room) evict(id string) error {
	if !slices.ContainsFunc(r.game.State().Players, func(p *game.Player) bool { return p.ID == id }) {
		return errNotHere
	}
	if s := r.seats[id]; s != nil {
		s.gone.disarm()
		if s.client != nil {
			s.client.Drop(DropRemoved)
		}
		delete(r.seats, id)
	}
	r.game.RemovePlayer(id)
	return nil
}
