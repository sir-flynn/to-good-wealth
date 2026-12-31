//go:build balance

package game

import (
	"cmp"
	"fmt"
	"maps"
	"os"
	"slices"
	"strconv"
	"strings"
	"sync"
	"testing"
)

// flagsToTry are where the design would have the flags once there are parts to buy.
var flagsToTry = map[string]int{raceShort: 70, raceNormal: 85, raceLong: 95}

// building is what a number of games made of the landmarks. Many games add to it at once.
type building struct {
	sync.Mutex
	games               int
	parts, players      map[int]int    // how many had this many: games, and players
	last                int            // parts bought on a last turn
	done, uses, chances map[string]int // games in which each was finished, what it then did and how often it could have mattered at all
	rounds, prices      []int          // of the first part, and what each cost in tenths of a payday
	without, wonWithout int            // bots that gave their dream up on leaving The Grind, and those of them that won
}

func newBuilding() *building {
	return &building{parts: map[int]int{}, players: map[int]int{}, done: map[string]int{}, uses: map[string]int{}, chances: map[string]int{}}
}

// helpedBy names the landmark that a move has to do with, if any.
func helpedBy(g *Game, p *Player, a Action) string {
	c := g.state.Card
	switch {
	case a.Type == "improve":
		h := p.holding(a.HoldingID)
		if h.Works == nil && h.onlyToPutRight() {
			return landmarkWorkshop
		} else if h.Works == nil && h.Kind != kindBusiness {
			return landmarkTram
		}
	case c == nil || g.state.Phase != phaseCard || p.Ring != ringOuter:
	case a.Type == "buy" && c.Kind == kindVisit:
		return landmarkFerry
	case a.Type == "check" && c.Sayso:
		return landmarkLookout
	case a.Type == "answer" && c.Kind == kindRepair && c.Repair != nil && c.VAT == "" && a.Option != mendLeave:
		return landmarkWorkshop
	}
	return ""
}

// built sets a table up as one of the settings below, and has b watch it.
func (b *building) built(rt raceTable, how string, flag int) raceTable {
	first, begun, weighed := 0, false, map[string]bool{}
	watch := kind{move: func(g *Game, p *Player, a Action) Action {
		b.Lock()
		defer b.Unlock()
		if a.Type == "buildPart" {
			if first == 0 {
				first = g.state.Race.Round
				b.rounds = append(b.rounds, first)
			}
			b.prices = append(b.prices, g.partCost(p)*10/p.Scale)
			if g.lastLap() {
				b.last++
			}
		}
		if id := helpedBy(g, p, a); id != "" {
			b.chances[id]++
			if g.finished(id) {
				b.uses[id]++
			}
		}
		return a
	}}
	rt.kinds = map[string]kind{}
	for i := range rt.players {
		rt.kinds[fmt.Sprintf("p%d", i)] = watch
	}
	rt.watch = func(g *Game) {
		s := &g.state
		if !begun {
			begun = true
			s.Race.Flag, s.Race.Planted = flag, flag
			switch how {
			case "all", "giving-up":
			case "none":
				s.Landmarks = nil
			default: // only one of them does anything, or none of them, and the rest only bring points
				for i := range s.Landmarks {
					if s.Landmarks[i].ID != how {
						s.Landmarks[i].ID += "-for-show"
					}
				}
			}
			g.priceParts()
		}
		for _, p := range s.Players {
			if how == "giving-up" && p.EscapedTurn > 0 && !weighed[p.ID] { // as it would be if botsGiveUp were on
				weighed[p.ID] = true
				p.deeds.without = g.farFromDream(p)
			}
		}
		if s.Phase != phaseOver || s.Result == nil {
			return
		}
		b.Lock()
		defer b.Unlock()
		b.games++
		n := 0
		for _, l := range s.Landmarks {
			n += len(l.Parts)
			if l.Done > 0 {
				b.done[strings.TrimSuffix(l.ID, "-for-show")]++
			}
		}
		b.parts[n]++
		for _, p := range s.Players {
			b.players[g.partsOf(p.ID)]++
			if p.deeds.without {
				b.without++
				if slices.Contains(s.Result.WinnerIDs, p.ID) {
					b.wonWithout++
				}
			}
		}
	}
	return rt
}

