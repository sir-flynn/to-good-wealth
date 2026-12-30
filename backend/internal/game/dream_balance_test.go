//go:build balance

package game

import (
	"fmt"
	"math"
	"os"
	"slices"
	"strconv"
	"sync"
	"testing"
)

// dreamRecord is how one dream did over many games.
type dreamRecord struct {
	picks, won, owners int
	early, twice       int     // owners for whom it had done something by their third payday, and twice by the end
	money, points      float64 // on average, in percent of a best payday, and on their name
	paydays, trusted   int
}

func (r *dreamRecord) add(o dreamRecord) {
	r.picks, r.won, r.owners = r.picks+o.picks, r.won+o.won, r.owners+o.owners
	r.early, r.twice, r.paydays, r.trusted = r.early+o.early, r.twice+o.twice, r.paydays+o.paydays, r.trusted+o.trusted
	r.money, r.points = r.money+o.money, r.points+o.points
}

func (r *dreamRecord) rate() float64 { return float64(r.won) * 100 / float64(max(1, r.picks)) }

// dreamGames plays bots with dreams drawn at random, each as likely as any other, and says how each dream did. Without lives, dreams do
// nothing for anybody once they are bought, on the same seeds.
func dreamGames(t *testing.T, from, games uint64, players int, lives bool) map[string]*dreamRecord {
	t.Helper()
	records := map[string]*dreamRecord{}
	for _, d := range content().dreams {
		records[d.ID] = &dreamRecord{}
	}
	for seed := from; seed < from+games; seed++ {
		g := newBotGame(t, seed, players)
		for _, p := range g.state.Players {
			must(t, g.SetDream(p.ID, content().dreams[g.rng.IntN(len(content().dreams))].ID))
		}
		must(t, g.Start("p0"))
		early, trusted := map[string]bool{}, map[string]bool{}
		for g.inPlay() && g.state.TurnNo <= players*simTurnsPerPlayer {
			id := g.Pending()[0]
			if !lives {
				g.player(id).DreamLife = nil
			}
			a := g.BotAction(id)
			if err := g.Apply(id, a); err != nil {
				t.Fatalf("seed %d: bot move %+v refused: %v", seed, a, err)
			}
			for _, p := range g.state.Players {
				if l := p.DreamLife; l != nil && l.Paydays <= 3 {
					early[p.ID] = l.acts > 0
					if l.Paydays == 0 {
						trusted[p.ID] = p.called(nameTrusted)
					}
				}
			}
		}
		for _, p := range g.state.Players {
			r := records[p.DreamID]
			r.picks++
			if g.state.WinnerID == p.ID {
				r.won++
			}
			if l := p.DreamLife; l != nil {
				r.owners++
				r.paydays += l.Paydays
				r.money += float64(l.Money) * 100 / float64(p.Scale)
				r.points += float64(l.Points)
				if early[p.ID] {
					r.early++
				}
				if trusted[p.ID] {
					r.trusted++
				}
				if l.acts > 1 {
					r.twice++
				}
			}
		}
	}
	return records
}

// TestNoDreamIsTheObviousChoice holds the best dream to 1.6 times the wins of the worst. With thirty-one of them, luck alone would spread
// them out, so it takes a great many games. DREAM_GAMES says how many, and DREAM_LIVES=off has dreams do nothing, to compare with.
func TestNoDreamIsTheObviousChoice(t *testing.T) {
	games := uint64(18_000)
	if n, err := strconv.Atoi(os.Getenv("DREAM_GAMES")); err == nil {
		games = uint64(n)
	}
	lives := os.Getenv("DREAM_LIVES") != "off"
	for _, players := range []int{2, 4} {
		t.Run(fmt.Sprintf("%d players", players), func(t *testing.T) {
			const parts = 12
			all := map[string]*dreamRecord{}
			var mutex sync.Mutex
			t.Run("games", func(t *testing.T) {
				for part := range uint64(parts) {
					t.Run(strconv.Itoa(int(part)), func(t *testing.T) {
						t.Parallel()
						some := dreamGames(t, part*games/parts, games/parts, players, lives)
						mutex.Lock()
						defer mutex.Unlock()
						for id, r := range some {
							if all[id] == nil {
								all[id] = &dreamRecord{}
							}
							all[id].add(*r)
						}
					})
				}
			})
			order := slices.Clone(content().dreams)
			slices.SortFunc(order, func(a, b Dream) int { return int(1e4 * (all[b.ID].rate() - all[a.ID].rate())) })
			for _, d := range order {
				r := all[d.ID]
				n := float64(max(1, r.owners))
				share := func(k int) int { return k * 100 / max(1, r.owners) }
				t.Logf("%-22s won %4.1f%% ±%.1f of %d | %.0fk %2d stamps | owners %2d%% paydays %.1f | early %3d%% twice %3d%% | money %3.0f%% points %+.1f | trusted %d%%",
					d.ID, r.rate(), 2*math.Sqrt(r.rate()*(100-r.rate())/float64(r.picks)), r.picks, float64(d.Price)/1000, d.Stamps,
					r.owners*100/r.picks, float64(r.paydays)/n, share(r.early), share(r.twice), r.money/n, r.points/n, share(r.trusted))
			}
			best, worst := all[order[0].ID].rate(), all[order[len(order)-1].ID].rate()
			t.Logf("the best wins %.2f times as often as the worst", best/worst)
			if best > worst*1.6 {
				t.Errorf("%s is the obvious choice", order[0].Name)
			}
		})
	}
}
