package room

// idleTurns is how many turns in a row somebody's clock may run out in before the table stops waiting for them.
const idleTurns = 2

// Here is somebody pressing something that is no move, which is enough to show that they are back.
func (s *Session) Here() error {
	return s.withSeat(func(held *seat) error {
		if s.room.stirred(s.playerID, held) {
			s.room.touch()
			s.room.commit()
		}
		return nil
	})
}

// noteIdle counts a turn in which somebody at the table let their clock run out, however many of its steps they did it on. Nobody's
// clock runs while they are played for.
func (r *Room) noteIdle(id string) {
	s, turn := r.seats[id], r.step.key.turnNo
	if s == nil || s.client == nil || r.resting(id) || s.idle > 0 && s.idleOn == turn {
		return
	}
	s.idle, s.idleOn = s.idle+1, turn
}

func (s *seat) stir() { s.idle, s.idleOn, s.quiet = 0, 0, false }

// stirred notes that a player pressed something, and reports whether the table has to be told that they are back. If they were being
// played for, they have all their time from now, even on a step that has already been moved on for them.
func (r *Room) stirred(id string, s *seat) (back bool) {
	back, playedFor := s.idles(), r.sitsStill(id)
	s.stir()
	if playedFor {
		r.game.SetStill(id, false) // before the move that the press may be, or a roll would take away the news of what they missed
		delete(r.step.movedAt, id)
		if r.step.backAt != nil {
			r.step.backAt[id] = r.clock()
		}
	}
	return back
}

// sitsStill tells whether somebody at the table is played for because they do not move. That only happens while it spares somebody
// else a wait, or two people who had gone to make tea would come back to a game that had finished without them.
func (r *Room) sitsStill(id string) bool {
	if s := r.seats[id]; s == nil || !s.idles() || r.resting(id) {
		return false
	}
	for other, s := range r.seats {
		if other != id && s.client != nil && !s.idles() && !r.resting(other) {
			return true
		}
	}
	return false
}

func (s *seat) idles() bool { return s.client != nil && s.idle >= idleTurns }

// watchStill keeps what everybody is told about it up to date. The log says it once, until they press something.
func (r *Room) watchStill() {
	for id, s := range r.seats {
		still := r.sitsStill(id)
		r.game.SetStill(id, still)
		if still && !s.quiet {
			s.quiet = true
			r.game.SayStill(id)
		}
	}
}
