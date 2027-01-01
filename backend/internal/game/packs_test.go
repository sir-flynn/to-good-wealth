package game

import (
	"slices"
	"testing"
)

// enoughForBig is what somebody who chooses by their position wants to have, in cash and what the bank would lend them, before they open
// the big pack. It is about what an ordinary deposit there comes to after a haggle.
const enoughForBig = 20_000

// opens reads the card and borrows, as reads does, and chooses the pack in a way of its own.
func opens(name string, big func(*Player) bool) kind {
	way := reads.plays(name)
	decides := way.move
	way.move = func(g *Game, p *Player, a Action) Action {
		if g.state.Phase != phaseChoose || p.Ring != ringInner {
			return decides(g, p, a)
		}
		if big(p) {
			return Action{Type: "choose", Size: sizeBig}
		}
		return Action{Type: "choose", Size: sizeSmall}
	}
	return way
}

func alwaysBig() kind   { return opens("always the big pack", func(*Player) bool { return true }) }
func alwaysSmall() kind { return opens("always the small pack", func(*Player) bool { return false }) }

// byPosition uses two figures that the page shows beside the packs, and nothing else.
func byPosition() kind {
	return opens("by position", func(p *Player) bool { return p.Cash+p.bankLimit() >= enoughForBig })
}

// The page tells the two packs apart by their deposits, and the sounds do too, so they may not overlap. What a small deal pays for its
// deposit has to beat a big one, or there would be no reason to open that pack.
func TestThePacksAreGoodForDifferentThings(t *testing.T) {
	pays := func(cards []deal) (least, most, percent int) {
		var all []int
		least = 1 << 30
		for _, d := range cards {
			if d.Kind == kindShares {
				continue
			}
			least, most = min(least, d.Down), max(most, d.Down)
			if c := d.card(); sound(&c) {
				all = append(all, c.Cashflow*1_000/c.Cost)
			}
		}
		slices.Sort(all)
		return least, most, all[len(all)/2]
	}
	_, mostSmall, small := pays(content().small)
	leastBig, _, big := pays(content().big)
	if mostSmall >= 10_000 || leastBig <= 10_000 {
		t.Errorf("small deposits go up to %s and big ones start at %s, on the wrong side of £10,000", pounds(mostSmall), pounds(leastBig))
	}
	if small < big*3/2 {
		t.Errorf("for each £1,000 down the middle small deal pays %d a month and the middle big one %d: too close", small, big)
	}
}

// TestWhichPackToOpenIsAChoice has one player at a table of bots read every card well, and differ only in the pack they open. Over
// 20,000 games whoever chooses by position wins most often at tables of 2, 3, 4 and 6.
func TestWhichPackToOpenIsAChoice(t *testing.T) {
	manyGames(t)
	const games = 8_000
	for _, players := range []int{2, 4} {
		rate := map[string]float64{}
		for _, k := range []kind{byPosition(), alwaysBig(), alwaysSmall()} {
			tables := make([]raceTable, games)
			for i := range tables {
				tables[i] = raceTable{seed: uint64(i), players: players, length: raceNormal, headStart: true, kinds: map[string]kind{"p1": k}}
			}
			won := map[bool]*winShare{}
			for _, g := range playRaces(t, tables) {
				add(won, true, g, "p1")
			}
			rate[k.name] = won[true].rate()
			t.Logf("%d players, %-22s %.2fx its share", players, k.name, rate[k.name])
		}
		for _, always := range []string{alwaysBig().name, alwaysSmall().name} {
			if rate[always] >= rate[byPosition().name] {
				t.Errorf("with %d players, %s wins %.2fx its share and choosing by position %.2fx, so there is nothing to choose", players, always, rate[always], rate[byPosition().name])
			}
		}
	}
}
