package room

import (
	"sync"
	"time"

	"github.com/sir-flynn/to-good-wealth/backend/internal/game"
)

// paceRounds is how many rounds a table plays before its own pace says more than the guess in the lobby.
const paceRounds = 5

// stopwatch times a table's turns and rounds. It stands still during a pause and while nobody is here.
type stopwatch struct {
	ran     time.Duration // since the game began
	seen    time.Time     // when that was last brought up to date
	running bool

	turnNo   int
	turnFrom time.Duration
	theirs   bool // a person has had this turn to themselves so far, and nobody has moved for them

	round     int
	roundFrom time.Duration // when the first whole round began
	rounds    int           // since then
}

// lookAtClock is called after every change. A turn counts once it is over, if whoever had it was there all the way through.
func (r *Room) lookAtClock(state *game.State) {
	now, w := time.Now(), &r.watch
	if !underWay(state) || state.Encore != nil || state.TurnNo < w.turnNo {
		r.watch = stopwatch{}
		return
	}
	if w.running {
		w.ran += now.Sub(w.seen)
	}
	w.seen, w.running = now, r.occupied && !r.paused()

	holder := r.seats[state.TurnID]
	here := holder != nil && holder.client != nil
	if state.TurnNo != w.turnNo {
		if w.theirs {
			r.manager.heard.turn(w.ran - w.turnFrom)
		}
		w.turnNo, w.turnFrom, w.theirs = state.TurnNo, w.ran, true
	}
	w.theirs = w.theirs && here

	if round := state.Race.Round; round != w.round {
		if w.round == 0 {
			w.roundFrom = w.ran
		} else {
			w.rounds++
		}
		w.round = round
		if w.rounds >= paceRounds {
			r.game.SetPace(int((w.ran - w.roundFrom).Seconds()) / w.rounds)
		}
	}
}

// Heard is what the server has learnt from the games on it since it was last asked. It is only ever numbers: nothing says whose.
type Heard struct {
	Turns   int            // taken by people who were there for all of them
	Seconds int            // that those took together
	Answers map[string]int // to the questions after a game, each as "question:answer"
}

type hearsay struct {
	mu    sync.Mutex
	turns int
	took  time.Duration
	said  map[string]int
}

func (h *hearsay) turn(took time.Duration) {
	h.mu.Lock()
	defer h.mu.Unlock()
	h.turns++
	h.took += took
}

func (h *hearsay) answer(what string) {
	h.mu.Lock()
	defer h.mu.Unlock()
	if h.said == nil {
		h.said = map[string]int{}
	}
	h.said[what]++
}

// TakeHeard empties it.
func (m *Manager) TakeHeard() Heard {
	h := &m.heard
	h.mu.Lock()
	defer h.mu.Unlock()
	taken := Heard{Turns: h.turns, Seconds: int(h.took.Seconds()), Answers: h.said}
	h.turns, h.took, h.said = 0, 0, nil
	return taken
}
