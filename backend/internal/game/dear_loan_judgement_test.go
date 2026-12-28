package game

import "testing"

// Tables are played at once, and each has room for chance: with these many games a share of the wins is known to within four or five points.
const (
	dearGames    = 800
	exploitGames = 400
)

func between(t *testing.T, what string, got, low, high float64) {
	t.Helper()
	t.Logf("%s: %.2f", what, got)
	if got < low || got > high {
		t.Errorf("%s: %.2f, want %.2f to %.2f", what, got, low, high)
	}
}

// Nobody is told that a loan is a bad idea, so it has to be true in play. Saying yes to everything on borrowed money should usually lose
// to choosing, and sometimes win. Most loans that leave somebody losing money every month should end badly, and some should come good.
func TestRecklessBorrowingUsuallyLoses(t *testing.T) {
	manyGames(t)
	t.Run("two players", func(t *testing.T) {
		t.Parallel()
		r := contest(t, dearGames, asBot, reckless)
		between(t, "reckless wins", r[1].winRate(), 20, 43)
		between(t, "loans that lose money each month and sink", r[1].sunkRate(), 50, 88)
		between(t, "fresh starts a bot", r[0].freshEach(), 0, 0.03)
		between(t, "fresh starts a reckless player", r[1].freshEach(), 0.2, 2.5)
	})
	t.Run("four players", func(t *testing.T) {
		t.Parallel()
		r := contest(t, dearGames, asBot, asBot, reckless, reckless)
		between(t, "reckless pair wins", r[2].winRate()+r[3].winRate(), 20, 50)
	})
}

// Using it with judgement should be neither a must nor a trap.
func TestBorrowingBeyondTheBankIsAChoice(t *testing.T) {
	manyGames(t)
	t.Parallel()
	r := contest(t, dearGames, asBot, bankOnly)
	between(t, "bots that use it, against bots that do not", r[0].winRate(), 47, 56)
}

// Each of these looked like a way to make money out of the lender.
func TestOneQuestionLoansCannotBeMilked(t *testing.T) {
	manyGames(t)
	for _, c := range []struct {
		name string
		play policy
		most float64
	}{
		{"going under on purpose, once", goUnder(1, false), 49},
		{"going under with the job's debts cleared by the bank", goUnderClear(1), 49},
		{"going under with a wedding paid for", goUnder(1, true), 49},
		{"going under again and again", goUnder(100, false), 20},
		{"betting on a company for a turn", flutter, 47},
		{"all in on the first turn", allIn, 47},
	} {
		t.Run(c.name, func(t *testing.T) {
			t.Parallel()
			between(t, c.name+" wins", contest(t, exploitGames, asBot, c.play)[1].winRate(), 0, c.most)
		})
	}
}
