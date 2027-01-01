//go:build balance

package game

import (
	"fmt"
	"math"
	"slices"
	"testing"
)

// alwaysYes buys whatever it has the cash for, and is an ordinary bot where it has not. This is how "always yes" was measured before.
var alwaysYes = kind{name: "buys all, or as a bot", move: func(g *Game, p *Player, a Action) Action {
	if deciding(g, p, a) && g.mayAccept(p, g.state.Card, 0) == nil {
		return buysAll.decides(g, p, g.state.Card, a)
	}
	return a
}}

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
		return judging{takes: func(*Card) bool { return int(h>>8%100) < percent }}.decides(g, p, g.state.Card, a)
	}}
}

// oneDeal decides on the first deal of one sort that it has the cash for, and is an ordinary bot for the rest of the game.
func oneDeal(met map[*Game]string, size, of string, good, buy bool) kind {
	return kind{move: func(g *Game, p *Player, a Action) Action {
		c := g.state.Card
		if !deciding(g, p, a) || c.Kind != of || sound(c) != good || bigOne(c.Title) != (size == sizeBig) {
			return a
		}
		if was, had := met[g]; had && was != c.ID || !had && g.mayAccept(p, c, 0) != nil {
			return a
		}
		met[g] = c.ID
		if !buy {
			return Action{Type: "done"}
		}
		return Action{Type: "buy"}
	}}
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
		judging{takes: sound}.plays("reads, pays only cash"),
		buysAll.plays("buys all, for cash"),
		alwaysYes,
		borrowsAll.plays("buys all, and borrows"),
		tossesUp(setting("RACE_TOSS", 68)),
		judging{takes: never}.plays("never buys"),
		readsAll.plays("reads, only big deals"),
		judging{takes: anything, big: true}.plays("only big deals, for cash"),
		judging{takes: anything, loans: true, big: true}.plays("only big deals, borrows"),
	}
	for _, start := range chosen("RACE_START", []string{"with"}) {
		for _, length := range chosen("RACE_LENGTH", lengths) {
			for _, players := range sizes(t) {
				for _, k := range ways {
					if some := chosen("RACE_WAYS", nil); some != nil && !slices.Contains(some, k.name) {
						continue
					}
					o, _ := plays1(t, raceTable{players: players, length: length, headStart: start == "with"}, k, setting("RACE_GAMES", 2_000))
					t.Logf("%-6s %d players  %-26s %.3f of a share, give or take %.3f; %5.1f points; out %5.1f%%, in round %.1f; broke %.1f%%", length, players, k.name, o.share, o.luck, o.points, o.out, o.round, o.broke)
				}
			}
		}
	}
}
