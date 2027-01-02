package room

import (
	"slices"
	"time"

	"github.com/sir-flynn/to-good-wealth/backend/internal/game"
)

// watchEnding gives everybody their time to be shown how the game ended, and then to say whether they will play on. Neither can hold up
// the table for longer than that, and with no time set for them neither does at all.
func (r *Room) watchEnding() {
	r.limit(&r.finale, r.game.Watching(), r.timings.Finale, r.game.StopWatching)
	r.limit(&r.asking, r.game.Asking(), r.timings.CarryOn, r.game.StopAsking)
}

// limit ends something that has gone on for long enough. The time runs from when it began, whatever else happens meanwhile.
func (r *Room) limit(a *alarm, on bool, after time.Duration, end func()) {
	switch {
	case !on:
		a.disarm()
	case after == 0:
		end()
	case !a.armed:
		r.arm(a, after, func() {
			end()
			r.commit()
		})
	}
}

// resting tells whether somebody has sat out while the rest play on after the end, and so is played for at the pace of a bot.
func (r *Room) resting(id string) bool {
	return slices.ContainsFunc(r.game.State().Players, func(p *game.Player) bool { return p.ID == id && p.Resting })
}
