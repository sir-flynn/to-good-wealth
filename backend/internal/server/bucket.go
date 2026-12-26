package server

import "time"

// bucket is a token bucket. The zero value starts full.
type bucket struct {
	spent float64
	last  time.Time
}

func (b *bucket) take(now time.Time, burst, perSecond float64) bool {
	b.spent = max(0, b.spent-now.Sub(b.last).Seconds()*perSecond)
	b.last = now
	if b.spent+1 > burst {
		return false
	}
	b.spent++
	return true
}
