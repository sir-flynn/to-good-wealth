package game

import (
	"fmt"
	"maps"
	"math"
	"slices"
	"testing"
)

// raceRounds are how many rounds a game is meant to take, for each length and number of players.
var raceRounds = map[string]map[int]int{
	raceShort:  {2: 40, 3: 37, 4: 35, 6: 31},
	raceNormal: {2: 55, 3: 51, 4: 48, 6: 43},
	raceLong:   {2: 75, 3: 69, 4: 66, 6: 60},
}

// firstsMayWin is how often, in percent, the first to a dream may go on to win at each size of table.
var firstsMayWin = map[int]int{2: 75, 3: 68, 4: 60, 6: 50}

// figure is one measure of a set of games, with whether it is where it is meant to be.
type figure struct {
	name, got, want string
	at              float64
	ok              bool
}

// winShare is how often each kind of player won, against how often they would have if it made no difference.
type winShare struct {
	won  float64
	fair float64
	of   int
}

func (s winShare) rate() float64 { return s.won / max(s.fair, 1e-9) }

// unfairness is how many times as often the best of some groups won as the worst. Groups too small to say anything are left out.
func unfairness[K comparable](groups map[K]*winShare, least int) (ratio float64, best, worst K, noise float64) {
	low, high := math.Inf(1), 0.0
	for k, s := range groups {
		if s.of < least {
			continue
		}
		if s.rate() < low {
			low, worst = s.rate(), k
		}
		if s.rate() > high {
			high, best = s.rate(), k
		}
	}
	if low == 0 || math.IsInf(low, 1) {
		return 0, best, worst, 0
	}
	noise = math.Sqrt(1/max(1, groups[best].won) + 1/max(1, groups[worst].won))
	return high / low, best, worst, noise
}

func add[K comparable](groups map[K]*winShare, k K, r raced, id string) {
	if groups[k] == nil {
		groups[k] = &winShare{}
	}
	s := groups[k]
	s.of++
	s.fair += 1 / float64(len(r.racers))
	if r.won(id) {
		s.won += 1 / float64(len(r.winners))
	}
}

func outOf(n, of int) float64 { return 100 * float64(n) / float64(max(1, of)) }

func quantile(values []int, per int) int {
	if len(values) == 0 {
		return 0
	}
	slices.Sort(values)
	return values[min(len(values)-1, len(values)*per/100)]
}

