//go:build balance

package game

import (
	"cmp"
	"fmt"
	"maps"
	"slices"
	"testing"
)

// bought is what came of one deal, for whoever bought it in The Grind.
type bought struct {
	title, kind, soundness string
	cost, months           int // the deposit, and what it has paid or cost in The Grind
	sold                   int // what it was sold for there, or -1
	closed                 bool
	paydays                int // that it was held for there
	out                    bool
	arrived, pays, scale   int // what it was worth on the day, and paid, in The Good Life
	outPays, outSold       int // in hundredths of a best payday
}

const (
	soundDeal = "good"
	fairDeal  = "middling"
	badDeal   = "bad"
)

// soundness sorts a card as the rules do: bad ones cost more than similar ones sell for, or lose money.
func soundness(c *Card) string {
	switch {
	case c.Cashflow <= 0 || c.Worth < c.Price:
		return badDeal
	case c.Cashflow*100/c.Cost < botMinYieldPercent:
		return fairDeal
	}
	return soundDeal
}

// ledger follows what one player buys from a card.
type ledger struct {
	id      string
	open    map[string]*bought
	before  map[string]Holding
	cash    int
	ring    string
	paydays map[string]int
	all     []*bought
	size    map[string]bool
}

func (l *ledger) look(g *Game) {
	p := g.player(l.id)
	if p == nil {
		return
	}
	now := map[string]Holding{}
	for _, h := range p.Holdings {
		now[h.ID] = h
		b := l.open[h.ID]
		if _, had := l.before[h.ID]; !had && !h.Tied && b == nil && g.state.Card != nil && g.state.Card.Title == h.Name && p.Ring == ringInner && h.Kind != kindShares && h.Price == g.state.Card.Price {
			b = &bought{title: h.Name, kind: h.Kind, soundness: soundness(g.state.Card), cost: g.state.Card.Cost, sold: -1}
			l.open[h.ID] = b
			l.all = append(l.all, b)
		}
		if b == nil {
			continue
		}
		if was := l.before[h.ID]; h.paydays > was.paydays {
			if p.Ring == ringInner {
				b.months, b.paydays = b.months+h.Cashflow, b.paydays+1
			} else {
				b.outPays += h.Cashflow * 100 / max(1, p.Scale)
			}
		}
		if p.Ring == ringOuter && !b.out {
			b.out, b.arrived, b.pays, b.scale = true, h.Worth, h.Cashflow, p.Scale
		}
	}
	for id, h := range l.before {
		b := l.open[id]
		if _, still := now[id]; still || b == nil {
			continue
		}
		got := p.Cash - l.cash
		switch {
		case p.Ring == ringInner && got > 0 && !p.habits.freshStart:
			b.sold = got
		case p.Ring == ringInner:
			b.closed = true
		default:
			b.outSold = max(0, got) * 100 / max(1, p.Scale)
		}
		_ = h
		delete(l.open, id)
	}
	l.before, l.cash, l.ring = now, p.Cash, p.Ring
}

func TestWhatEachDealComesTo(t *testing.T) {
	for _, length := range pickedBy("RACE_LENGTH", []string{raceNormal}) {
		for _, players := range sizes(t) {
			games := setting("RACE_GAMES", 2000)
			tables, books := racesOf(raceTable{players: players, length: length, headStart: true, kinds: map[string]kind{"p1": {move: func(g *Game, p *Player, a Action) Action {
				if deciding(g, p, a) && g.mayAccept(p, g.state.Card, 0) == nil {
					return Action{Type: "buy"}
				}
				return a
			}}}}, games), make([]*ledger, games)
			for i := range tables {
				books[i] = &ledger{id: "p1", open: map[string]*bought{}, before: map[string]Holding{}}
				tables[i].watch = books[i].look
			}
			playRaces(t, tables)
			rows := map[string][]*bought{}
			for _, l := range books {
				for _, b := range l.all {
					size := sizeSmall
					for _, d := range content().big {
						if d.Title == b.title {
							size = sizeBig
						}
					}
					rows[fmt.Sprintf("%-8s %-5s %-8s", b.soundness, size, b.kind)] = append(rows[fmt.Sprintf("%-8s %-5s %-8s", b.soundness, size, b.kind)], b)
					if b.soundness != soundDeal {
						rows["  "+b.title] = append(rows["  "+b.title], b)
					}
				}
			}
			for _, k := range slices.SortedFunc(maps.Keys(rows), cmp.Compare[string]) {
				var n, cost, months, paydays, sold, got, closed, out, arrived, pays, outPays, outSold int
				for _, b := range rows[k] {
					n, cost, months, paydays = n+1, cost+b.cost, months+b.months, paydays+b.paydays
					if b.sold >= 0 {
						sold, got = sold+1, got+b.sold
					}
					if b.closed {
						closed++
					}
					if b.out {
						out, arrived, pays = out+1, arrived+b.arrived*100/b.scale, pays+b.pays*100/b.scale
						outPays, outSold = outPays+b.outPays, outSold+b.outSold
					}
				}
				one := func(a, b int) float64 { return float64(a) / float64(max(1, b)) }
				t.Logf("%d %-36s n %5d  paid %6.0f  months %7.0f over %4.1f  sold %3.0f%% for %7.0f  gone %3.0f%%  net in Grind %7.0f | out %3.0f%% worth %.2f pays %+.2f a payday; in all %+.2f and sold %+.2f", players, k, n, one(cost, n), one(months, n), one(paydays, n), outOf(sold, n), one(got, sold), outOf(closed, n), one(got+months-cost, n), outOf(out, n), one(arrived, out)/100, one(pays, out)/100, one(outPays, out)/100, one(outSold, out)/100)
			}
		}
	}
}
