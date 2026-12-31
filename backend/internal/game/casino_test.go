package game

import (
	"slices"
	"strings"
	"testing"
)

// atCasino puts the current player at the table with a payday of 100,000, so that the stakes are 5,000, 20,000 and 50,000.
func atCasino(t *testing.T, cash int) (*Game, *Player, *CasinoCard) {
	t.Helper()
	g := table(t, 2)
	p := current(g)
	sendOut(p, cash)
	g.openCasino(p)
	return g, p, g.state.Card.Casino
}

// spun rigs the wheel to stop on a number, and bets.
func spun(t *testing.T, g *Game, p *Player, ball int, a Action) {
	t.Helper()
	for seed := uint64(0); ; seed++ {
		if freshDice(seed).IntN(wheelNumbers) == ball {
			g.rng = freshDice(seed)
			break
		}
	}
	a.Type = "bet"
	do(t, g, p, a)
	equal(t, "ball", g.state.Card.Casino.Last.Ball, ball)
}

func TestAnEveningAtTheCasino(t *testing.T) {
	g, p, c := atCasino(t, 100_000)
	equal(t, "stakes", slices.Equal(c.Stakes, []int{5_000, 20_000, 50_000}), true)
	equal(t, "the most to win", c.Most, 500_000)

	spun(t, g, p, 18, Action{Option: 0, Qty: 1, Amount: 20_000})
	equal(t, "out of their own pocket", p.Cash, 80_000)
	equal(t, "left on the table", c.Table, 40_000)
	equal(t, "up", c.Net, 20_000)
	equal(t, "the house", g.state.House, -20_000)
	told(t, g, Happening{Kind: saysCasinoSpin, PlayerID: p.ID, Amount: 20_000, Result: "won", Shot: shotFree})

	spun(t, g, p, 13, Action{Option: 1, Qty: 2, Amount: 40_000})
	equal(t, "nothing more from their pocket", p.Cash, 80_000)
	equal(t, "three times as much", c.Table, 120_000)
	equal(t, "up", c.Net, 100_000)
	equal(t, "left to win", c.Most, 400_000)

	spun(t, g, p, 0, Action{Option: 0, Qty: 2, Amount: 50_000})
	equal(t, "zero is the house's", c.Last.Won, 0)
	equal(t, "cash", p.Cash, 30_000)
	equal(t, "spins", c.Spins, 1)

	do(t, g, p, Action{Type: "done"})
	equal(t, "home with the table", p.Cash, 150_000)
	equal(t, "still theirs to read", g.state.TurnID, p.ID)
	// A 37th of each stake: 20,000, 40,000 and 50,000.
	equal(t, "the lesson", strings.Contains(c.Lesson, "£2,972"), true)
	equal(t, "the house", g.state.House, -50_000)
	told(t, g, Happening{Kind: saysCasinoLeft, PlayerID: p.ID, Amount: 50_000, Shot: shotFree})
	refused(t, g.Apply(p.ID, Action{Type: "bet", Qty: 1, Amount: 5_000}))
	do(t, g, p, Action{Type: "done"})
	equal(t, "next turn", g.state.TurnID != p.ID && g.state.Phase == phaseRoll, true)
	equal(t, "cash", p.Cash, 150_000)
}

func TestWalkingPastTheCasino(t *testing.T) {
	g, p, _ := atCasino(t, 100_000)
	do(t, g, p, Action{Type: "done"})
	equal(t, "one press", g.state.TurnID != p.ID, true)
	equal(t, "and it costs nothing", p.Cash, 100_000)
}

func TestWhatTheCasinoTurnsDown(t *testing.T) {
	g, p, c := atCasino(t, 20_000)
	before := snapshot(t, g)
	for _, a := range []Action{
		{Option: -1, Qty: 1, Amount: 5_000}, {Option: 3, Qty: 1, Amount: 5_000},
		{Option: 0, Qty: 0, Amount: 5_000}, {Option: 0, Qty: 3, Amount: 5_000}, {Option: 1, Qty: 4, Amount: 5_000}, {Option: 2, Qty: -1, Amount: 5_000}, {Option: 2, Qty: 37, Amount: 5_000},
		{Option: 0, Qty: 1, Amount: 0}, {Option: 0, Qty: 1, Amount: -5_000}, {Option: 0, Qty: 1, Amount: 6_000}, {Option: 0, Qty: 1, Amount: 50_000}, {Option: 2, Qty: 1, Amount: 1<<63 - 1},
	} {
		a.Type = "bet"
		refused(t, g.Apply(p.ID, a))
	}
	refused(t, g.Apply(after(g, p).ID, Action{Type: "bet", Qty: 1, Amount: 5_000}))
	refused(t, g.Apply(p.ID, Action{Type: "buy"}))
	equal(t, "nothing has changed", snapshot(t, g), before)
	c.Spins = 0
	refused(t, g.Apply(p.ID, Action{Type: "bet", Qty: 1, Amount: 5_000}))

	g = table(t, 2)
	refused(t, g.Apply(current(g).ID, Action{Type: "bet", Qty: 1, Amount: 5_000}))
}

