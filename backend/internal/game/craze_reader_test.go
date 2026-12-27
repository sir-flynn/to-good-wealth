package game

import (
	"math"
	"testing"
)

// reader is how somebody plays the three turns: how likely they are to give each answer to a card. It is told which answer doubles,
// so that good reading can be modelled.
type reader func(step int, turn crazeStep, v crazeVersion) []float64

func always(option int, answers int) []float64 {
	odds := make([]float64, answers)
	odds[option] = 1
	return odds
}

// rightThisOften opens with one answer to the clip, and then finds the one that doubles this often. Wrong answers are equally likely.
func rightThisOften(opening int, chance float64) reader {
	return func(step int, turn crazeStep, v crazeVersion) []float64 {
		if step == 0 {
			return always(opening, len(turn.Answers))
		}
		odds := make([]float64, len(turn.Answers))
		for i := range odds {
			odds[i] = (1 - chance) / float64(len(odds)-1)
		}
		odds[v.Doubles] = chance
		return odds
	}
}

func biggestPayment(_ int, turn crazeStep, _ crazeVersion) []float64 {
	best := 0
	for i, a := range turn.Answers {
		if a.Cash > turn.Answers[best].Cash {
			best = i
		}
	}
	return always(best, len(turn.Answers))
}

// fixedPlan never reads the card at all.
func fixedPlan(options ...int) reader {
	return func(step int, turn crazeStep, _ crazeVersion) []float64 {
		return always(options[step], len(turn.Answers))
	}
}

// crazeFate is where a way of playing leads, as percentages of the time, and the money it makes with whatever is left sold.
type crazeFate struct {
	rungs   [4]float64
	spoiled float64
	money   float64
}

func (f *crazeFate) follow(s crazeStory, how reader, step, rung int, chance, cash float64) {
	if step == len(s.Turns) {
		f.rungs[rung] += chance * 100
		f.money += chance * (cash + float64(content().craze.Ladder[rung].Sold))
		return
	}
	turn := s.Turns[step]
	for _, v := range turn.Versions {
		for option, odds := range how(step, turn, v) {
			a, here := turn.Answers[option], chance*odds/float64(len(turn.Versions))
			after := cash + float64(a.Cash)
			switch {
			case odds == 0:
			case a.Ends:
				f.rungs[rung] += here * 100
				f.money += here * after
			case v.Quiet != "" && option == crazeSign:
				f.spoiled += here * 100
				f.money += here * after
			case option == v.Doubles:
				f.follow(s, how, step+1, rung+1, here, after)
			default:
				f.follow(s, how, step+1, rung, here, after)
			}
		}
	}
}

func fateOf(how reader) crazeFate {
	f := crazeFate{}
	f.follow(content().craze.Stories[0], how, 0, 0, 1, 0)
	return f
}

func TestReadingTheCardsPaysBest(t *testing.T) {
	for _, want := range []struct {
		name                              string
		how                               reader
		forGood, hour, half, start, spoil float64
		money                             float64
	}{
		{"reads every card right", rightThisOften(0, 1), 100, 0, 0, 0, 0, 10_710},
		{"right 3 times in 4", rightThisOften(0, 0.75), 56, 33, 5, 0, 6, 8_550},
		{"right 6 times in 10", rightThisOften(0, 0.6), 36, 42, 12, 0, 10, 7_360},
		{"biggest payment", biggestPayment, 0, 8, 25, 17, 50, 7_250},
		{"sofas, then right 3 times in 4", rightThisOften(1, 0.75), 0, 56, 33, 5, 6, 7_680},
		{"guesses", rightThisOften(0, 1.0/3), 11, 39, 33, 0, 17, 5_440},
		{"most modest answer", fixedPlan(0, 1, 2), 17, 50, 33, 0, 0, 4_670},
	} {
		f := fateOf(want.how)
		t.Logf("%-32s for good %.0f%%, an hour %.0f%%, 30 minutes %.0f%%, 15 minutes %.0f%%, spoiled %.0f%%, £%.0f",
			want.name, f.rungs[3], f.rungs[2], f.rungs[1], f.rungs[0], f.spoiled, f.money)
		for i, pair := range [][2]float64{
			{f.rungs[3], want.forGood}, {f.rungs[2], want.hour}, {f.rungs[1], want.half}, {f.rungs[0], want.start}, {f.spoiled, want.spoil},
		} {
			if math.Abs(pair[0]-pair[1]) > 1 {
				t.Errorf("%s, column %d: %.1f%%, want %.0f%%", want.name, i, pair[0], pair[1])
			}
		}
		if math.Abs(f.money-want.money) > 50 {
			t.Errorf("%s makes £%.0f, want £%.0f", want.name, f.money, want.money)
		}
	}
	careful, best := fateOf(rightThisOften(0, 0.75)).money, 0.0
	for plan := range 27 {
		best = max(best, fateOf(fixedPlan(plan/9, plan/3%3, plan%3)).money)
	}
	t.Logf("the best fixed plan makes £%.0f, and a careful reader £%.0f", best, careful)
	if best >= careful {
		t.Errorf("a fixed plan makes £%.0f, which beats a careful reader on £%.0f", best, careful)
	}
}
