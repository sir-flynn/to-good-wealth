package game

import (
	"encoding/json"
	"fmt"
	"strings"
	"testing"
)

func ownsOne(p *Player, cashflow int) {
	p.Holdings = []Holding{{ID: "h-" + p.ID, Kind: kindBusiness, Name: "Corner laundrette", Cashflow: cashflow, Qty: 1, Plot: at(0)}}
	p.refresh()
}

func TestPointsForWhatCarriesOn(t *testing.T) {
	for _, tc := range []struct{ cashflow, points int }{{24_999, 0}, {25_000, 1}, {400_000, 16}, {5_000_000, 30}, {-100_000, 0}} {
		g, p := outThere(t, 2)
		ownsOne(p, tc.cashflow)
		equal(t, "points", p.score(g).Kept, tc.points)
		equal(t, "in the total", p.score(g).Total, freedomPoints+startReputation+tc.points)
		p.Ring = ringInner
		equal(t, "nothing in The Grind", p.score(g).Kept, 0)
	}
	g, p := outThere(t, 2)
	p.Holdings, p.Cash = []Holding{}, 90_000_000
	p.refresh()
	equal(t, "nothing for a pension or for cash", p.OuterIncome > 0 && p.score(g).Kept == 0, true)
}

func TestWhatCarriesOnIsCountedAsTheLastRoundBegins(t *testing.T) {
	g, p := outThere(t, 2)
	late := after(g, p)
	ownsOne(p, 100_000)
	late.Ring = ringInner
	g.startClosing(closingLate, "", 3)
	g.closeRound()
	ownsOne(p, 200_000)
	equal(t, "still open", p.score(g).Kept, 8)
	g.closeRound()
	ownsOne(p, 700_000)
	equal(t, "too late now", p.score(g).Kept, 8)
	ready(g, late)
	ownsOne(late, 1_000)
	do(t, g, late, Action{Type: "goNow"})
	equal(t, "somebody who only came out now is counted on the day", late.score(g).Kept, 4)
}

func TestReputationCountsAsSoonAsThereIsAny(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	equal(t, "none in The Grind", p.score(g).Reputation, 0)
	g.crossOver(p, 0)
	equal(t, "all of it", p.score(g).Reputation, p.Fame.Reputation)
	equal(t, "and no dream", p.score(g).Dream, 0)
}

// What reaches every browser must not say who is ahead, wherever in the message somebody looks.
func TestTheStandingsAreSealed(t *testing.T) {
	g, p := outThere(t, 3)
	other := after(g, p)
	g.state.Closing = &Closing{Left: 4, Total: 11}
	ready(g, p)
	equal(t, "open to everybody", len(g.state.Scores), 3)
	equal(t, "and so nothing private", g.Mine(p.ID) == nil, true)
	winDream(g, other)
	other.Fame.Reputation = 71
	g.state.Closing.Left = sealedRounds
	g.takeStock(p.ID)
	raw, err := json.Marshal(g.State())
	must(t, err)
	var told map[string]any
	must(t, json.Unmarshal(raw, &told))
	equal(t, "scores", fmt.Sprint(told["scores"]), "[]")
	for _, secret := range []string{`"dreamWorth"`, `"reputation":71,"lasting"`, `"kept":`} {
		if strings.Contains(string(raw), secret) {
			t.Errorf("everybody is sent %s", secret)
		}
	}
	for _, p := range g.state.Players {
		mine := g.Mine(p.ID).Score
		equal(t, "their own", *mine, p.score(g))
	}
	g.finish()
	equal(t, "opened again", len(g.state.Scores), 3)
	equal(t, "nothing private left", g.Mine(p.ID) == nil, true)
}

func TestTies(t *testing.T) {
	for _, tc := range []struct {
		name    string
		give    func(a, b *Player)
		decided string
		winners int
	}{
		{"better reputation", func(a, b *Player) { b.Fame.Reputation += 9; fillPassport(a, 3) }, "reputation", 1},
		{"an earlier dream", func(a, _ *Player) { a.DreamTurn += 5 }, "dream", 1},
		{"more for what carries on", func(a, b *Player) { ownsOne(b, 75_000); fillPassport(a, 1) }, "kept", 1},
		{"more cash", func(_, b *Player) { b.Cash++ }, "cash", 1},
		{"nothing at all", func(_, _ *Player) {}, scoreShared, 2},
		{"points", func(a, b *Player) { b.Fame.Reputation += 9; fillPassport(a, 1) }, "reputation", 1},
		{"stamps", func(_, b *Player) { fillPassport(b, 4) }, "stamps", 1},
	} {
		t.Run(tc.name, func(t *testing.T) {
			g, a := outThere(t, 2)
			b := after(g, a)
			for _, p := range g.state.Players {
				p.Holdings, p.Stamps = []Holding{}, []Stamp{}
				winDream(g, p)
				p.DreamTurn, p.Fame.Reputation = 40, 50
			}
			g.state.Closing = &Closing{Left: 1}
			tc.give(a, b)
			g.finish()
			r := g.state.Result
			equal(t, "decided by", r.Decided, tc.decided)
			equal(t, "winners", len(r.WinnerIDs), tc.winners)
			if tc.winners == 1 {
				equal(t, "who", r.WinnerIDs[0], b.ID)
				equal(t, "as before", g.state.WinnerID, b.ID)
			}
		})
	}
}

func TestSavingsBreakATieWhereverTheyAreKept(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	p.Cash, p.Reserved, p.Ministry = 900, 300, &Ministry{Pot: 200}
	equal(t, "all of it", p.savings(), 1_400)
	p.DreamTurn = 1
	equal(t, "what was put down has bought the dream", p.savings(), 1_100)
}
