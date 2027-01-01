//go:build balance

package game

import (
	"fmt"
	"testing"
)

// empireKinds are ways of playing with quarters, landmarks and the last money that say whether each of them is worth thinking about.
var empireKinds = []struct {
	kind
	low, high float64 // of its fair share
}{
	{kind{name: "never buys its dream", prepare: func(p *Player) { p.deeds.without = p.Ring == ringOuter }, move: skipsDream}, 0, 1},
	{kind{name: "spends nothing on its last turn", move: restsAtLast}, 0, 0.95},
	{kind{name: "says nothing about its last money", move: saysNothing}, 0.89, 1.15},
	{kind{name: "picks a quarter blindly", move: picksBlindly}, 0, 1.05},
	{kind{name: "plays as if there were no quarters", move: heedless}, 0, 1},
	{kind{name: "sells on its last turn what counts for nothing", move: sellsAtLast}, 0, 1.05},
}

func restsAtLast(g *Game, p *Player, a Action) Action {
	if g.lastLap() && p.ID == g.state.TurnID && (a.Type == "improve" || a.Type == "buildPart") {
		return Action{Type: "roll", Dice: g.botDice(p)}
	}
	return a
}

// sellsAtLast turns whatever brings it no points into last money, once it has done all else that it would before it rolls.
func sellsAtLast(g *Game, p *Player, a Action) Action {
	if !g.lastLap() || p.ID != g.state.TurnID || p.Ring != ringOuter || a.Type != "roll" {
		return a
	}
	has := rungsAt(p.empireToCome())
	for i := range p.Holdings {
		h := &p.Holdings[i]
		if h.Quarter > 0 && !h.Tied && h.Works == nil && h.Quick > 0 && h.counts() <= 0 && rungsAt(p.empireToCome()-h.toCome()) == has {
			return Action{Type: "quickSale", HoldingID: h.ID, Qty: h.Qty}
		}
	}
	return a
}

func saysNothing(g *Game, _ *Player, a Action) Action {
	if g.lastQuestion() {
		return Action{Type: "done"}
	}
	return a
}

func picksBlindly(g *Game, _ *Player, a Action) Action {
	if g.lastQuestion() {
		return Action{Type: "backQuarter", Option: 1 + (g.state.TurnNo+g.state.Race.Round)%quarterCount}
	}
	return a
}

// TestTheEmpireIsWorthPlayingFor has one bot at a table play in each of those ways while the others play as they always do.
func TestTheEmpireIsWorthPlayingFor(t *testing.T) {
	eachRace(t, func(t *testing.T, rt raceTable) {
		for _, length := range pickedBy("RACE_LENGTH", []string{raceNormal}) {
			for i, k := range empireKinds {
				if only := setting("EMPIRE_KIND", i); only != i {
					continue
				}
				t.Run(fmt.Sprintf("%s, %s", length, k.name), func(t *testing.T) {
					rt.length, rt.kinds = length, map[string]kind{"p1": k.kind}
					won := map[bool]*winShare{}
					games := playRaces(t, racesOf(rt, setting("RACE_GAMES", raceFirstSize*rt.players)))
					for _, g := range games {
						add(won, true, g, "p1")
					}
					rate := won[true].rate()
					t.Logf("wins %.2fx its share of %d games", rate, len(games))
					if rate < k.low || rate >= k.high {
						t.Errorf("want between %.2f and %.2f", k.low, k.high)
					}
				})
			}
		}
	})
}

// TestGangingUp has everybody put their last money against whoever is in front, to see how much that player can lose at once.
func TestGangingUp(t *testing.T) {
	eachRace(t, func(t *testing.T, rt raceTable) {
		for _, length := range pickedBy("RACE_LENGTH", []string{raceNormal}) {
			t.Run(length, func(t *testing.T) {
				rt.length, rt.kinds = length, map[string]kind{}
				for i := range rt.players {
					rt.kinds[fmt.Sprintf("p%d", i)] = kind{move: againstTheLeader}
				}
				tables := racesOf(rt, setting("RACE_GAMES", raceFirstSize*rt.players))
				lost := make([]int, len(tables))
				for i := range tables {
					front := ""
					tables[i].watch = func(g *Game) {
						if g.lastQuestion() && front == "" {
							front = withHands(g.standings())
						}
						if g.state.Result != nil && front != "" {
							for _, o := range g.state.Result.Quarters {
								if o.WasID == front && o.RunnerID != front {
									lost[i]++
								}
							}
						}
					}
				}
				still, times := 0, map[int]int{}
				for i, g := range playRaces(t, tables) {
					times[lost[i]]++
					if g.won(g.aheadLast) {
						still++
					}
				}
				t.Logf("whoever was in front lost so many quarters to the last money: %v; and still won %.1f%%", times, outOf(still, len(tables)))
			})
		}
	})
}

// againstTheLeader takes any quarter that it could from whoever is in front, drawn by chance.
func againstTheLeader(g *Game, p *Player, a Action) Action {
	if !g.lastQuestion() {
		return a
	}
	first, open := g.leaderBut(p), []int{}
	for q := 1; q <= quarterCount; q++ {
		if g.runnerOf(q) == first && g.wouldWin(p, q, p.backing.strength()) {
			open = append(open, q)
		}
	}
	if len(open) == 0 {
		return a
	}
	return Action{Type: "backQuarter", Option: open[g.rng.IntN(len(open))]}
}
