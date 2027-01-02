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
	"testing"
)

const (
	raceFirstSize = 200 // games for each seat, for a first look. RACE_GAMES asks for more
	racesEnd      = 130 // rounds, where nothing calls the last lap
)

// setting reads a number for these runs from outside, so that one can be made longer, or played on other seeds.
func setting(name string, otherwise int) int {
	if n, err := strconv.Atoi(os.Getenv(name)); err == nil {
		return n
	}
	return otherwise
}

func pickedBy(name string, all []string) []string {
	if v := os.Getenv(name); v != "" {
		return strings.Split(v, ",")
	}
	return all
}

// racesOf sets up a number of games on seeds of their own, which are the same every time.
func racesOf(rt raceTable, games int) []raceTable {
	from := uint64(setting("RACE_SEED", 0))
	tables := make([]raceTable, games)
	for i := range tables {
		tables[i] = rt
		tables[i].seed = from + uint64(i)
	}
	return tables
}

// eachRace runs a test for every size of table, with the running start and without it.
func eachRace(t *testing.T, run func(t *testing.T, rt raceTable)) {
	for _, size := range pickedBy("RACE_PLAYERS", []string{"2", "3", "4", "6"}) {
		for _, start := range pickedBy("RACE_START", []string{"with", "without"}) {
			players, err := strconv.Atoi(size)
			must(t, err)
			t.Run(fmt.Sprintf("%d players, %s the running start", players, start), func(t *testing.T) {
				run(t, raceTable{players: players, headStart: start == "with"})
			})
		}
	}
}

// TestWhenEveryFlagWouldBeReached plays with no flag at all, to choose the flags from.
func TestWhenEveryFlagWouldBeReached(t *testing.T) {
	eachRace(t, func(t *testing.T, rt raceTable) {
		rt.upTo = racesEnd
		games := playRaces(t, racesOf(rt, setting("RACE_GAMES", raceFirstSize*rt.players)))
		for f := 50; f <= 150; f += flagStep {
			var rounds, dreams []int
			for _, g := range games {
				at := g.reached[f]
				if at == 0 {
					at = racesEnd
				}
				rounds = append(rounds, at+1) // with the round that everybody has after it
				if g.dreamRound > 0 && g.dreamRound <= at {
					dreams = append(dreams, at-g.dreamRound)
				}
			}
			t.Logf("flag %3d: half by round %3d, nine in ten by %3d, nineteen in twenty by %3d; %2d rounds after the first dream", f, quantile(rounds, 50), quantile(rounds, 90), quantile(rounds, 95), quantile(dreams, 50))
		}
	})
}

// TestTheRace plays every length at every size of table, and holds them to the figures of the design.
func TestTheRace(t *testing.T) {
	all := map[string][]raced{}
	defer func() { showTogether(t, all) }()
	eachRace(t, func(t *testing.T, rt raceTable) {
		for _, length := range pickedBy("RACE_LENGTH", []string{raceShort, raceNormal, raceLong}) {
			t.Run(length, func(t *testing.T) {
				rt.length = length
				games := playRaces(t, racesOf(rt, setting("RACE_GAMES", raceFirstSize*rt.players)))
				start := fmt.Sprintf("%s, running start %v", length, rt.headStart)
				all[start] = append(all[start], games...)
				if missed := show(t, figures(games, length)); len(missed) > 0 {
					t.Errorf("not where they are meant to be: %s", strings.Join(missed, "; "))
				}
			})
		}
	})
}

// showTogether gives how often each job and each kind of dream won over every size of table. One size alone has too few games to tell a job
// that is unfair from one that was unlucky.
func showTogether(t *testing.T, all map[string][]raced) {
	t.Helper()
	for _, start := range slices.Sorted(maps.Keys(all)) {
		jobs, wants := map[string]*winShare{}, map[terms]*winShare{}
		for _, g := range all[start] {
			for _, r := range g.racers {
				add(jobs, r.job, g, r.id)
				add(wants, r.terms, g, r.id)
			}
		}
		ratio, best, worst, noise := unfairness(jobs, 0)
		t.Logf("%s: jobs, all sizes together: %.2fx, give or take %.2f (best %s, worst %s)", start, ratio, 2*noise*ratio, best, worst)
		for _, job := range slices.SortedFunc(maps.Keys(jobs), func(a, b string) int { return cmp.Compare(jobs[b].rate(), jobs[a].rate()) }) {
			t.Logf("  %-26s %.2fx its share of %d", job, jobs[job].rate(), jobs[job].of)
		}
		ratio, _, _, noise = unfairness(wants, 0)
		t.Logf("%s: dreams, all sizes together: %.2fx, give or take %.2f", start, ratio, 2*noise*ratio)
		for _, d := range slices.SortedFunc(maps.Keys(wants), func(a, b terms) int { return a.price - b.price }) {
			t.Logf("  %s and %2d stamps %.2fx its share", pounds(d.price), d.stamps, wants[d].rate())
		}
	}
}

