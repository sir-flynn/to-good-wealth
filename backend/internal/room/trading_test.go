package room

import (
	"testing"
	"testing/synctest"
	"time"

	"github.com/sir-flynn/to-good-wealth/backend/internal/game"
)

// fromNothing has a table begin without the two things that pay a little.
func fromNothing(t *testing.T, host, guest *Session) {
	t.Helper()
	must(t, host.SetHeadStart(false))
	must(t, guest.SetReady(true)) // everybody is asked again after a change to the rules
}

// Shares may change hands while somebody else is thinking. That must neither give them more time nor take any away, and a pause stops it.
func TestATradeInAnotherTurnLeavesTheClockAlone(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		host, guest, view, guestView := table(t, NewManager(DefaultTimings(), 5))
		fromNothing(t, host, guest)
		must(t, host.Start())
		_, other := inTurn(host, guest, view)
		own := map[*Session]*fakeClient{host: view, guest: guestView}[other] // nobody else is sent their shares
		deadline := view.state().Deadline
		time.Sleep(time.Minute)
		company := view.state().Companies[0]
		buy := game.Action{Type: "invest", CompanyID: company.ID, Qty: 1, Price: company.Price}
		must(t, other.Act(buy))
		if got := view.state().Deadline; got != deadline {
			t.Fatalf("the deadline moved from %d to %d", deadline, got)
		}
		if n := len(own.player(other.playerID).Holdings); n != 1 {
			t.Fatalf("they have %d things", n)
		}
		must(t, host.Pause())
		buy.Held = 1
		must(t, other.Act(buy)) // a pause that is only asked for stops nothing
		must(t, guest.AgreePause())
		buy.Held = 2
		if other.Act(buy) == nil {
			t.Fatal("somebody traded during a pause")
		}
	})
}
