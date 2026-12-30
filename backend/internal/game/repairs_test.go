package game

import (
	"slices"
	"strings"
	"testing"
)

// broken puts a repair in front of a player whose trouble is as deep as this.
func broken(t *testing.T, g *Game, p *Player, deep bool) *Card {
	t.Helper()
	for range 200 {
		if !g.repair(p) {
			t.Fatal("nothing needs mending")
		}
		if g.mending.deep == deep {
			return g.state.Card
		}
	}
	t.Fatal("it never went that deep")
	return nil
}

func TestMending(t *testing.T) {
	for _, tc := range []struct {
		name         string
		deep         bool
		option       int
		result       string
		cost, pays   int
		thoughtWell  int
		says         string
		alreadyWorse bool
	}{
		{"the cause of something small", false, mendCause, mendingWasted, 20_800, 26_000, 0, saysMended, false},
		{"what shows of something small", false, mendShows, mendingMended, 10_400, 26_000, 0, saysMended, false},
		{"nothing, when it was small", false, mendLeave, mendingWorse, 0, 19_500, 0, saysRunDown, false},
		{"the cause of something deep", true, mendCause, mendingMended, 20_800, 26_000, 1, saysMended, false},
		{"what shows of something deep", true, mendShows, mendingWorse, 10_400, 19_500, 0, saysRunDown, false},
		{"nothing, when it was deep", true, mendLeave, mendingWorse, 0, 19_500, 0, saysRunDown, false},
		{"something run down", true, mendCause, mendingMended, 20_800, 26_000, 1, saysMended, true},
		{"something run down, and left", true, mendLeave, mendingWorse, 0, 19_500, 0, "", true},
	} {
		t.Run(tc.name, func(t *testing.T) {
			g, p := outThere(t, 2)
			flat := p.own("flat")
			if tc.alreadyWorse {
				g.runDown(p, flat)
			}
			card := broken(t, g, p, tc.deep)
			g.told.newMove()
			g.state.Happenings = []Happening{}
			equal(t, "about", card.HoldingID+card.About, flat.ID+flat.Name)
			equal(t, "costs", slices.Equal(card.Repair.Costs, []int{20_800, 10_400, 0}), true)
			if strings.Contains(snapshot(t, g), g.mending.results[tc.option]) {
				t.Fatal("how it turns out is there to be read before the answer")
			}
			do(t, g, p, Action{Type: "answer", Option: tc.option})
			out := card.Repair.Outcome
			equal(t, "result", out.Result, tc.result)
			equal(t, "said", out.Text, g.mending.results[tc.option])
			equal(t, "paid", 1_000_000-p.Cash, tc.cost)
			equal(t, "and says so", out.Paid, tc.cost)
			equal(t, "pays", flat.Cashflow, tc.pays)
			equal(t, "run down", flat.RunDown, tc.result == mendingWorse)
			equal(t, "name", g.court.unknown[p.ID], tc.thoughtWell)
			if tc.says == "" {
				equal(t, "nothing new to show", len(g.state.Happenings), 0)
			} else {
				told(t, g, Happening{Kind: tc.says, PlayerID: p.ID, HoldingID: flat.ID, Plot: at(0), Class: "flat", Shot: shotFree})
			}
			refused(t, g.Apply(p.ID, Action{Type: "answer", Option: 1}))
			checkInvariants(t, g)
			do(t, g, p, Action{Type: "done"})
			equal(t, "and the turn is over", g.state.TurnID, after(g, p).ID)
		})
	}
}

func TestARepairIsAnsweredOnlyByItsOwnerAndOnlyForWhatTheyHave(t *testing.T) {
	g, p := outThere(t, 2)
	broken(t, g, p, true)
	refused(t, g.Apply(after(g, p).ID, Action{Type: "answer"}))
	for _, option := range []int{-1, 3, 1<<63 - 1, -1 << 63} {
		refused(t, g.Apply(p.ID, Action{Type: "answer", Option: option}))
	}
	p.Cash = 20_799
	refused(t, g.Apply(p.ID, Action{Type: "answer", Option: mendCause}))
	equal(t, "nothing has been paid", p.Cash, 20_799)
}