// TestWhatEachJobComesTo says where every job's points come from, and when it gets out, to see why one does better than another.
func TestWhatEachJobComesTo(t *testing.T) {
	eachRace(t, func(t *testing.T, rt raceTable) {
		for _, rt.length = range pickedBy("RACE_LENGTH", []string{raceNormal}) {
			won, all := map[string]*winShare{}, map[string][]racer{}
			for _, g := range playRaces(t, racesOf(rt, setting("RACE_GAMES", raceFirstSize*rt.players))) {
				for _, r := range g.racers {
					add(won, r.job, g, r.id)
					all[r.job] = append(all[r.job], r)
				}
			}
			t.Logf("%s: %-24s share   out  round second  payday     pays  total  %v", rt.length, "", partNames)
			for _, job := range content().professions {
				of := all[job.Name]
				var paydays, pays, rounds []int
				out, second, total, sources := 0, 0, 0, [len(partNames)]int{}
				for _, r := range of {
					if r.out {
						out++
						paydays, rounds = append(paydays, r.firstPayday), append(rounds, r.outRound)
					}
					if r.seconds > 0 {
						second++
					}
					pays, total = append(pays, r.pays), total+r.total
					for i, n := range r.sources {
						sources[i] += n
					}
				}
				each := ""
				for _, n := range sources {
					each += fmt.Sprintf(" %5.1f", float64(n)/float64(len(of)))
				}
				t.Logf("%s: %-24s %.2fx %4.0f%% %5d %5.0f%% %8d %8d %6.1f %s", rt.length, job.Name, won[job.Name].rate(), outOf(out, len(of)), quantile(rounds, 50), outOf(second, len(of)), quantile(paydays, 50), quantile(pays, 50), float64(total)/float64(len(of)), each)
			}
		}
	})
}

// TestNoWayOfPlayingWinsTooOften has one bot at a table play in a way of its own while the others play as they always do.
func TestNoWayOfPlayingWinsTooOften(t *testing.T) {
	for _, players := range []int{2, 4} {
		for _, k := range kinds {
			t.Run(fmt.Sprintf("%d players, %s", players, k.name), func(t *testing.T) {
				rt := raceTable{players: players, length: raceNormal, headStart: true, kinds: map[string]kind{"p1": k.kind}}
				games := playRaces(t, racesOf(rt, setting("RACE_GAMES", raceFirstSize*players)))
				won := map[bool]*winShare{}
				for _, g := range games {
					add(won, true, g, "p1")
				}
				rate, most := won[true].rate(), k.most
				t.Logf("won %.2fx their share", rate)
				if rate >= most {
					t.Errorf("won %.2fx their share, want under %.2f", rate, most)
				}
			})
		}
	}
}

// TestPointsAreWorthKnowingAbout has one bot that plays for points among others that do not, or nothing said by these games counts.
func TestPointsAreWorthKnowingAbout(t *testing.T) {
	deaf := kind{prepare: func(p *Player) { p.unaware = true }}
	rt := raceTable{players: 4, length: raceNormal, headStart: true, kinds: map[string]kind{"p0": deaf, "p2": deaf, "p3": deaf}}
	won := map[bool]*winShare{}
	for _, g := range playRaces(t, racesOf(rt, setting("RACE_GAMES", raceFirstSize*rt.players))) {
		add(won, true, g, "p1")
	}
	if rate := won[true].rate(); rate < 1.3 {
		t.Errorf("won %.2fx its share, want at least 1.3", rate)
	} else {
		t.Logf("won %.2fx its share", rate)
	}
}
