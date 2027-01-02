package game

import (
	"encoding/json"
	"os"
	"regexp"
	"slices"
	"strings"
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
	cash := make([]int, players)
	for i := range cash {
		cash[i] = 1_000_000
	}
	g, _ := asked(t, func(*Game, []*Player) {}, cash...)
	return g
}

// asked is a table in The Good Life that has had its last turn, with this much left to each and nothing but what set gives them.
func asked(t *testing.T, set func(*Game, []*Player), cash ...int) (*Game, []*Player) {
	t.Helper()
	g, players := quartered(t, len(cash))
	for i, p := range players {
		p.Cash, p.Reserved, p.Ministry = cash[i], 0, nil
	}
	set(g, players)
	g.startClosing(closingCalled, "")
	g.state.TurnID = players[len(players)-1].ID
	g.endGame()
	g.takeStock(g.state.TurnID)
	checkInvariants(t, g)
	return g, slices.Clone(players) // which stays as it is when somebody leaves
}

// nobodySays has everybody keep quiet about their last money, if they have been asked.
func nobodySays(t *testing.T, g *Game) {
	t.Helper()
	for g.lastQuestion() {
		must(t, g.Apply(g.state.Waiting[0], Action{Type: "done"}))
	}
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

func back(t *testing.T, g *Game, p *Player, quarter int) {
	t.Helper()
	must(t, g.Apply(p.ID, Action{Type: "backQuarter", Option: quarter}))
}

func opened(t *testing.T, g *Game, quarter int) Opened {
	t.Helper()
	if g.state.Result == nil || len(g.state.Result.Quarters) != quarterCount {
		t.Fatalf("the quarters have not been opened: %+v", g.state.Result)
	}
	return g.state.Result.Quarters[quarter-1]
}

func TestTheLastMoneyWinsAQuarter(t *testing.T) {
	g, p := asked(t, func(_ *Game, p []*Player) {
		thingIn(p[0], 4, 120_000)
		thingIn(p[1], 4, 20_000)
	}, 50_000, 2_000_009)
	equal(t, "run by, before the money", g.runnerOf(4), p[0].ID)
	equal(t, "what it counts as", g.Mine(p[1].ID).Backing.Strength, 200_000)
	back(t, g, p[1], 4)
	back(t, g, p[0], 4)
	old := opened(t, g, 4)
	equal(t, "was run by", old.WasID, p[0].ID)
	equal(t, "is run by", old.RunnerID, p[1].ID)
	equal(t, "strongest", old.Strengths[0], Strength{PlayerID: p[1].ID, Pays: 220_000, Money: 200_000})
	equal(t, "next", old.Strengths[1], Strength{PlayerID: p[0].ID, Pays: 125_000, Money: 5_000})
	equal(t, "its points", p[1].score(g).Quarters, 15)
	equal(t, "nothing is spent", p[1].Cash, 2_000_009)
	for _, s := range g.state.Result.Scores {
		equal(t, "in hand once they are counted", s.InHand, 0)
	}
	checkInvariants(t, g)
}

func TestLevelWithTheMoneyKeepsWhatTheyRan(t *testing.T) {
	g, p := asked(t, func(_ *Game, p []*Player) { thingIn(p[0], 2, 100_000) }, 500, 1_000_500)
	back(t, g, p[0], 2)
	back(t, g, p[1], 2)
	equal(t, "run by", opened(t, g, 2).RunnerID, p[0].ID)
	g, p = asked(t, func(*Game, []*Player) {}, 700_000, 700_000)
	back(t, g, p[0], 3)
	back(t, g, p[1], 3)
	equal(t, "a level one that nobody ran", opened(t, g, 3).RunnerID, "")
}

func TestTheMoneyFirstMakesUpForWhatLoses(t *testing.T) {
	g, p := asked(t, func(_ *Game, p []*Player) { thingIn(p[0], 1, -40_000) }, 1_000_000, 700_000)
	back(t, g, p[0], 1)
	back(t, g, p[1], 1)
	harbour := opened(t, g, 1)
	equal(t, "run by", harbour.RunnerID, p[1].ID)
	equal(t, "what is left of the other", harbour.Strengths[1].Pays, 60_000)
}

func TestWhoIsAsked(t *testing.T) {
	g, p := asked(t, func(_ *Game, p []*Player) {
		p[1].Reserved, p[1].Cash = 300_000, 0
		thingIn(p[2], 1, 10_000)
	}, 900_000, 0, 0)
	equal(t, "asked", strings.Join(g.state.Waiting, " "), p[0].ID+" "+p[1].ID)
	equal(t, "with what was put down on a dream", g.Mine(p[1].ID).Backing.Amount, 300_000)
	if mine := g.Mine(p[2].ID); mine != nil && mine.Backing != nil {
		t.Error("somebody with nothing left was asked")
	}
	refused(t, g.Apply(p[2].ID, Action{Type: "backQuarter", Option: 1}))
	g, _ = asked(t, func(*Game, []*Player) {}, 0, 9)
	equal(t, "nobody to ask", g.state.Phase, phaseOver)
	equal(t, "opened all the same", len(g.state.Result.Quarters), quarterCount)
}

func TestNobodyInTheGrindIsAsked(t *testing.T) {
	g := table(t, 2)
	out, in := current(g), after(g, current(g))
	wellOff(out)
	g.crossOver(out)
	out.Cash, in.Cash = 800_000, 800_000
	g.startClosing(closingCalled, "")
	g.endGame()
	equal(t, "asked", strings.Join(g.state.Waiting, " "), out.ID)
	refused(t, g.Apply(in.ID, Action{Type: "backQuarter", Option: 1}))
	back(t, g, out, 1)
	equal(t, "phase", g.state.Phase, phaseOver)
}

func TestTheRestIsSettledBeforeTheQuestion(t *testing.T) {
	g, p := asked(t, func(_ *Game, p []*Player) {
		thingIn(p[0], 1, 100_000)
		h := thingIn(p[1], 1, 90_000)
		h.Works = &Works{Left: 2, Adds: 30_000}
	}, 500_000, 500_000)
	equal(t, "work that is paid for is done", p[1].Holdings[0].Cashflow, 120_000)
	equal(t, "run by", g.runnerOf(1), p[1].ID)
	before := snapshot(t, g)
	g.settleTheRest()
	equal(t, "settled twice", snapshot(t, g), before)
	equal(t, "asked twice", g.askBacking(), false)
	equal(t, "asked twice changes", snapshot(t, g), before)
}

func TestAnAnswerIsRefused(t *testing.T) {
	g, p := asked(t, func(*Game, []*Player) {}, 500_000, 500_000, 500_000)
	for _, option := range []int{-1, 0, 5} {
		refused(t, g.Apply(p[0].ID, Action{Type: "backQuarter", Option: option}))
	}
	back(t, g, p[0], 2)
	refused(t, g.Apply(p[0].ID, Action{Type: "backQuarter", Option: 3}))
	refused(t, g.Apply(p[0].ID, Action{Type: "done"}))
	equal(t, "still", g.Mine(p[0].ID).Backing.Quarter, 2)
	early, _ := quartered(t, 2)
	refused(t, early.backQuarter(current(early), 1))
}

// TestNobodyCanReadAnAnswer answers in every way there is and sees that all anybody else is sent is the same, up to the last.
func TestNobodyCanReadAnAnswer(t *testing.T) {
	seen := map[string]bool{}
	for _, a := range []Action{{Type: "done"}, {Type: "backQuarter", Option: 1}, {Type: "backQuarter", Option: 2}, {Type: "backQuarter", Option: 3}, {Type: "backQuarter", Option: 4}} {
		g, p := asked(t, func(_ *Game, p []*Player) { thingIn(p[1], 2, 50_000) }, 800_000, 900_000, 700_000)
		must(t, g.Apply(p[0].ID, a))
		all := snapshot(t, g)
		for _, o := range p[1:] {
			raw, err := json.Marshal(g.Mine(o.ID))
			must(t, err)
			all += string(raw)
			err = g.Apply(o.ID, Action{Type: "roll"})
			refused(t, err)
			all += err.Error()
		}
		err := g.Apply(p[0].ID, Action{Type: "backQuarter", Option: 1})
		refused(t, err)
		seen[all+err.Error()] = true
	}
	equal(t, "different things to see", len(seen), 1)
}

func TestSayingNothingGoesWhereItWouldWin(t *testing.T) {
	for _, tc := range []struct {
		name string
		set  func(g *Game, p []*Player)
		want int
	}{
		{"the one it would win by most", func(_ *Game, p []*Player) {
			thingIn(p[1], 1, 90_000)
			thingIn(p[1], 2, 60_000)
			thingIn(p[1], 3, 80_000)
			thingIn(p[1], 4, 99_000)
		}, 2},
		{"never one that they run", func(_ *Game, p []*Player) {
			thingIn(p[0], 1, 300_000)
			thingIn(p[1], 2, 40_000)
			thingIn(p[1], 3, 40_000)
			thingIn(p[1], 4, 30_000)
		}, 4},
		{"the lower of two that are level", func(_ *Game, p []*Player) { thingIn(p[1], 1, 5_000) }, 2},
		{"where their things pay most, if it wins nothing", func(_ *Game, p []*Player) {
			thingIn(p[0], 3, 20_000)
			for q := 1; q <= quarterCount; q++ {
				thingIn(p[1], q, 500_000)
			}
		}, 3},
	} {
		t.Run(tc.name, func(t *testing.T) {
			g, p := asked(t, tc.set, 1_000_000, 1_000_000)
			equal(t, "stands behind", g.unsaid(p[0]), tc.want)
		})
	}
	g, p := asked(t, func(_ *Game, p []*Player) {
		for q := 1; q <= quarterCount; q++ {
			thingIn(p[1], q, 500_000)
		}
	}, 1_000_000, 1_000_000)
	equal(t, "of somebody with nothing", g.unsaid(p[0]), quarterOf(g.plotOf(p[0].DreamID)))
}

func TestWhoeverIsAwayIsAnsweredForByTheRules(t *testing.T) {
	g, p := asked(t, func(_ *Game, p []*Player) { thingIn(p[1], 1, 10_000) }, 900_000, 1_000)
	must(t, g.PlayFor(p[0].ID))
	must(t, g.PlayFor(p[1].ID))
	equal(t, "phase", g.state.Phase, phaseOver)
	equal(t, "won for them", opened(t, g, 2).RunnerID, p[0].ID)
}

func TestTheChoiceOfWhoeverLeavesGoesWithThem(t *testing.T) {
	g, p := asked(t, func(*Game, []*Player) {}, 900_000, 100_000, 100_000)
	back(t, g, p[0], 1)
	back(t, g, p[1], 1)
	g.RemovePlayer(p[0].ID)
	back(t, g, p[2], 2)
	equal(t, "run by", opened(t, g, 1).RunnerID, p[1].ID)
}

func TestTheLastPersonIsAskedOnTheWayToTheEnd(t *testing.T) {
	g, p := quartered(t, 3)
	for _, o := range p {
		o.Cash = 500_000
	}
	g.startClosing(closingCalled, "")
	g.noteLeaver(&Player{ID: "gone", Name: "Gone"})
	p[1].Bot, p[2].Bot = true, true
	g.state.TurnID, g.state.Phase = p[0].ID, phaseRoll
	g.offerTheEnd()
	do(t, g, p[0], Action{Type: "callTime"})
	equal(t, "asked", g.lastQuestion(), true)
}

func TestTheQuartersAddUp(t *testing.T) {
	g, p := asked(t, func(_ *Game, p []*Player) {
		thingIn(p[0], 1, 100_000)
		thingIn(p[1], 2, 200_000)
	}, 400_000, 600_000, 800_000)
	before := map[string]int{}
	for _, s := range g.state.Scores {
		before[s.PlayerID] = s.Total
	}
	for i, q := range []int{3, 1, 4} {
		back(t, g, p[i], q)
	}
	for _, o := range g.state.Result.Quarters {
		equal(t, "everybody in order after each", len(o.Order), 3)
		if o.RunnerID != "" {
			before[o.RunnerID] += worth(3, raceNormal).Quarter
		}
	}
	for _, s := range g.state.Result.Scores {
		equal(t, s.PlayerID, s.Total, before[s.PlayerID])
	}
	equal(t, "the order once all are open", strings.Join(g.state.Result.Quarters[3].Order, " "), strings.Join(g.state.Result.Before, " "))
}

func TestARematchForgetsTheLastMoney(t *testing.T) {
	g := atLastQuestion(t, 2)
	for _, id := range slices.Clone(g.state.Waiting) {
		must(t, g.Apply(id, Action{Type: "done"}))
	}
	g.openLobby()
	equal(t, "asked", g.after.backed, false)
	equal(t, "opened", len(g.after.opened), 0)
	for _, p := range g.state.Players {
		equal(t, "their last money", p.backing, backing{})
	}
}

func TestBotsBackWhatTheyCouldWinOrLose(t *testing.T) {
	g, p := asked(t, func(g *Game, p []*Player) {
		thingIn(p[0], 1, 300_000) // safe from anybody's money
		thingIn(p[0], 2, 100_000) // not safe
		thingIn(p[1], 3, 80_000)  // for the taking, from whoever is in front
		thingIn(p[1], 4, 900_000)
	}, 1_000_000, 1_100_000)
	times := map[int]int{}
	for range 400 {
		times[g.botBacking(p[0]).Option]++
	}
	if times[1]+times[4]+times[0] > 0 || times[2] < 60 || times[3] < 2*times[2] {
		t.Errorf("a bot chose %v", times)
	}
	p[0].unaware = true
	equal(t, "one that knows nothing of points", g.botBacking(p[0]).Type, "done")
}
