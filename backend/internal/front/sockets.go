package front

import (
	"bufio"
	"log/slog"
	"net"
	"net/http"
	"sync"
	"time"

	"github.com/sir-flynn/to-good-wealth/backend/internal/address"
)

// Limits are for both releases together: each game server counts only its own visitors, and a visitor could go to both.
type Limits struct {
	Sockets    int // at most, whoever they are from, so that a flood meets a refusal before the memory runs out
	PerAddress int
}

func DefaultLimits() Limits { return Limits{Sockets: 1500, PerAddress: 30} }

const reportEvery = time.Minute

// sockets counts the open ones.
type sockets struct {
	limits Limits

	mu       sync.Mutex
	total    int
	from     map[string]int // by address and by site, whose prefixes differ in length
	refused  int
	reported time.Time
}

func newSockets(limits Limits) *sockets { return &sockets{limits: limits, from: map[string]int{}} }

// admit gives the status to refuse with, or 0 to go ahead.
func (s *sockets) admit(from address.Origin) int {
	s.mu.Lock()
	defer s.mu.Unlock()
	status := 0
	if s.total >= s.limits.Sockets {
		status = http.StatusServiceUnavailable
	} else if s.from[from.Address] >= s.limits.PerAddress ||
		from.Site != "" && s.from[from.Site] >= s.limits.PerAddress*address.SiteFactor {
		status = http.StatusTooManyRequests
	}
	if status != 0 {
		s.refused++
		if now := time.Now(); now.Sub(s.reported) >= reportEvery {
			slog.Warn("front desk refused sockets", "times", s.refused, "open", s.total)
			s.refused, s.reported = 0, now
		}
		return status
	}
	s.total++
	s.from[from.Address]++
	if from.Site != "" {
		s.from[from.Site]++
	}
	return 0
}

func (s *sockets) leave(from address.Origin) {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.total--
	for _, key := range []string{from.Address, from.Site} {
		if key == "" {
			continue
		}
		if s.from[key]--; s.from[key] <= 0 {
			delete(s.from, key)
		}
	}
}

// letGo makes the proxy hang up on a visitor as soon as the game server has. Given a connection that can be closed one way
// at a time, it would close only its own half and wait for the visitor for ever.
type letGo struct{ http.ResponseWriter }

func (w letGo) Unwrap() http.ResponseWriter { return w.ResponseWriter }

func (w letGo) Hijack() (net.Conn, *bufio.ReadWriter, error) {
	conn, buffered, err := http.NewResponseController(w.ResponseWriter).Hijack()
	return struct{ net.Conn }{conn}, buffered, err
}
