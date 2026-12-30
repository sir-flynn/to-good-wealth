package room

import (
	"iter"
	"time"
)

// emptyLongEnough leaves a host time to step out and share the code, even when space is short.
const emptyLongEnough = time.Minute

// pausedLongEnough is for a table that said it would be back. It cannot be the whole pause, or somebody could pause one empty game after
// another and shut out everybody who shares their address.
const pausedLongEnough = 5 * time.Minute

// LongestAbandoned finds the room to give up first, or nil if none has been empty long enough. It locks no room.
func LongestAbandoned(rooms iter.Seq[*Room]) *Room {
	var longest *Room
	for r := range rooms {
		if r.abandoned() && (longest == nil || r.emptySince.Load() < longest.emptySince.Load()) {
			longest = r
		}
	}
	return longest
}

// CloseIfAbandoned gives up a room, unless somebody has come back to it since it was chosen.
func (r *Room) CloseIfAbandoned() {
	_ = r.locked(func() error {
		if r.abandoned() {
			r.close()
		}
		return nil
	})
}

func (r *Room) abandoned() bool {
	since, enough := r.emptySince.Load(), emptyLongEnough
	if r.onPause.Load() {
		enough = pausedLongEnough
	}
	return since != 0 && time.Since(time.UnixMilli(since)) >= enough
}
