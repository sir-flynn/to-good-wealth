package game

import "time"

// timing is how long the board takes to play out a move. frontend/src/scene/timing.ts animates from the same file, so the
// server always knows when a piece has arrived.
type timing struct {
	DiceMs    int `json:"diceMs"`
	StepMs    int `json:"stepMs"`
	WalkMaxMs int `json:"walkMaxMs"`
	CrossMs   int `json:"crossMs"`
}

func milliseconds(n int) time.Duration { return time.Duration(n) * time.Millisecond }

// TravelTime runs from the throw of the dice to the piece standing on its new space.
func (r *Roll) TravelTime() time.Duration {
	size := innerSize
	if r.Ring == ringOuter {
		size = outerSize
	}
	t := content().timing
	steps := (r.To - r.From + size) % size
	return milliseconds(t.DiceMs + min(steps*t.StepMs, t.WalkMaxMs))
}

// CrossingTime is how long a piece takes to move out to The Good Life.
func CrossingTime() time.Duration { return milliseconds(content().timing.CrossMs) }
