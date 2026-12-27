// Package room runs live games: who sits where, whose clock is ticking and who gets told what.
package room

import (
	"log/slog"
	"runtime/debug"
	"slices"
	"sync"
	"sync/atomic"
	"time"

	"github.com/sir-flynn/to-good-wealth/backend/internal/game"
)

// seat is a human's place at the table. It outlives their connection; client is nil while they are away.
type seat struct {
	token  string
	client Client
	leftAt time.Time
	gone   alarm
}

// Room guards one game. Every field below mu is only touched through locked.
type Room struct {
	code    string
	timings Timings
	onClose func()
	next    func() Host // gives nil while this release is the current one

	mu       sync.Mutex
	closed   bool
	game     *game.Game
	seats    map[string]*seat
	moved    map[string][]byte // once the table has gone to a newer release: what to tell each seat that has not heard
	lastID   int
	step     step
	watched  int // the last roll the table has been given time to watch
	turn     alarm
	empty    alarm
	idle     alarm
	shown    pacer
	later    alarm // shows what was held back
	occupied bool

	// Readable without the lock, so that rooms can be compared.
	emptySince atomic.Int64 // when the last person disconnected, in unix milliseconds; 0 while anybody is here
	playing    atomic.Bool  // between the lobby and the end of the game
}

func newRoom(code string, timings Timings, onClose func()) *Room {
	return &Room{
		code:    code,
		timings: timings,
		onClose: onClose,
		game:    game.New(code, newGameRand()),
		seats:   map[string]*seat{},
	}
}

// locked runs fn with the room locked. A panic closes this room only, so one broken game cannot take down the rest.
func (r *Room) locked(fn func() error) (err error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	if r.closed {
		return errNoRoom
	}
	defer func() {
		if cause := recover(); cause != nil {
			slog.Error("room closed after a panic", "cause", cause, "stack", string(debug.Stack()))
			r.close()
			err = errNoRoom
		}
	}()
	return fn()
}

// commit follows every change: it resets the clocks and shows everyone the new state.
func (r *Room) commit() {
	if r.moved != nil {
		return // nothing here matters any more
	}
	state := r.game.State()
	r.watchSeats(state)
	r.scheduleTurn(state)
	r.show()
}

type choices struct{ dream, piece, colour string }

func (r *Room) choicesOf(playerID string) choices {
	players := r.game.State().Players
	if i := slices.IndexFunc(players, func(p *game.Player) bool { return p.ID == playerID }); i >= 0 {
		return choices{players[i].DreamID, players[i].Piece, players[i].Colour}
	}
	return choices{}
}

// shut closes the room from outside the lock.
func (r *Room) shut() {
	_ = r.locked(func() error {
		r.close()
		return nil
	})
}

func (r *Room) close() {
	if r.closed {
		return
	}
	r.closed = true
	r.turn.disarm()
	r.empty.disarm()
	r.idle.disarm()
	r.later.disarm()
	for _, s := range r.seats {
		s.gone.disarm()
		if s.client != nil {
			s.client.Drop(DropRoomClosed)
		}
	}
	r.onClose()
}