// figures works out every measure of the design for one set of games at one length.
func figures(games []raced, length string) []figure {
	var out []figure
	note := func(name string, at float64, ok bool, want, got string, args ...any) {
		out = append(out, figure{name, fmt.Sprintf(got, args...), want, at, ok})
	}
	n := len(games)
	players := len(games[0].racers)
	var rounds, turns, again, gaps, named, last, idle []int
	ended, walked, called, callerWon, changed, dreams, firstWon, firstCalled := 0, 0, 0, 0, 0, 0, 0, 0
	rich, slept := 0, 0
	halves, halfWon, close, dreamless, level, events, busy, spare, fame := 0, 0, 0, 0, 0, 0, 0, 0, 0
	out90, nought, all, threes, planned, missed, dividends, opened := 0, 0, 0, 0, 0, 0, 0, 0
	biggest := 0.0
	problems, comebacks, by := 0, map[string]int{}, map[string]int{}
	seats, after, rest, jobs, wants := map[int]*winShare{}, map[int]*winShare{}, map[int]*winShare{}, map[string]*winShare{}, map[terms]*winShare{}
	frontLost, revealed, asked, taken, reopened, built, finished := 0, 0, 0, 0, 0, 0, map[string]int{}
	helped, living := map[bool][]int{}, map[bool]*winShare{}
	alike := map[string]map[bool][]int{} // the same by job
	for _, g := range games {
		if g.over {
			ended++
		} else {
			continue
		}
		rounds, turns = append(rounds, g.rounds), append(turns, g.turns)
		second := 0
		for _, r := range g.racers {
			second += r.seconds
		}
		again = append(again, second)
		if g.walked {
			walked++
		}
		if g.fame {
			fame++
		}
		if g.dreamRound > 0 {
			dreams++
			if g.won(g.firstDream) {
				firstWon++
			}
			if g.callRound > 0 && g.dreamRound <= g.callRound {
				firstCalled++
				gaps = append(gaps, g.callRound-g.dreamRound)
			}
		}
		if len(g.atCall) > 1 {
			if g.atCall[0].Total-g.atCall[1].Total <= closeEnough {
				close++
			}
			if !g.won(g.atCall[0].PlayerID) {
				changed++
			}
		}
		if g.ahead != "" && !g.won(g.ahead) {
			frontLost++
		}
		if g.aheadLast != "" {
			asked++
			if !g.won(g.aheadLast) {
				revealed++
			}
		}
		taken, reopened, built = taken+g.taken, reopened+g.reopened, built+g.parts
		for _, id := range g.finished {
			finished[id]++
		}
		if g.caller != "" {
			called++
			if g.won(g.caller) {
				callerWon++
			}
		}
		if g.halfway != "" {
			halves++
			if g.won(g.halfway) {
				halfWon++
			}
		}
		if g.shared {
			level++
		}
		if g.event {
			events++
		}
		busy, spare, problems = busy+g.busy, spare+g.spare, problems+g.problems
		idle, rich, slept = append(idle, g.idle...), rich+g.rich, slept+g.slept
		for _, r := range g.racers {
			all++
			if r.out {
				out90++
				add(living, r.dividends, g, r.id)
				if r.dividends {
					dividends++
				}
				helped[r.seconds > 0] = append(helped[r.seconds > 0], r.firstPayday)
				if alike[r.job] == nil {
					alike[r.job] = map[bool][]int{}
				}
				alike[r.job][r.seconds > 0] = append(alike[r.job][r.seconds > 0], r.firstPayday)
			}
			if r.total == 0 {
				nought++
			}
			if r.dreamed {
				named = append(named, r.nameAfterDream)
			}
			last = append(last, r.lastRungs)
			if r.lastRungs >= 3 {
				threes++
			}
			if r.lastRungs > 0 || r.missedRung {
				planned++
			}
			if r.missedRung {
				missed++
			}
			opened += r.lost
			for _, c := range r.comebacks {
				comebacks[c]++
			}
			add(seats, r.seat, g, r.id)
			add(after, r.afterCaller, g, r.id)
			if r.id != g.caller {
				add(rest, r.afterCaller, g, r.id)
			}
			add(jobs, r.job, g, r.id)
			add(wants, r.terms, g, r.id)
			if g.winners[0] == r.id {
				biggest += float64(r.biggest) / float64(max(1, r.total))
				by[r.by]++
				if !r.dreamed {
					dreamless++
				}
			}
		}
	}
	mid, goal := quantile(rounds, 50), raceRounds[length][players]
	note("F1 middle rounds", float64(mid), abs(mid-goal)*100 <= goal*15, fmt.Sprintf("%d, within 15%%", goal), "%d", mid)
	note("turns in all", float64(quantile(turns, 50)), true, "to report", "%d, %d of them second turns; %d minutes at 35 seconds each", quantile(turns, 50), quantile(again, 50), quantile(turns, 50)*35/60)
	slow := quantile(rounds, 90)
	note("F2 slowest tenth", float64(slow)/float64(max(1, mid)), slow*10 < mid*14, "under 1.4x the middle", "%d, %.2fx (slowest twentieth %d)", slow, float64(slow)/float64(max(1, mid)), quantile(rounds, 95))
	note("F3 never ended", float64(n-ended), ended == n, "none", "%d of %d", n-ended, n)
	note("F4 the flag walks", outOf(walked, ended), outOf(walked, ended) < 5, "under 5%", "%.1f%%", outOf(walked, ended))
	least := map[string]int{raceShort: 6, raceNormal: 9, raceLong: 9}[length]
	note("F5 rounds from the first dream to the call", float64(quantile(gaps, 50)), quantile(gaps, 50) >= least, fmt.Sprintf("at least %d", least), "%d (a tenth under %d; a dream before the call in %.0f%%)", quantile(gaps, 50), quantile(gaps, 10), outOf(firstCalled, ended))
	note("F6 out of The Grind by the end", outOf(out90, all), outOf(out90, all) >= 90, "at least 90%", "%.1f%%", outOf(out90, all))
	note("F7 finish on nought", outOf(nought, all), outOf(nought, all) < 3, "under 3%", "%.1f%%", outOf(nought, all))
	rate := outOf(callerWon, called)
	note("F8 whoever reaches the flag wins", rate, rate >= 65 && rate <= 80, "65 to 80%", "%.1f%%", rate)
	rate = outOf(changed, ended)
	note("F9 the lead changes from the call to the podium", rate, rate >= 15 && rate <= 30, "15 to 30%", "%.1f%%", rate)
	rate = outOf(frontLost, ended)
	fewest := 15.0
	if players == 2 {
		fewest = 10
	}
	note("E1 whoever is really in front at the call loses", rate, rate >= fewest && rate <= 30, fmt.Sprintf("%.0f to 30%%", fewest), "%.1f%%", rate)
	rate = outOf(revealed, asked)
	note("E2 whoever is in front at the last question loses", rate, rate < 30, "under 30%", "%.1f%% of %d", rate, asked)
	each := float64(taken) / float64(max(1, ended))
	note("E4 quarters taken from somebody", each, each >= 4, "at least 4 a game", "%.1f a game, and %.2f more with the last money", each, float64(reopened)/float64(max(1, ended)))
	note("E5 landmarks", float64(built)/float64(max(1, ended)), true, "to report", "%.1f parts a game; finished, in %% of games: ferry %.0f, tram %.0f, lookout %.0f, workshop %.0f", float64(built)/float64(max(1, ended)), outOf(finished[landmarkFerry], ended), outOf(finished[landmarkTram], ended), outOf(finished[landmarkLookout], ended), outOf(finished[landmarkWorkshop], ended))
	note("F10 the first to a dream wins", outOf(firstWon, dreams), outOf(firstWon, dreams) <= float64(firstsMayWin[players]), fmt.Sprintf("at most %d%%", firstsMayWin[players]), "%.1f%%", outOf(firstWon, dreams))
	note("F11 whoever leads half way to the flag wins", outOf(halfWon, halves), players != 4 || outOf(halfWon, halves) < 65, "under 65% with four", "%.1f%%", outOf(halfWon, halves))
	note("F12 the second is within 25 points at the call", outOf(close, ended), outOf(close, ended) >= 60, "at least 60%", "%.1f%%", outOf(close, ended))
	rate = outOf(dreamless, ended)
	note("F13 won without a dream", rate, rate >= 5 && rate <= 15, "5 to 15%", "%.1f%%", rate)
	biggest = 100 * biggest / float64(max(1, ended))
	note("F14 the winner's biggest source", biggest, biggest < 50, "under half of their points", "%.1f%% %v", biggest, by)
	note("F15 points for a name since the dream", float64(quantile(named, 50)), quantile(named, 50) < 10, "under 10", "%d", quantile(named, 50))
	note("F16 first place level before the tie rules", outOf(level, ended), outOf(level, ended) < 10, "under 10%", "%.1f%%", outOf(level, ended))
	note("F17 rungs climbed on the last turn", outOf(threes, all), quantile(last, 50) <= 1 && outOf(threes, all) < 2, "1, and three under 2%", "%d, and three or more %.1f%%", quantile(last, 50), outOf(threes, all))
	fair := func(name string, ratio float64, best, worst any, noise float64) {
		note(name, ratio, ratio > 0 && ratio < 1.6, "under 1.6x", "%.2fx, give or take %.2f (best %v, worst %v)", ratio, 2*noise*ratio, best, worst)
	}
	a, b, c, d := unfairness(seats, 0)
	fair("F18 by seat", a, b, c, d)
	a, b, c, d = unfairness(after, 0)
	fair("F18 by seat after whoever called", a, b, c, d)
	if players > 2 { // whoever called is ahead by then, so the seats can only be compared among the others
		a, b, c, d = unfairness(rest, 0)
		fair("F18 by seat after them, among the others", a, b, c, d)
	}
	jr, jb, jw, jn := unfairness(jobs, 50)
	fair("F19 by job", jr, jb, jw, jn)
	tr, tb, tw, tn := unfairness(wants, 50)
	fair("F20 by what the dream asks", tr, tb, tw, tn)
	with, without := quantile(helped[true], 50), quantile(helped[false], 50)
	note("F21 first payday outside after second turns", float64(with)/float64(max(1, without)), float64(with) < 1.25*float64(without), "under 1.25x the others'", "%.2fx (%s against %s, %d players)", float64(with)/float64(max(1, without)), pounds(with), pounds(without), len(helped[true]))
	ratio, of := 0.0, 0
	for _, a := range alike {
		if n := len(a[true]); n > 0 && len(a[false]) > 0 {
			ratio, of = ratio+float64(n*quantile(a[true], 50))/float64(max(1, quantile(a[false], 50))), of+n
		}
	}
	ratio /= float64(max(1, of))
	note("F21 the same, against others with the same job", ratio, true, "to report", "%.2fx", ratio)
	note("F24 the event arrives before the end", outOf(events, ended), outOf(events, ended) >= 80, "at least 80%", "%.1f%%", outOf(events, ended))
	if living[true] == nil {
		living[true] = &winShare{}
	}
	note("F25 leave mostly on dividends", outOf(dividends, out90), true, "to report", "%.1f%% of those who leave; they win %.2fx their share", outOf(dividends, out90), living[true].rate())
	note("A1 bots busy after the dream", outOf(busy, spare), outOf(busy, spare) >= 100.0/6, "1 turn in 6", "%.1f%% of %d turns", outOf(busy, spare), spare)
	note("A2 idle cash after the dream", float64(quantile(idle, 50))/10, quantile(idle, 50) < idlePaydays*10, "under 4 paydays", "%.1f paydays", float64(quantile(idle, 50))/10)
	note("turns with idle cash and something to work on", outOf(slept, rich), true, "to report: with little, the cash is idle for want of things to buy", "nothing done on %.1f%% of %d", outOf(slept, rich), rich)
	note("A3 rungs within reach that were taken", 100-outOf(missed, planned), outOf(missed, planned) <= 5, "at least 95%", "%.1f%% of %d", 100-outOf(missed, planned), planned)
	lost := 0
	for _, k := range slices.Sorted(maps.Keys(comebacks)) {
		lost += comebacks[k]
	}
	note("comebacks", float64(lost)/float64(ended), true, "to report", "%.2f a game, of %.2f open: %v", float64(lost)/float64(ended), float64(opened)/float64(ended), comebacks)
	note("fame, and problems", outOf(fame, ended), true, "20 to 27%", "%.1f%% of games; %.1f problems a game", outOf(fame, ended), float64(problems)/float64(ended))
	return out
}

func abs(n int) int { return max(n, -n) }

// show writes the figures out, and gives the names of those that are not where they are meant to be.
func show(t *testing.T, all []figure) (missed []string) {
	t.Helper()
	for _, f := range all {
		mark := "  "
		if !f.ok {
			mark, missed = "NO", append(missed, f.name)
		}
		t.Logf("%s %-48s %s   [%s]", mark, f.name, f.got, f.want)
	}
	return missed
}
