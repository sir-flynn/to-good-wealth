package room

import "time"

// alarm is a restartable timer. Its callback runs with the room locked, and never after a disarm or re-arm,
// even when the old timer had already fired and was waiting for the lock.
type alarm struct {
	timer *time.Timer
	round uint64
	armed bool
}

func (r *Room) arm(a *alarm, after time.Duration, ring func()) {
	a.disarm()
	a.armed = true
	round := a.round
	a.timer = time.AfterFunc(after, func() {
		// A refusal only means the room closed first.
		_ = r.locked(func() error {
			if a.round == round {
				a.armed = false
				ring()
			}
			return nil
		})
	})
}

func (a *alarm) disarm() {
	a.round++
	a.armed = false
	if a.timer != nil {
		a.timer.Stop()
	}
}