func meanOf(counts map[int]int) float64 {
	sum, of := 0, 0
	for n, times := range counts {
		sum, of = sum+n*times, of+times
	}
	return float64(sum) / float64(max(1, of))
}

func (b *building) tell(t *testing.T) {
	t.Helper()
	t.Logf("   parts: %.1f a game, %.2f a player %v; %.2f a game on the last turn; the first in round %d (a tenth by %d); each cost %.1f paydays", meanOf(b.parts), meanOf(b.players), b.players, float64(b.last)/float64(max(1, b.games)), quantile(b.rounds, 50), quantile(b.rounds, 10), float64(quantile(b.prices, 50))/10)
	for _, id := range slices.SortedFunc(maps.Keys(b.chances), cmp.Compare[string]) {
		t.Logf("   %-9s finished in %.0f%% of games; helped %.2f times a game, of %.2f that it could have", id, outOf(b.done[id], b.games), float64(b.uses[id])/float64(max(1, b.games)), float64(b.chances[id])/float64(max(1, b.games)))
	}
	t.Logf("   gave up their dream: %.2f a game, who won %.0f%% of the time", float64(b.without)/float64(max(1, b.games)), outOf(b.wonWithout, b.without))
}

// TestWhatLandmarksDo plays the same seeds with landmarks and without, and with only one of them doing anything. EMPIRE_LANDMARKS chooses
// from all, none, points, ferry, tram, lookout, workshop and giving-up, where bots far from their dream do without it. EMPIRE_FLAG
// moves the flag, and the RACE_ settings choose the rest.
// It only reports: the figures are held to their aims where everything has come together.
func TestWhatLandmarksDo(t *testing.T) {
	for _, size := range chosen("RACE_PLAYERS", []string{"2", "4"}) {
		players, err := strconv.Atoi(size)
		must(t, err)
		for _, length := range chosen("RACE_LENGTH", []string{raceNormal}) {
			for _, how := range chosen("EMPIRE_LANDMARKS", []string{"none", "all"}) {
				t.Run(fmt.Sprintf("%d players, %s, %s", players, length, how), func(t *testing.T) {
					rt := raceTable{players: players, length: length, headStart: os.Getenv("RACE_START") != "without"}
					tables := racesOf(rt, setting("RACE_GAMES", raceFirstSize*players))
					b := newBuilding()
					for i := range tables {
						tables[i] = b.built(tables[i], how, setting("EMPIRE_FLAG", flagsToTry[length]))
					}
					show(t, figures(playRaces(t, tables), length))
					b.tell(t)
				})
			}
		}
	}
}

// TestNobodyWinsByBuildingAlone has one bot do without its dream from the start, among others that play as they always do.
func TestNobodyWinsByBuildingAlone(t *testing.T) {
	for _, size := range chosen("RACE_PLAYERS", []string{"2", "4"}) {
		players, err := strconv.Atoi(size)
		must(t, err)
		for _, length := range chosen("RACE_LENGTH", []string{raceNormal}) {
			t.Run(fmt.Sprintf("%d players, %s", players, length), func(t *testing.T) {
				rt := raceTable{players: players, length: length, headStart: true}
				tables, b, won := racesOf(rt, setting("RACE_GAMES", raceFirstSize*players)), newBuilding(), map[bool]*winShare{}
				for i := range tables {
					tables[i] = b.built(tables[i], "all", setting("EMPIRE_FLAG", flagsToTry[length]))
					tables[i].kinds["p1"] = kind{prepare: func(p *Player) { p.deeds.without = p.Ring == ringOuter }, move: skipsDream}
				}
				for _, g := range playRaces(t, tables) {
					add(won, true, g, "p1")
				}
				if rate := won[true].rate(); rate >= 1 {
					t.Errorf("won %.2fx its share, want under 1", rate)
				} else {
					t.Logf("won %.2fx its share", rate)
				}
			})
		}
	}
}