func TestAnEveningCanOnlyWinSoMuch(t *testing.T) {
	g, p, c := atCasino(t, 100_000)
	spun(t, g, p, 7, Action{Option: 2, Qty: 7, Amount: 50_000}) // which would have won 1,750,000
	equal(t, "five paydays", c.Net, 500_000)
	equal(t, "nothing left to win", c.Most, 0)
	refused(t, g.Apply(p.ID, Action{Type: "bet", Qty: 1, Amount: 5_000}))
	do(t, g, p, Action{Type: "done"})
	equal(t, "home", p.Cash, 600_000)
}

func TestTheOddsAreAsPrinted(t *testing.T) {
	for _, b := range casinoBets {
		low, high := b.places()
		for on := low; on <= high; on++ {
			wins := 0
			for ball := range wheelNumbers {
				if b.wins(on, ball) {
					wins++
				}
			}
			equal(t, b.Kind, wins, b.In)
		}
		equal(t, "brings back 36 of 37", b.In*(b.Pays+1), wheelNumbers-1)
	}
	g, p, c := atCasino(t, 5_000)
	seen := map[int]int{}
	for range 37_000 {
		g.spin(p, c, casinoBets[0], 1, 1)
		seen[c.Last.Ball]++
	}
	equal(t, "every number comes up", len(seen), wheelNumbers)
	for ball, n := range seen {
		if n < 850 || n > 1_150 {
			t.Errorf("%d came up %d times in 37,000", ball, n)
		}
	}
}

func TestTheCasinoIsNotAHabit(t *testing.T) {
	g, p, _ := atCasino(t, 1_000_000)
	for turn := 1; turn <= casinoEvery; turn++ {
		equal(t, "open", g.casinoOpen(p), false)
		p.Pos = 1
		g.moveOuter(p, 1)
	}
	equal(t, "open again", g.casinoOpen(p), true)
	p.Cash = 4_999
	equal(t, "no use to somebody who cannot bet", g.casinoOpen(p), false)
}

func TestBotsAtTheCasino(t *testing.T) {
	t.Parallel()
	for style, want := range map[string][2]int{styleProvocateur: {60, 74}, styleRecluse: {5, 15}} {
		played := 0
		for seed := range uint64(1_000) {
			g, p, c := atCasino(t, 100_000)
			g.rng, p.Style = freshDice(seed), style
			for g.state.TurnID == p.ID {
				a := g.BotAction(p.ID)
				if a.Type == "bet" {
					equal(t, "a small one", a.Amount, c.Stakes[0])
				}
				do(t, g, p, a)
			}
			if bets := CasinoSpins - c.Spins; bets > botMostBets {
				t.Fatalf("%d bets in an evening", bets)
			} else if bets > 0 {
				played++
			}
		}
		if percent := played / 10; percent < want[0] || percent > want[1] {
			t.Errorf("a %s played %d%% of the time", style, percent)
		}
	}
}

func casinoLines() []string {
	c := content().casino
	return slices.Concat([]string{c.Title}, c.Bodies, c.Up, c.Down, c.Level)
}

func TestTheCasinoHasItsWords(t *testing.T) {
	c := content().casino
	for _, lines := range [][]string{c.Bodies, c.Up, c.Down, c.Level} {
		if len(lines) == 0 {
			t.Fatal("something is missing")
		}
	}
	for _, line := range slices.Concat(c.Up, c.Down, c.Level) {
		if !strings.Contains(line, "{loss}") || strings.Contains(line, "nearly") {
			t.Errorf("%q does not say what it costs", line)
		}
	}
}

// checkCasino is part of the invariants every random game is held to.
func checkCasino(t *testing.T, g *Game) {
	t.Helper()
	if g.state.Card == nil || g.state.Card.Casino == nil {
		return
	}
	c, p := g.state.Card.Casino, current(g)
	if c.Spins < 0 || c.Spins > CasinoSpins || c.Table < 0 || c.Most < 0 || c.Net > casinoMost*p.Scale || (c.Lesson != "" && (c.Table > 0 || c.Last == nil)) {
		t.Fatalf("impossible evening: %+v", c)
	}
}
