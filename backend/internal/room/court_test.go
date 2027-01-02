package room

import (
	"fmt"
	"testing"

	"github.com/sir-flynn/to-good-wealth/backend/internal/game"
)

// A real case, from the harm to the end of it, read from every message that anybody was sent. What each side kept may only ever have
// reached that side: a third player hears nothing, and nor does the other side.
func TestEvidenceInACourtCaseReachesOnlyItsOwner(t *testing.T) {
	timings := DefaultTimings()
	timings.ShowEvery = 0
	m := NewManager(timings, 5)
	host, guest, ada, ben := table(t, m)
	cleo := &fakeClient{}
	third, err := m.Join(ada.state().Code, "Cleo", cleo)
	must(t, err)
	must(t, third.SetReady(true))
	must(t, host.Start())
	r := host.room
	sessions := map[string]*Session{host.playerID: host, guest.playerID: guest, third.playerID: third}
	views := map[string]*fakeClient{host.playerID: ada, guest.playerID: ben, third.playerID: cleo}

	// Everybody is in The Good Life, and Ada owns every hotel there and has mended none of them.
	must(t, r.locked(func() error {
		s := r.game.State()
		for _, p := range s.Players {
			p.Ring, p.Pos, p.Cash, p.Scale = "outer", 0, 5_000_000, 400_000
			p.Loans, p.Holdings = []game.Loan{}, []game.Holding{}
			if p.ID != host.playerID {
				continue
			}
			for i := range s.Outer {
				if s.Outer[i].Kind == "venture" {
					s.Outer[i].OwnerID = p.ID
					p.Holdings = append(p.Holdings, game.Holding{ID: fmt.Sprintf("hotel-%d", i), Kind: "hotel", Class: "hotel", Qty: 1, RunDown: true, Space: &i, PlaceID: s.Outer[i].Place.ID})
				}
			}
		}
		return nil
	}))

	kept := map[string]map[string]string{} // by the id of the case, then by whose it is
	knows := func(id, fact string) bool {  // the same words may come up in two cases
		for _, facts := range kept {
			if facts[id] == fact {
				return true
			}
		}
		return false
	}
	check := func() {
		t.Helper()
		for id, view := range views {
			view.mu.Lock()
			if view.mine != nil {
				for ref, fact := range view.mine.Evidence {
					if kept[ref] == nil {
						kept[ref] = map[string]string{}
					}
					kept[ref][id] = fact
				}
			}
			view.mu.Unlock()
		}
		for ref, facts := range kept {
			for owner, fact := range facts {
				for id, view := range views {
					if id != owner && view.told(fact) && !knows(id, fact) {
						t.Fatalf("somebody was told what another kept about %s: %q", ref, fact)
					}
				}
			}
		}
	}

	settled := 0
	for range 600 {
		var id string
		var a game.Action
		must(t, r.locked(func() error {
			id = r.game.Pending()[0]
			a = r.game.IdleAction(id) // which settles any case
			if a.Type == "roll" {
				for _, p := range r.game.State().Players {
					if p.ID == id && len(p.Grounds) > 0 && !p.Grounds[0].Waits {
						a = game.Action{Type: "sue", Ref: p.Grounds[0].ID}
					}
				}
			}
			return nil
		}))
		must(t, sessions[id].Act(a))
		check()
		if a.Type == "sue" {
			if len(kept[a.Ref]) != 2 || kept[a.Ref][id] == "" || kept[a.Ref][host.playerID] == "" {
				t.Fatalf("both sides should know what they kept: %v", kept[a.Ref])
			}
		}
		if a.Type == "plead" {
			settled++
			if views[id].evidence(a.Ref) != "" {
				t.Fatal("a case that is over is still on file")
			}
			if settled == 2 {
				return // nothing that either side kept has ever been in the open
			}
		}
	}
	t.Fatal("nobody ever went to court")
}
