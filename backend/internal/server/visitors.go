package server

import (
	"sync"
	"time"
)

const (
	sweepEvery  = time.Minute
	forgetAfter = 15 * time.Minute // long enough for every bucket to refill
)

// Refusals that are named in the logs only.
const (
	refusedFull    = "connections_full"
	refusedAddress = "connections_per_address"
	refusedRooms   = "rooms_per_address"
)

type visitor struct {
	allowance int // how many addresses' worth of the limits it has
	conns     int
	rooms     map[*claim]struct{} // for those it created that are still open
	creates   bucket
	entries   bucket
	messages  bucket
	seen      time.Time
}

func (v *visitor) mayEnter(now time.Time, limits Limits, creating bool) bool {
	share := float64(v.allowance)
	if !v.entries.take(now, limits.EntryBurst*share, limits.EntriesPerS*share) {
		return false
	}
	return !creating || v.creates.take(now, limits.CreateBurst*share, limits.CreatesPerS*share)
}

// visitors keeps the limits for each address, and for each site of many addresses.
type visitors struct {
	limits Limits

	mu        sync.Mutex
	known     map[string]*visitor // by address and by site, whose prefixes differ in length
	total     int
	lastSweep time.Time
}

func newVisitors(limits Limits) *visitors {
	return &visitors{limits: limits, known: map[string]*visitor{}, lastSweep: time.Now()}
}

// count is how many connections are open.
func (v *visitors) count() int {
	v.mu.Lock()
	defer v.mu.Unlock()
	return v.total
}

// connect admits a connection, or says why not.
func (v *visitors) connect(from origin) string {
	v.mu.Lock()
	defer v.mu.Unlock()
	now := time.Now()
	v.sweep(now)
	if v.total >= v.limits.MaxConns {
		return refusedFull
	}
	parties := v.parties(from)
	for _, who := range parties {
		who.seen = now
		if who.conns >= v.limits.ConnsPerIP*who.allowance {
			return refusedAddress
		}
	}
	for _, who := range parties {
		who.conns++
	}
	v.total++
	return ""
}

func (v *visitors) disconnect(from origin) {
	v.mu.Lock()
	defer v.mu.Unlock()
	for _, who := range v.parties(from) {
		who.conns--
		who.seen = time.Now()
	}
	v.total--
}

// mayEnter charges a connected visitor for one attempt to create, join or rejoin.
func (v *visitors) mayEnter(from origin, creating bool) bool {
	v.mu.Lock()
	defer v.mu.Unlock()
	now := time.Now()
	for _, who := range v.parties(from) {
		if !who.mayEnter(now, v.limits, creating) {
			return false
		}
	}
	return true
}

// maySend charges a visitor for one message.
func (v *visitors) maySend(from origin) bool {
	v.mu.Lock()
	defer v.mu.Unlock()
	now := time.Now()
	for _, who := range v.parties(from) {
		share := float64(who.allowance)
		if !who.messages.take(now, v.limits.AddressBurst*share, v.limits.AddressPerS*share) {
			return false
		}
	}
	return true
}

// parties are the address and, if it belongs to one, the site: everyone whose limits a visitor counts towards.
func (v *visitors) parties(from origin) []*visitor {
	parties := []*visitor{v.party(from.address, 1)}
	if from.site != "" {
		parties = append(parties, v.party(from.site, siteFactor))
	}
	return parties
}

func (v *visitors) party(key string, allowance int) *visitor {
	who := v.known[key]
	if who == nil {
		who = &visitor{allowance: allowance, rooms: map[*claim]struct{}{}}
		v.known[key] = who
	}
	return who
}

func (v *visitors) sweep(now time.Time) {
	if now.Sub(v.lastSweep) < sweepEvery {
		return
	}
	v.lastSweep = now
	for key, who := range v.known {
		if who.conns == 0 && len(who.rooms) == 0 && now.Sub(who.seen) > forgetAfter {
			delete(v.known, key)
		}
	}
}
