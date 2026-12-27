// Package server is the HTTP and WebSocket front door to the rooms.
package server

import (
	"context"
	"io"
	"net/http"
	"sync"

	"github.com/coder/websocket"

	"github.com/sir-flynn/to-good-wealth/backend/internal/address"
	"github.com/sir-flynn/to-good-wealth/backend/internal/originkey"
	"github.com/sir-flynn/to-good-wealth/backend/internal/room"
)

const healthPath = "/healthz"

type Server struct {
	config   Config
	limits   Limits
	rooms    *room.Manager
	visitors *visitors
	tally    *tally
	handler  http.Handler

	mu       sync.Mutex
	conns    map[*conn]struct{}
	stopping bool
	running  sync.WaitGroup
}

func New(config Config, limits Limits, rooms *room.Manager) (*Server, error) {
	s := &Server{
		config:   config,
		limits:   limits,
		rooms:    rooms,
		visitors: newVisitors(limits),
		tally:    newTally(),
		conns:    map[*conn]struct{}{},
	}
	mux := http.NewServeMux()
	mux.HandleFunc("GET /ws", s.serveWebSocket)
	mux.HandleFunc("GET "+healthPath, func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Cache-Control", "no-store")
		_, _ = io.WriteString(w, "ok\n")
	})
	if config.StaticDir != "" {
		files, err := staticHandler(config.StaticDir)
		if err != nil {
			return nil, err
		}
		mux.Handle("GET /", files)
	}
	s.handler = securityHeaders(originkey.Require(config.OriginKeys, mux))
	return s, nil
}

func (s *Server) ServeHTTP(w http.ResponseWriter, r *http.Request) { s.handler.ServeHTTP(w, r) }

func (s *Server) serveWebSocket(w http.ResponseWriter, r *http.Request) {
	from := address.Of(r, s.config.TrustedProxies)
	if refusal := s.visitors.connect(from); refusal != "" {
		s.tally.refused(refusal)
		http.Error(w, "Too many connections", http.StatusTooManyRequests)
		return
	}
	defer s.visitors.disconnect(from)

	ws, err := websocket.Accept(w, r, &websocket.AcceptOptions{
		OriginPatterns:  s.config.AllowedOrigins,
		CompressionMode: websocket.CompressionNoContextTakeover,
	})
	if err != nil {
		return // Accept has already answered
	}
	c := newConn(s, ws, from)
	if !s.track(c) {
		_ = ws.Close(websocket.StatusServiceRestart, "restarting")
		return
	}
	defer s.untrack(c)
	c.run()
}

func (s *Server) track(c *conn) bool {
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.stopping {
		return false
	}
	s.conns[c] = struct{}{}
	s.running.Add(1)
	return true
}

func (s *Server) untrack(c *conn) {
	s.mu.Lock()
	defer s.mu.Unlock()
	delete(s.conns, c)
	s.running.Done()
}

// Shutdown says goodbye to every WebSocket, which http.Server.Shutdown leaves alone, then closes the rooms.
func (s *Server) Shutdown(ctx context.Context) {
	s.mu.Lock()
	s.stopping = true
	for c := range s.conns {
		c.stop(websocket.StatusServiceRestart, "restarting")
	}
	s.mu.Unlock()

	done := make(chan struct{})
	go func() {
		s.running.Wait()
		close(done)
	}()
	select {
	case <-done:
	case <-ctx.Done():
	}
	s.rooms.Close()
}
