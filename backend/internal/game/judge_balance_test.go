//go:build balance

package game

import (
	"math"
	"os"
	"slices"
	"strconv"
	"testing"
)

// scores are what one way of playing got over many games.
type scores struct {
	all, luck, points  []float64 // of the games with a score, in the same order
	fewer              []float64 // with 8 choices or 9, what they would have scored
	games              int
	judged             []int
	stake, lost, count map[string]int
}

func meanAndSpread(all []float64) (mean, sd float64) {
	for _, v := range all {
		mean += v / float64(len(all))
	}
	for _, v := range all {
		sd += (v - mean) * (v - mean) / float64(len(all))
	}
	return mean, math.Sqrt(sd)
}

// goTogether is the correlation between two lists, and how much the first moves with one more of the second.
func goTogether(a, b []float64) (r, slope float64) {
	ma, sa := meanAndSpread(a)
	mb, sb := meanAndSpread(b)
	for i := range a {
		r += (a[i] - ma) * (b[i] - mb) / float64(len(a)) / sa / sb
	}
	return r, r * sa / sb
}

func scoreOf(r *Choosing) float64 {
	stake, lost := 0, 0
	for _, k := range r.Kinds {
		stake, lost = stake+k.Stake, lost+k.Lost
	}
	return 100 - 100*float64(lost)/float64(stake)
}

// betterByChance is how often the average of so many games beats that of so many others by this much for somebody who has not changed.
func betterByChance(sd float64, games int, by float64) float64 {
	return math.Erfc(by/(sd*math.Sqrt(2/float64(games)))/math.Sqrt2) / 2
}

// beats is how often one of the first is higher than one of the second. A tie counts as half.
func beats(a, b []float64) float64 {
	won := 0.0
	for _, x := range a {
		for _, y := range b {
			if x > y {
				won++
			} else if x == y {
				won += 0.5
			}
		}
	}
	return won / float64(len(a)*len(b))
}

// TestTheJudgeKnowsCareFromLuck plays the same tables with careful and careless bots, and compares the scores for choosing. JUDGE_GAMES sets
// how many games it plays and JUDGE_PLAYERS how many sit at each.
func TestTheJudgeKnowsCareFromLuck(t *testing.T) {
	games := 1_000
	if n, err := strconv.Atoi(os.Getenv("JUDGE_GAMES")); err == nil {
		games = n
	}
	ways := []struct {
		name string
		play policy
	}{{"careful", careful}, {"bot", asBot}, {"half careful", mostly(careful, careless, 5)}, {"careless", careless}, {"says yes", saysYes}}
	players := 4
	if n, err := strconv.Atoi(os.Getenv("JUDGE_PLAYERS")); err == nil {
		players = n
	}
	const parts = 8
	found := make([][]scores, parts)
	t.Run("games", func(t *testing.T) {
		for part := range parts {
			t.Run(strconv.Itoa(part), func(t *testing.T) {
				t.Parallel()
				found[part] = make([]scores, len(ways))
				for i := range ways {
					found[part][i] = scores{stake: map[string]int{}, lost: map[string]int{}, count: map[string]int{}}
				}
				for seed := part; seed < games; seed += parts {
					var seats []policy
					for i := range players {
						seats = append(seats, ways[(i+seed)%len(ways)].play)
					}
					g := playJudged(t, uint64(seed), seats...)
					for i := range players {
						s, p := &found[part][(i+seed)%len(ways)], g.player("p"+strconv.Itoa(i))
						r := p.chose.report
						if r == nil {
							continue
						}
						s.games++
						s.judged = append(s.judged, r.Judged)
						luck := 0.0
						for _, j := range p.chose.judged {
							luck += j.luck
						}
						if r.Score != nil {
							s.all, s.luck = append(s.all, float64(*r.Score)), append(s.luck, luck)
							s.points = append(s.points, float64(p.score(g).Total))
						} else if r.Judged >= enoughChoices-2 {
							s.fewer = append(s.fewer, scoreOf(r))
						}
						for _, k := range r.Kinds {
							s.count[k.Kind] += k.Judged
							s.stake[k.Kind] += k.Stake
							s.lost[k.Kind] += k.Lost
						}
					}
				}
			})
		}
	})
	means, chances := map[string]float64{}, map[string][]float64{}
	for i, w := range ways {
		var s scores
		s.stake, s.lost, s.count = map[string]int{}, map[string]int{}, map[string]int{}
		for part := range parts {
			f := found[part][i]
			s.all, s.luck, s.judged, s.games = append(s.all, f.all...), append(s.luck, f.luck...), append(s.judged, f.judged...), s.games+f.games
			s.points, s.fewer = append(s.points, f.points...), append(s.fewer, f.fewer...)
			for k := range f.stake {
				s.stake[k], s.lost[k], s.count[k] = s.stake[k]+f.stake[k], s.lost[k]+f.lost[k], s.count[k]+f.count[k]
			}
		}
		mean, sd := meanAndSpread(s.all)
		r, slope := goTogether(s.all, s.luck)
		_, lucky := meanAndSpread(s.luck)
		means[w.name], chances[w.name] = mean, s.all
		won, _ := goTogether(s.all, s.points)
		few, fewSpread := meanAndSpread(s.fewer)
		t.Logf("%-12s one or two choices short of a score %.1f, spread %.1f, over %d games; together with the points in the game %.3f; ten games against ten differ by 10 one time in %.0f by chance", w.name, few, fewSpread, len(s.fewer), won, 1/max(1e-6, betterByChance(sd, 10, 10)))
		slices.Sort(s.judged)
		t.Logf("%-12s score %.1f, spread %.1f, over %d of %d games; judged: median %d, p10 %d; luck spread %.1f paydays, together with the score %.3f, slope %.2f", w.name, mean, sd, len(s.all), s.games, s.judged[len(s.judged)/2], s.judged[len(s.judged)/10], lucky, r, slope)
		for _, k := range choiceKinds {
			if s.stake[k] > 0 {
				t.Logf("    %-9s %.1f a game, weight %.2f each, gives up %.0f%%", k, float64(s.count[k])/float64(s.games), float64(s.stake[k])/100/float64(s.count[k]), 100*float64(s.lost[k])/float64(s.stake[k]))
			}
		}
		if math.Abs(r) > 0.1+3/math.Sqrt(float64(len(s.all))) {
			t.Errorf("the score of %s goes with luck: %.2f", w.name, r)
		}
	}
	for _, pair := range [][2]string{{"careful", "bot"}, {"careful", "half careful"}, {"half careful", "careless"}, {"careful", "careless"}, {"careless", "says yes"}} {
		t.Logf("one game of %s beats one of %s %.0f%% of the time", pair[0], pair[1], 100*beats(chances[pair[0]], chances[pair[1]]))
	}
	if means["careful"] < means["careless"]+20 || means["careful"] < means["half careful"]+8 || means["half careful"] < means["careless"]+8 {
		t.Error("the judge hardly knows care from carelessness")
	}
}
