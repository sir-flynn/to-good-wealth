package room

import "time"

// pacer lets a few updates out at once, then holds a room to a steady rate. The zero value starts full.
type pacer struct {
	spent float64
	last  time.Time
}

// wait is how long the next update must be held back, or 0 if it may go now, which counts it as sent.
func (p *pacer) wait(now time.Time, burst int, every time.Duration) time.Duration {
	if every <= 0 {
		return 0
	}
	p.spent = max(0, p.spent-float64(now.Sub(p.last))/float64(every))
	p.last = now
	if over := p.spent + 1 - float64(burst); over > 0 {
		return max(time.Millisecond, time.Duration(over*float64(every)))
	}
	p.spent++
	return 0
}

// show sends everyone the state, and each of them whatever only they may see. Each update goes to the whole table, so a player who changes things very quickly has
// their changes combined: the table always ends up with the latest state, but not with every one on the way.
func (r *Room) show() {
	if r.later.armed {
		return
	}
	if wait := r.shown.wait(time.Now(), r.timings.ShowBurst, r.timings.ShowEvery); wait > 0 {
		r.arm(&r.later, wait, r.show)
		return
	}
	shared := encode(stateMessage{Type: "state", State: r.game.Public()})
	for id, s := range r.seats {
		if s.client != nil {
			s.client.SendState(shared, encodeMine(r.game.Private(id)))
		}
	}
}
