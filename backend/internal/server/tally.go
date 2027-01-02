package server

import (
	"context"
	"log/slog"
	"maps"
	"sync"
	"time"
)

const reportEvery = time.Minute

// tally counts what was turned away, by kind only: nothing in the logs identifies a player or a room.
type tally struct {
	mu       sync.Mutex
	refusals map[string]int
}

func newTally() *tally { return &tally{refusals: map[string]int{}} }

func (t *tally) refused(kind string) {
	t.mu.Lock()
	defer t.mu.Unlock()
	t.refusals[kind]++
}

// take empties the tally.
func (t *tally) take() map[string]int {
	t.mu.Lock()
	defer t.mu.Unlock()
	taken := maps.Clone(t.refusals)
	clear(t.refusals)
	return taken
}

// report logs how busy the server is at once and then every minute, until the context ends. A quiet minute is logged too,
// because a release goes by the latest line to tell whether anybody is playing.
func (s *Server) report(ctx context.Context) {
	tick := time.NewTicker(reportEvery)
	defer tick.Stop()
	s.logActivity()
	for {
		select {
		case <-ctx.Done():
			return
		case <-tick.C:
			s.logActivity()
		}
	}
}

func (s *Server) logActivity() {
	if heard := s.rooms.TakeHeard(); heard.Turns > 0 || len(heard.Answers) > 0 { // before the line that a release looks for last
		slog.Info("what the tables taught us", "turns", heard.Turns, "seconds", heard.Seconds, "answers", heard.Answers)
	}
	rooms, conns, refusals := s.rooms.Open(), s.visitors.count(), s.tally.take()
	slog.Info("activity", "rooms", rooms, "connections", conns, "refusals", refusals)
	if refusals["server_full"] > 0 {
		slog.Warn("players turned away: every room is taken", "times", refusals["server_full"])
	}
	if refusals[refusedFull] > 0 {
		slog.Warn("players turned away: too many connections", "times", refusals[refusedFull])
	}
}
