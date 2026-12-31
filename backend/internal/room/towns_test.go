package room

import (
	"encoding/json"
	"strconv"
	"strings"
	"testing"
	"testing/synctest"
	"time"

	"github.com/sir-flynn/to-good-wealth/backend/internal/game"
)

// lastTold is the latest thing this page was sent, as it was sent.
func (c *fakeClient) lastTold() string {
	c.mu.Lock()
	defer c.mu.Unlock()
	return c.raw[len(c.raw)-1]
}

func TestATownSeedIsNeverNothingAndNeverTheSame(t *testing.T) {
	seen := map[uint32]bool{}
	for range 1_000 {
		seed := newTownSeed()
		if seed == 0 {
			t.Fatal("0 means that there is none")
		}
		seen[seed] = true
	}
	if len(seen) < 990 {
		t.Fatalf("only %d different seeds in 1,000", len(seen))
	}
}

// Everybody draws the same towns, whoever comes, goes or comes back, and a rematch in the same room has others.
func TestEverybodyIsSentTheSameTownsUntilTheRematch(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		host, guest, view, guestView := nearTheEnd(t, 1)
		code, seed := view.state().Code, view.state().TownSeed
		check := func(when string, views ...*fakeClient) {
			t.Helper()
			for _, v := range views {
				if v.state().TownSeed != seed || !strings.Contains(v.lastTold(), `"townSeed":`+strconv.Itoa(int(seed))+`,`) {
					t.Fatalf("%s: sent %d, want %d", when, v.state().TownSeed, seed)
				}
			}
		}
		if seed == 0 {
			t.Fatal("a game without towns")
		}
		check("at the start", view, guestView)

		guest.Disconnect()
		check("while Ben is away", view)
		back := &fakeClient{}
		guest, err := host.room.rejoin(guestView.token, back)
		must(t, err)
		check("once Ben is back", view, back)

		overAt(t, view)
		check("once it is over", view, back)
		for _, s := range []*Session{host, guest} {
			must(t, s.Act(game.Action{Type: "watched"}))
		}
		for _, s := range []*Session{host, guest} {
			must(t, s.Act(game.Action{Type: "carryOn"}))
		}
		if view.state().Encore == nil {
			t.Fatal("the table should play on")
		}
		check("playing on", view, back)
		must(t, host.Act(game.Action{Type: "stopHere"}))
		check("back at the result", view, back)

		must(t, host.Rematch())
		time.Sleep(time.Minute) // whatever was held back has been shown
		synctest.Wait()
		if view.state().TownSeed != 0 || strings.Contains(view.lastTold(), "townSeed") {
			t.Fatal("the old towns are still there in the lobby")
		}
		must(t, guest.SetReady(true))
		must(t, host.Start())
		if again := view.state(); again.Code != code || again.TownSeed == 0 || again.TownSeed == seed {
			t.Fatalf("the rematch in %s has towns from %d, after %d in %s", again.Code, again.TownSeed, seed, code)
		}
	})
}

func TestAStartWithoutSomebodyHasTownsToo(t *testing.T) {
	host, guest, view, _ := table(t, NewManager(DefaultTimings(), 5))
	must(t, guest.SetReady(false))
	if err := host.Start(); err == nil || view.state().TownSeed != 0 {
		t.Fatalf("a start that was refused: %v, towns from %d", err, view.state().TownSeed)
	}
	must(t, host.AddBot())
	must(t, host.StartWithout([]string{guest.playerID}))
	if view.state().TownSeed == 0 {
		t.Fatal("a table with a bot has no towns")
	}
}

// Every number of 32 bits is exact in JavaScript, whose numbers are floats of 64.
func TestATownSeedIsExactInJavaScript(t *testing.T) {
	var sent struct{ TownSeed float64 }
	must(t, json.Unmarshal(encode(game.State{TownSeed: 4_294_967_295}), &sent))
	if sent.TownSeed != 4_294_967_295 {
		t.Fatalf("read as %f", sent.TownSeed)
	}
}
