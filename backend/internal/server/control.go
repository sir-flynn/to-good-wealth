package server

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log/slog"
	"net"
	"net/http"
	"time"

	"github.com/sir-flynn/to-good-wealth/backend/internal/room"
)

const (
	controlBytes = 16 << 10
	moveWithin   = 2 * time.Second // a table waits this long for the newer release to take it in
)

// ServeControl answers the machine's own scripts and the other slot, on an address nobody else can reach:
//
//	GET  /activity                 how many rooms and connections are open
//	POST /retire {"to": address}   from now on, tables that play again go to the server with this control address
//	POST /warn   {"message": ...}  show everybody a message
//	POST /tables {"guests": [...]} take in a table from the other slot
func (s *Server) ServeControl(ctx context.Context, listener net.Listener) {
	web := &http.Server{Handler: s.control(), ReadTimeout: 5 * time.Second, WriteTimeout: 10 * time.Second}
	context.AfterFunc(ctx, func() { _ = web.Close() })
	if err := web.Serve(listener); !errors.Is(err, http.ErrServerClosed) {
		slog.Error("the control address stopped answering", "error", err)
	}
}

func (s *Server) control() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /activity", func(w http.ResponseWriter, _ *http.Request) {
		answer(w, map[string]int{"rooms": s.rooms.Open(), "connections": s.visitors.count()})
	})
	mux.HandleFunc("POST /retire", func(w http.ResponseWriter, r *http.Request) {
		var to struct{ To string }
		if !readControl(w, r, &to) {
			return
		}
		if err := checkControl(to.To); err != nil || to.To == "" {
			http.Error(w, "to must be the other slot's control address", http.StatusBadRequest)
			return
		}
		s.rooms.Retire(hostAt(to.To))
		slog.Info("a newer release has taken over")
		w.WriteHeader(http.StatusNoContent)
	})
	mux.HandleFunc("POST /warn", func(w http.ResponseWriter, r *http.Request) {
		var warning struct{ Message string }
		if !readControl(w, r, &warning) {
			return
		}
		s.rooms.Warn(warning.Message)
		w.WriteHeader(http.StatusNoContent)
	})
	mux.HandleFunc("POST /tables", func(w http.ResponseWriter, r *http.Request) {
		var table tableMessage
		if !readControl(w, r, &table) {
			return
		}
		booking, err := s.rooms.TakeIn(table.Guests)
		if err != nil {
			http.Error(w, err.Error(), http.StatusConflict)
			return
		}
		answer(w, booking)
	})
	return mux
}

type tableMessage struct {
	Guests []room.Guest `json:"guests"`
}

func readControl(w http.ResponseWriter, r *http.Request, into any) bool {
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, controlBytes)).Decode(into); err != nil {
		http.Error(w, "that is not the JSON expected here", http.StatusBadRequest)
		return false
	}
	return true
}

func answer(w http.ResponseWriter, body any) {
	w.Header().Set("Content-Type", "application/json")
	_ = json.NewEncoder(w).Encode(body)
}

// hostAt books tables in with the server at a control address.
func hostAt(address string) room.Host {
	client := &http.Client{Timeout: moveWithin}
	return func(guests []room.Guest) (booking room.Booking, err error) {
		body, err := json.Marshal(tableMessage{guests})
		if err != nil {
			return booking, err
		}
		response, err := client.Post("http://"+address+"/tables", "application/json", bytes.NewReader(body))
		if err != nil {
			return booking, err
		}
		defer response.Body.Close()
		data, err := io.ReadAll(io.LimitReader(response.Body, controlBytes))
		if err != nil {
			return booking, err
		}
		if response.StatusCode != http.StatusOK {
			return booking, fmt.Errorf("%s: %s", response.Status, bytes.TrimSpace(data))
		}
		return booking, json.Unmarshal(data, &booking)
	}
}
