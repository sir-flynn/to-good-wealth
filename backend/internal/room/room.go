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
	away   time.Duration // this game, while others were waiting at the table
	gone   alarm
	asleep bool     // they said so, and nobody waits for them
	idle   int      // turns in which their clock has run out since they last pressed anything
	idleOn int      // the latest of those
	quiet  bool     // the table has been told that they are sitting still
	told   []string // the questions they have answered since the game ended
	// When a pause they asked for was last turned down.
	refused time.Time
}

// Room guards one game. Every field below mu is only touched through locked.
type Room struct {
	code    string
	timings Timings
	onClose func()
	manager *Manager

	mu       sync.Mutex
	closed   bool
	game     *game.Game
	seats    map[string]*seat
	lastID   int
	step     step
	watched  int // the last roll the table has been given time to watch
	turn     alarm
	empty    alarm
	idle     alarm
	pausing  alarm // ends a pause, or the asking for one
	pausedAt time.Time
	shown    pacer
	later    alarm // shows what was held back
	finale   alarm // stops waiting for whoever is still being shown the end
	asking   alarm // plays on after it, without whoever has not answered
	occupied bool
	watch    stopwatch

	// Readable without the lock, so that rooms can be compared.
	emptySince atomic.Int64 // when the last person disconnected, in unix milliseconds; 0 while anybody is here
	onPause    atomic.Bool
	playing    atomic.Bool // between the lobby and the end of the game
}

func newRoom(m *Manager, code string, onClose func()) *Room {
	g := game.New(code, newGameRand())
	g.VaryWords(newGameRand())
	g.GiveHonours(newGameRand())
	g.GiveDinners(newGameRand())
	return &Room{
		manager: m,
		code:    code,
		timings: m.timings,
		onClose: onClose,
		game:    g,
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
	state := r.game.State()
	r.watchEnding()
	r.watchPause(state)
	r.watchSeats(state)
	r.watchStill()
	r.scheduleTurn(state)
	r.lookAtClock(state)
	r.show()
}

type choices struct {
	dream, piece, colour string
	ready                bool
}

func (r *Room) choicesOf(playerID string) choices {
	players := r.game.State().Players
	if i := slices.IndexFunc(players, func(p *game.Player) bool { return p.ID == playerID }); i >= 0 {
		return choices{players[i].DreamID, players[i].Piece, players[i].Colour, players[i].Ready}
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
	r.pausing.disarm()
	r.later.disarm()
	r.finale.disarm()
	r.asking.disarm()
	for _, s := range r.seats {
		s.gone.disarm()
		if s.client != nil {
			s.client.Drop(DropRoomClosed)
		}
	}
	r.onClose()
}
