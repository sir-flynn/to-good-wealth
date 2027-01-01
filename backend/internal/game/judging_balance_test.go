//go:build balance

package game

import (
	"fmt"
	"math"
	"slices"
	"testing"
)

// takesAll buys whatever it has the cash for, and is an ordinary bot where it has not. This is how "always yes" was measured before.
var takesAll = kind{name: "buys all or as a bot", move: func(g *Game, p *Player, a Action) Action {
	if deciding(g, p, a) && g.mayAccept(p, g.state.Card, 0) == nil {
		return buysAll.decides(g, p, g.state.Card, a)
	}
	return a
}}

// onBigDeals always says the same to the big deals of The Good Life, where only the words tell.
func onBigDeals(name string, buy bool) kind {
	return kind{name: name, move: func(g *Game, p *Player, a Action) Action {
		c := g.state.Card
		if g.state.Phase != phaseCard || p.ID != g.state.TurnID || !c.surveyable() {
			return a
		}
		if buy && g.mayAccept(p, c, 0) == nil {
			return Action{Type: "buy"}
		}
		return Action{Type: "done"}
	}}
}

// readsWords buys a big deal when its words sound right, and has it surveyed when they do not. It reads as well as a bot does, which is
// right two times in three, or else every time, and differs only in not putting a good deal off.
func readsWords(name string, haggles, rightly bool) kind {
	return kind{name: name, move: func(g *Game, p *Player, a Action) Action {
		c := g.state.Card
		if g.state.Phase != phaseCard || p.ID != g.state.TurnID || !c.surveyable() {
			return a
		}
		worried, found := (g.dealt.snag != "") != (g.dealt.misread && !rightly), c.Approach.Check
		switch {
		case found != nil && !found.Clean, g.mayAccept(p, c, 0) != nil && a.Type != "haggle":
			return Action{Type: "done"}
		case worried && found == nil && p.Cash >= c.Cost+c.Approach.Fee:
			return Action{Type: "check"}
		case worried && found == nil:
			return Action{Type: "done"}
		}
		if offer, ok := botOffer(c, g.seller.clue); haggles && ok {
			return Action{Type: "haggle", Amount: offer}
		}
		if g.mayAccept(p, c, 0) != nil {
			return Action{Type: "done"}
		}
		return Action{Type: "buy", Option: a.Option}
	}}
}

// tossesUp buys this many in a hundred of what it could pay for. The toss comes from the card, as the dice of the game are not its own.
func tossesUp(percent int) kind {
	return kind{name: "tosses a coin", move: func(g *Game, p *Player, a Action) Action {
		if !deciding(g, p, a) {
			return a
		}
		h := uint32(2166136261)
		for _, b := range []byte(fmt.Sprint(g.state.Card.ID, g.state.Card.Title, p.Profession, g.state.Race.Round)) {
			h = (h ^ uint32(b)) * 16777619
		}
		return reading{takes: func(*Card) bool { return int(h>>8%100) < percent }}.decides(g, p, g.state.Card, a)
	}}
}

// oneDeal buys or refuses the first deal of one sort that it has the cash for, and is an ordinary bot for the rest of the game. Met is
// where it notes that it has had one.
func oneDeal(size, of string, good, buy bool, met *bool) kind {
	id := ""
	return kind{move: func(g *Game, p *Player, a Action) Action {
		c := g.state.Card
		if !deciding(g, p, a) || c.Kind != of || sound(c) != good || bigOne(c.Title) != (size == sizeBig) {
			return a
		}
		if id != c.ID && (*met || g.mayAccept(p, c, 0) != nil) {
			return a
		}
		id, *met = c.ID, true
		if buy {
			return Action{Type: "buy"}
		}
		return Action{Type: "done"}
	}}
}