func TestSilenceLeavesARepair(t *testing.T) {
	g, p := outThere(t, 2)
	card := broken(t, g, p, false)
	equal(t, "somebody away is told about it", g.offered(p), card.Title)
	do(t, g, p, g.IdleAction(p.ID))
	equal(t, "chosen", card.Repair.Outcome.Chosen, -1)
	equal(t, "free", p.Cash, 1_000_000)
	equal(t, "run down", p.own("flat").RunDown, true)
	equal(t, "still there to be read", g.state.Phase, phaseCard)
	do(t, g, p, g.IdleAction(p.ID))
	equal(t, "over", g.state.TurnID, after(g, p).ID)
}

func TestWhatNeedsRepair(t *testing.T) {
	g, p := outThere(t, 2)
	p.Holdings = slices.DeleteFunc(p.Holdings, func(h Holding) bool { return h.Kind == kindProperty })
	equal(t, "neither a business nor shares", g.repair(p), false)
	pos := spaceOf(g.state.Outer, kindVenture)
	g.holdStake(p, pos)
	equal(t, "a hotel", g.repair(p), true)
	equal(t, "its own", g.state.Card.HoldingID, stakeID(pos))
	for _, spoil := range []func(*Holding){
		func(h *Holding) { h.Works = &Works{Level: 1, Left: 1} },
		func(h *Holding) { h.Snag = "There is no roof." },
		func(h *Holding) { h.Cashflow = -5_000 },
		func(h *Holding) { h.Cashflow = 0 },
	} {
		h := p.holding(stakeID(pos))
		was := *h
		spoil(h)
		equal(t, "not while something else is wrong", g.repair(p), false)
		*h = was
	}
	p.Ring = ringInner
	equal(t, "not in The Grind", g.repair(p), false)
}

func TestEveryClassHasItsOwnRepairsAndNoneComesBackSoon(t *testing.T) {
	c := content()
	classes := map[string]bool{}
	for _, d := range slices.Concat(c.small, c.big) {
		if d.Kind == kindProperty {
			classes[d.Class] = true
		}
	}
	for _, r := range c.repairs {
		for _, class := range r.For {
			if !classes[class] {
				t.Errorf("%s is for a %q, which nobody can own", r.Title, class)
			}
		}
	}
	for class := range classes {
		g, p := outThere(t, 2)
		p.own("flat").Class = class
		var titles []string
		for range 2 {
			equal(t, class, g.repair(p), true)
			titles = append(titles, g.state.Card.Title)
		}
		if titles[0] == titles[1] {
			t.Errorf("a %s had %q twice running", class, titles[0])
		}
	}
}

func TestRepairsAreShortEnoughToRead(t *testing.T) {
	words := func(s string) int { return len(strings.Fields(s)) }
	for _, r := range content().repairs {
		for _, a := range r.Answers {
			if words(a) > 8 {
				t.Errorf("%q is too long for a button", a)
			}
		}
		for _, v := range r.Versions {
			if n := words(v.Body); n > 35 {
				t.Errorf("%s: %d words on the card", r.Title, n)
			}
			for _, line := range v.Results {
				if n := words(line); n > 25 {
					t.Errorf("%s: %d words in %q", r.Title, n, line)
				}
			}
		}
	}
}

func TestBotsReadARepairRightTwoTimesInThree(t *testing.T) {
	g, p := outThere(t, 2)
	broken(t, g, p, true)
	right := 0
	for range 600 {
		if g.botMend(p).Option == mendCause {
			right++
		}
	}
	if right < 350 || right > 450 {
		t.Errorf("right %d times in 600, want about 400", right)
	}
	p.Cash = 100
	equal(t, "and leave what they cannot pay for", g.botMend(p).Option, mendLeave)
}
