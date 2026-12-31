package game

import (
	"os"
	"regexp"
	"slices"
	"testing"
)

// checkBacking is part of checkInvariants.
func checkBacking(t *testing.T, g *Game) {
	t.Helper()
	if g.lastQuestion() && (g.state.Closing == nil || g.state.Closing.Left != 0 || g.player(g.state.TurnID) == nil) {
		t.Fatalf("the last question is up in the middle of a game: %+v", g.state.Closing)
	}
	for _, s := range g.state.Scores {
		if g.inPlay() && s.Quarters != 0 {
			t.Fatalf("quarters have been counted before the end: %+v", s)
		}
		if sum := s.Freedom + s.Dream + s.Empire + s.Reputation + s.Landmarks + s.Comebacks + s.Quarters; s.Total != max(0, sum) {
			t.Fatalf("a total of %d is not the sum of its parts, or has something in it that is only in hand: %+v", s.Total, s)
		}
	}
}

// atLastQuestion is a game whose last turn is over, with everybody being asked where their last money stands.
func atLastQuestion(t *testing.T, players int) *Game {
	t.Helper()
	g := newBotGame(t, 3, players)
	must(t, g.Start("p0"))
	g.startClosing(closingCalled, "")
	g.state.Closing.Left = 0
	last := g.state.Players[players-1]
	g.state.TurnID = last.ID
	waiting := []string{}
	for _, p := range g.state.Players {
		waiting = append(waiting, p.ID)
	}
	g.state.Card, g.state.Phase, g.state.Waiting = &Card{ID: "backing", Kind: kindBacking, Title: content().backing.Title, Body: content().backing.Body}, phaseCard, waiting
	checkInvariants(t, g)
	return g
}

// everyMove is each type of move there is, read from the rules themselves so that a new one cannot be forgotten.
func everyMove(t *testing.T) []string {
	t.Helper()
	source, err := os.ReadFile("turn.go")
	must(t, err)
	var moves []string
	for _, m := range regexp.MustCompile(`(?m)^\tcase "(\w+)":|a\.Type == "(\w+)"`).FindAllStringSubmatch(string(source), -1) {
		moves = append(moves, m[1]+m[2])
	}
	slices.Sort(moves)
	return slices.Compact(moves)
}

func TestNothingElseHappensDuringTheLastQuestion(t *testing.T) {
	moves := everyMove(t)
	for _, known := range []string{"invest", "divest", "tellMinistry", "backQuarter", "done", "vote", "callTime"} {
		if !slices.Contains(moves, known) {
			t.Fatalf("%s is not among the moves: %v", known, moves)
		}
	}
	for _, move := range moves {
		if move == "done" || move == "backQuarter" {
			continue
		}
		g := atLastQuestion(t, 3)
		for _, p := range g.state.Players {
			for option := range 3 {
				before := snapshot(t, g)
				if g.Apply(p.ID, Action{Type: move, Option: option, Dice: 1}) == nil {
					t.Errorf("%s could still %s", p.ID, move)
				}
				if snapshot(t, g) != before {
					t.Errorf("%s changed something", move)
				}
			}
		}
	}
}

func TestTheLastAnswerEndsTheGame(t *testing.T) {
	g := atLastQuestion(t, 3)
	turns, round := g.state.TurnNo, g.state.Race.Round
	for i, p := range slices.Clone(g.state.Players) {
		equal(t, "over before everybody has answered", g.state.Phase == phaseOver, false)
		equal(t, "still waited for", len(g.state.Waiting), 3-i)
		must(t, g.Apply(p.ID, Action{Type: "done"}))
	}
	equal(t, "phase", g.state.Phase, phaseOver)
	equal(t, "turns", g.state.TurnNo, turns)
	equal(t, "rounds", g.state.Race.Round, round)
	if g.state.Result == nil {
		t.Fatal("nothing was counted")
	}
}

func TestLeavingDuringTheLastQuestionStartsNoRound(t *testing.T) {
	for _, leaves := range []int{0, 2} { // somebody else, and whoever had the last turn
		g := atLastQuestion(t, 3)
		turns := g.state.TurnNo
		g.RemovePlayer(g.state.Players[leaves].ID)
		checkInvariants(t, g)
		equal(t, "still asking", g.lastQuestion(), true)
		equal(t, "waited for", len(g.state.Waiting), 2)
		for _, id := range slices.Clone(g.state.Waiting) {
			must(t, g.Apply(id, Action{Type: "done"}))
		}
		equal(t, "phase", g.state.Phase, phaseOver)
		equal(t, "turns", g.state.TurnNo, turns)
	}
}

func TestTheLastToAnswerMayLeaveInstead(t *testing.T) {
	g := atLastQuestion(t, 3)
	last := g.state.TurnID
	for _, id := range slices.Clone(g.state.Waiting) {
		if id != last {
			must(t, g.Apply(id, Action{Type: "done"}))
		}
	}
	g.RemovePlayer(last)
	equal(t, "phase", g.state.Phase, phaseOver)
	checkInvariants(t, g)
}

func TestEveryWayToTheEndGoesPastTheLastQuestion(t *testing.T) {
	for _, file := range []string{"calling.go", "closing.go", "roster.go", "turn.go"} {
		source, err := os.ReadFile(file)
		must(t, err)
		want := map[string]int{"closing.go": 1, "turn.go": 1}[file] // in endGame, and once the question has been answered
		equal(t, file+" counts at once", len(regexp.MustCompile(`g\.finish\(\)`).FindAll(source, -1)), want)
	}
}