// TestWhatOneDealIsWorth plays the same games twice, apart from what one player does with the first deal of each sort.
func TestWhatOneDealIsWorth(t *testing.T) {
	games := setting("RACE_GAMES", 4_000)
	for _, length := range pickedBy("RACE_LENGTH", []string{raceNormal}) {
		for _, players := range sizes(t) {
			for _, good := range []bool{false, true} {
				for _, size := range []string{sizeSmall, sizeBig} {
					for _, of := range []string{kindProperty, kindBusiness} {
						said := ""
						for _, buy := range []bool{true, false} {
							tables, met := racesOf(raceTable{players: players, length: length, headStart: true}, games), make([]bool, games)
							broke := make([]bool, games)
							for i := range tables {
								tables[i].kinds = map[string]kind{"p1": oneDeal(size, of, good, buy, &met[i])}
								tables[i].watch = func(g *Game) {
									if p := g.player("p1"); p != nil && p.timesBroke > 0 {
										broke[i] = true
									}
								}
							}
							won, points, out, round, pays, sunk := map[bool]*winShare{}, 0, 0, 0, 0, 0
							for i, g := range playRaces(t, tables) {
								if !met[i] {
									continue
								}
								add(won, true, g, "p1")
								if broke[i] {
									sunk++
								}
								for _, r := range g.racers {
									if r.id == "p1" {
										points, pays = points+r.total, pays+r.pays
										if r.out {
											out, round = out+1, round+r.outRound
										}
									}
								}
							}
							n := won[true].of
							said += fmt.Sprintf("  buys %-5v %.3f of a share, %5.1f points, out in round %.1f, broke %.1f%%, pays %d at the end;", buy, won[true].rate(), float64(points)/float64(n), float64(round)/float64(max(1, out)), outOf(sunk, n), pays/n)
							if !buy {
								said = fmt.Sprintf("%d players, good %-5v %-5s %-8s met in %5d:", players, good, size, of, n) + said
							}
						}
						t.Log(said)
					}
				}
			}
		}
	}
}

func bigOne(title string) bool {
	for _, d := range content().big {
		if d.Title == title {
			return true
		}
	}
	return false
}

// outcome is how one player did over many games.
type outcome struct {
	share, luck, points, out, round, broke float64
}

// plays1 has the second player at every table play in this way.
func plays1(t *testing.T, rt raceTable, k kind, games int) (outcome, []raced) {
	t.Helper()
	rt.kinds = map[string]kind{"p1": k}
	tables, broke := racesOf(rt, games), make([]bool, games)
	for i := range tables {
		tables[i].watch = func(g *Game) {
			if p := g.player("p1"); p != nil && p.timesBroke > 0 {
				broke[i] = true
			}
		}
	}
	all := playRaces(t, tables)
	won, points, out, rounds, sunk := map[bool]*winShare{}, 0, 0, 0, 0
	for i, g := range all {
		add(won, true, g, "p1")
		if broke[i] {
			sunk++
		}
		for _, r := range g.racers {
			if r.id != "p1" {
				continue
			}
			points += r.total
			if r.out {
				out, rounds = out+1, rounds+r.outRound
			}
		}
	}
	n, share := float64(games), won[true].rate()
	p := share / float64(rt.players)
	return outcome{share, 2 * math.Sqrt(p*(1-p)/n) * float64(rt.players), float64(points) / n, outOf(out, games), float64(rounds) / float64(max(1, out)), outOf(sunk, games)}, all
}

// TestWhatJudgingIsWorth has one player at each table decide on deals in a way of their own, among ordinary bots.
func TestWhatJudgingIsWorth(t *testing.T) {
	ways := []kind{
		{name: "ordinary bot"},
		reads.plays("reads the card"),
		reading{takes: sound}.plays("reads for cash only"),
		buysAll.plays("buys all for cash"),
		takesAll,
		borrowsAll.plays("buys all and borrows"),
		onBigDeals("outside: buys all", true),
		onBigDeals("outside: never buys", false),
		readsWords("outside: reads", true, false),
		readsWords("outside: reads rightly", true, true),
		tossesUp(setting("RACE_TOSS", 68)),
		reading{takes: never}.plays("never buys"),
		readsAll.plays("big pack: reads"),
		reading{takes: anything, big: true}.plays("big pack: all for cash"),
		reading{takes: anything, loans: true, big: true}.plays("big pack: all and borrows"),
	}
	for _, start := range pickedBy("RACE_START", []string{"with"}) {
		for _, length := range pickedBy("RACE_LENGTH", lengths) {
			for _, players := range sizes(t) {
				for _, k := range ways {
					if some := pickedBy("RACE_WAYS", nil); some != nil && !slices.Contains(some, k.name) {
						continue
					}
					o, _ := plays1(t, raceTable{players: players, length: length, headStart: start == "with"}, k, setting("RACE_GAMES", 2_000))
					t.Logf("%-6s %d players  %-26s %.3f of a share, give or take %.3f; %5.1f points; out %5.1f%%, in round %.1f; broke %.1f%%", length, players, k.name, o.share, o.luck, o.points, o.out, o.round, o.broke)
				}
			}
		}
	}
}
