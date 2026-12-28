package server

import (
	"time"

	"github.com/sir-flynn/to-good-wealth/backend/internal/address"
	"github.com/sir-flynn/to-good-wealth/backend/internal/room"
)

// claim is one open room's place in the limits of whoever created it.
type claim struct {
	visitors *visitors
	owners   []*visitor
	room     *room.Room // nil until it has opened
}

// claimRoom counts a new room towards a visitor. If they have too many open already it returns no claim, but the room of
// theirs that could be given up instead, if there is one. Rooms call release while locked, so never lock a room while
// holding mu.
func (v *visitors) claimRoom(from address.Origin) (*claim, *room.Room) {
	v.mu.Lock()
	defer v.mu.Unlock()
	owners := v.parties(from)
	for _, who := range owners {
		if len(who.rooms) >= v.limits.RoomsPerIP*who.allowance {
			return nil, who.longestAbandoned()
		}
	}
	c := &claim{visitors: v, owners: owners}
	for _, who := range owners {
		who.rooms[c] = struct{}{}
	}
	return c, nil
}

// longestAbandoned includes games under way: otherwise one person could start games against bots, disconnect, and shut out
// everybody who shares the address.
func (v *visitor) longestAbandoned() *room.Room {
	return room.LongestAbandoned(func(yield func(*room.Room) bool) {
		for c := range v.rooms {
			if c.room != nil && !yield(c.room) {
				return
			}
		}
	})
}

func (c *claim) opened(r *room.Room) {
	c.visitors.mu.Lock()
	defer c.visitors.mu.Unlock()
	c.room = r
}

// release may be called more than once.
func (c *claim) release() {
	c.visitors.mu.Lock()
	defer c.visitors.mu.Unlock()
	for _, who := range c.owners {
		delete(who.rooms, c)
		who.seen = time.Now()
	}
}
