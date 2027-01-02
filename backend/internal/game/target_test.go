package game

import (
	"fmt"
	"slices"
	"testing"
)

// reachFlag gives somebody exactly as many points as the flag asks for today.
func reachFlag(g *Game, p *Player) {
	p.Ring = ringOuter
	g.becomeKnown(p)
	p.Fame.Reputation = 100 // so that nobody else outside has as many
	g.state.Race.Flag = p.score(g).Total
}

// endsTurn has whoever's turn it is finish it.
func endsTurn(t *testing.T, g *Game) {
	t.Helper()
	p := current(g)
	p.Holdings = []Holding{} // so that nobody is asked for a last choice
	p.refresh()
	ready(g, p)
	g.show(p, Card{Kind: kindSetback, Title: "Rain"})
	do(t, g, p, Action{Type: "done"})
}

// lapsOut counts the turns that everybody has from here to the end.
func lapsOut(t *testing.T, g *Game) map[string]int {
	t.Helper()
	turns := map[string]int{}
	for n := 0; g.inPlay() && !g.lastQuestion(); n++ {
		if n > 40 {
			t.Fatal("it never ended")
		}
		turns[g.state.TurnID]++
		endsTurn(t, g)
	}
	return turns
}

func TestTheRoundIsFinishedAndThenEverybodyHasOneMoreTurn(t *testing.T) {
	for seat, want := range []map[string]int{0: {"0": 1, "1": 2, "2": 2}, 1: {"0": 1, "1": 1, "2": 2}, 2: {"0": 1, "1": 1, "2": 1}} {
		g := table(t, 3)
		p := g.state.Players[seat]
		if seat > 0 {
			turnTo(g, p)
		}
		round := g.state.Race.Round
		reachFlag(g, p)
		equal(t, "not until the turn ends", g.state.Closing == nil, true)
		endsTurn(t, g)
		c := g.state.Closing
		equal(t, "why", c.Why, closingFlag)
		equal(t, "whose", c.FirstID, p.ID)
		turns := lapsOut(t, g)
		for i, o := range g.state.Players {
			equal(t, "turns still to come", turns[o.ID], want[string(rune('0'+i))])
		}
		equal(t, "the round it was called in and one more", g.state.Race.Round, round+1)
	}
}

// atTheFlag is a table of two in which the player in this seat has just reached the flag, with both of them out in The Good Life.
func atTheFlag(t *testing.T, seat int) (g *Game, first, other *Player) {
	t.Helper()
	g, _ = outThere(t, 2)
	first, other = g.state.Players[seat], g.state.Players[1-seat]
	for _, p := range g.state.Players {
		sendOut(p, 1_000_000)
		ownsOne(p, 200_000)
	}
	if g.state.TurnID != first.ID {
		turnTo(g, first)
	}
	reachFlag(g, first)
	ready(g, first)
	g.show(first, Card{Kind: kindSetback, Title: "Rain"})
	do(t, g, first, Action{Type: "done"})
	equal(t, "whose", g.state.Closing.FirstID, first.ID)
	return g, first, other
}

func TestWithTwoPlayersWhoeverDidNotReachTheFlagHasTheLastRoundAlone(t *testing.T) {
	for seat, want := range []int{3, 2} { // after the first seat the other one still has the rest of the round, and after the second the last one has begun
		g, first, other := atTheFlag(t, seat)
		equal(t, "alone", g.state.Closing.AloneID, other.ID)
		round, taken, asked := g.state.Race.Round, 0, []string{}
		for n := 0; g.inPlay() && !g.lastQuestion(); n++ {
			if n > 20 {
				t.Fatal("it never ended")
			}
			switch {
			case g.state.Phase == phaseCard && g.state.Card.Kind == kindLast:
				asked = append(asked, g.state.TurnID)
				do(t, g, g.player(g.state.TurnID), Action{Type: "lastChoice", Option: 1})
			case g.state.TurnID == first.ID:
				t.Fatal("whoever reached the flag had another turn")
			default:
				taken++
				ready(g, other)
				g.show(other, Card{Kind: kindSetback, Title: "Rain"})
				do(t, g, other, Action{Type: "done"})
			}
		}
		equal(t, "turns of the other one", taken, want)
		equal(t, "both are asked what becomes of it, once", len(asked) == 2 && slices.Contains(asked, first.ID) && slices.Contains(asked, other.ID), true)
		equal(t, "rounds", g.state.Race.Round, round+1-seat)
	}
}

func TestWhoeverHasTheLastRoundAloneIsPaidAsItBegins(t *testing.T) {
	for _, tc := range []struct {
		name          string
		cashflow, got int
	}{{"a good payday", 200_000, 200_000}, {"a bad one", -50_000, 0}} {
		t.Run(tc.name, func(t *testing.T) {
			g := table(t, 2)
			first, other := current(g), after(g, current(g))
			other.Finances.Cashflow = tc.cashflow
			g.startClosing(closingFlag, first.ID)
			had, others := other.Cash, first.Cash
			g.closeRound()
			equal(t, "paid", other.Cash-had, tc.got)
			equal(t, "and not whoever reached the flag", first.Cash, others)
			g.closeRound()
			equal(t, "once", other.Cash-had, tc.got)
		})
	}
	t.Run("nobody where three play", func(t *testing.T) {
		g := table(t, 3)
		g.startClosing(closingFlag, current(g).ID)
		had := after(g, current(g)).Cash
		g.closeRound()
		equal(t, "cash", after(g, current(g)).Cash, had)
	})
	t.Run("nobody once they have left", func(t *testing.T) {
		g := table(t, 2)
		first, other := current(g), after(g, current(g))
		g.startClosing(closingFlag, first.ID)
		had := first.Cash
		g.RemovePlayer(other.ID)
		if g.state.Closing != nil && g.state.Closing.Left > 1 {
			g.closeRound()
		}
		equal(t, "cash", first.Cash, had)
	})
}

func TestNobodyIsAloneWhereNobodyRacedForIt(t *testing.T) {
	g := table(t, 2)
	g.startClosing(closingLate, "")
	equal(t, "the flag walked", g.state.Closing.AloneID, "")
	g = table(t, 3)
	g.startClosing(closingFlag, current(g).ID)
	equal(t, "three of them", g.state.Closing.AloneID, "")
}

func TestTheMarketIsShutForWhoeverSitsOut(t *testing.T) {
	g, first, other := atTheFlag(t, 1)
	for g.state.Closing.Left > 1 {
		endsTurn(t, g)
	}
	equal(t, "the other one plays", g.state.TurnID, other.ID)
	equal(t, "open to them", g.marketShut(other), "")
	equal(t, "and shut", g.marketShut(first) != "", true)
}

func TestOnePointShortCallsNothing(t *testing.T) {
	g := table(t, 2)
	reachFlag(g, current(g))
	g.state.Race.Flag++
	endsTurn(t, g)
	equal(t, "still racing", g.state.Closing == nil, true)
}

func TestPointsThatFallAfterTheCallChangeNothingAboutIt(t *testing.T) {
	g := table(t, 3)
	p := current(g)
	reachFlag(g, p)
	endsTurn(t, g)
	p.Ring = ringInner
	endsTurn(t, g)
	equal(t, "still called", g.state.Closing.FirstID, p.ID)
	endsTurn(t, g)
	equal(t, "the last lap", g.state.Closing.Left, 1)
}

func TestTheFlagIsReachedOnASecondTurn(t *testing.T) {
	g, behind := lastInside(t, 3)
	turnTo(g, behind)
	endsTurn(t, g)
	equal(t, "their second turn", g.state.Race.Second && g.state.TurnID == behind.ID, true)
	reachFlag(g, behind)
	endsTurn(t, g)
	equal(t, "called", g.state.Closing.FirstID, behind.ID)
	turns := lapsOut(t, g)
	equal(t, "one more turn", turns[behind.ID], 1)
}

func TestTheFlagIsReachedJustBeforeSomebodyMissesATurn(t *testing.T) {
	g := table(t, 3)
	p := current(g)
	next := after(g, p)
	next.SkipTurns = 1
	reachFlag(g, p)
	endsTurn(t, g)
	equal(t, "called", g.state.Closing.Left, 2)
	turns := lapsOut(t, g)
	equal(t, "their last turn all the same", turns[next.ID], 1)
}

func TestWhoeverReachedTheFlagMayLeave(t *testing.T) {
	g := table(t, 3)
	p := g.state.Players[1]
	turnTo(g, p)
	reachFlag(g, p)
	endsTurn(t, g)
	g.RemovePlayer(p.ID)
	equal(t, "still called", g.state.Closing.FirstID, p.ID)
	equal(t, "still playing", g.inPlay(), true)
	lapsOut(t, g)
	equal(t, "somebody else wins", g.state.WinnerID != p.ID, true)
}

func TestSomebodyAtTheFlagWhoLeavesInTheirTurnTakesTheirPointsWithThem(t *testing.T) {
	g := table(t, 3)
	p := current(g)
	reachFlag(g, p)
	g.RemovePlayer(p.ID)
	equal(t, "nobody is there", g.state.Closing == nil, true)
}

func TestTheFlagWalks(t *testing.T) {
	g := table(t, 2) // where nobody ever leaves The Grind
	r := &g.state.Race
	r.Flag, r.Planted, r.Walks = 15, 15, 3
	flags, told := []int{r.Flag}, []int{}
	for g.state.Closing == nil {
		endsTurn(t, g)
		if g.state.TurnID == g.state.Players[0].ID {
			flags = append(flags, r.Flag)
			if all := g.state.Happenings; len(all) > 0 && all[len(all)-1].Kind == saysFlagWalks {
				told = append(told, all[len(all)-1].Amount)
			}
		}
	}
	if want := []int{15, 15, 10, 5, 0}; !slices.Equal(flags, want) {
		t.Fatalf("the flag stood at %v, want %v", flags, want)
	}
	equal(t, "the board is told of every step but the last, which calls the last lap", slices.Equal(told, []int{10, 5}) && latest(t, g).Kind == saysLastLap, true)
	equal(t, "why", g.state.Closing.Why, closingLate)
	equal(t, "nobody's", g.state.Closing.FirstID, "")
	lapsOut(t, g)
	equal(t, "over", g.state.Phase, phaseOver)
}

func TestTheTimeLeftGoesByTheTablesOwnPace(t *testing.T) {
	g := table(t, 2)
	r := &g.state.Race
	r.Rounds, r.Round = 50, 6
	g.SetPace(80)
	equal(t, "45 rounds of 80 seconds", r.Minutes, 60)
	r.Round = 60
	g.SetPace(80)
	equal(t, "nothing to say to a long game", r.Minutes, 0)
	r.Round = 20
	g.SetPace(60)
	g.startClosing(closingCalled, "")
	equal(t, "nor once the end is in sight", r.Minutes, 0)
	g.SetPace(60)
	equal(t, "whatever the clock says", r.Minutes, 0)
}

func TestTheFlagStandsStillOnceItHasBeenReached(t *testing.T) {
	g := table(t, 2)
	reachFlag(g, current(g))
	g.state.Race.Walks = 1
	endsTurn(t, g)
	endsTurn(t, g)
	equal(t, "where it was", g.state.Race.Flag, freedomPoints+pointsForName(100))
}

// lastInside is a table on which one player is alone in The Grind.
func lastInside(t *testing.T, players int) (*Game, *Player) {
	t.Helper()
	g := table(t, players)
	g.state.Race.Flag = 1_000
	for _, p := range g.state.Players[:players-1] {
		g.crossOver(p)
	}
	g.takeStock("p0")
	return g, g.state.Players[players-1]
}

func TestWhoHasTwoTurnsARound(t *testing.T) {
	for _, tc := range []struct {
		players, inside int
		again           bool
	}{{2, 1, true}, {2, 2, false}, {4, 1, true}, {4, 2, false}, {5, 2, true}, {5, 3, false}, {6, 2, true}, {6, 3, false}} {
		g := table(t, tc.players)
		for _, p := range g.state.Players[:tc.players-tc.inside] {
			g.crossOver(p)
		}
		equal(t, "last in", g.goesAgain(g.state.Players[tc.players-1]), tc.again)
		equal(t, "nobody outside", tc.inside < tc.players && g.goesAgain(g.state.Players[0]), false)
	}
	g, behind := lastInside(t, 2)
	behind.Finances.Passive = behind.Finances.Expenses * secondTurnsUntil / 100
	equal(t, "nor somebody who is nearly out", g.goesAgain(behind), false)
	behind.Finances.Passive--
	equal(t, "but just before that", g.goesAgain(behind), true)
	g.state.Closing = &Closing{Left: 2}
	equal(t, "in the round that is finished", g.goesAgain(behind), true)
	g.state.Closing.Left = 1
	equal(t, "not in the last lap", g.goesAgain(behind), false)
}

func TestTheSecondTurnFollowsTheFirst(t *testing.T) {
	g, behind := lastInside(t, 3)
	turnTo(g, behind)
	round, clock, turn := g.state.Race.Round, g.turnsTaken(), g.state.TurnNo
	endsTurn(t, g)
	equal(t, "theirs again", g.state.TurnID, behind.ID)
	equal(t, "a turn like any other", g.state.TurnNo, turn+1)
	equal(t, "which moves no clock", g.turnsTaken(), clock)
	equal(t, "nor the round", g.state.Race.Round, round)
	endsTurn(t, g)
	equal(t, "and then somebody else's", g.state.TurnID, g.state.Players[0].ID)
	equal(t, "in the next round", g.state.Race.Round, round+1)
	equal(t, "one on", g.turnsTaken(), clock+1)
}

func TestAMissedTurnUsesUpOneOfTheTwo(t *testing.T) {
	g, behind := lastInside(t, 2)
	behind.SkipTurns = 1
	turn := g.state.TurnNo
	turnTo(g, behind)
	equal(t, "nothing left to miss", behind.SkipTurns, 0)
	equal(t, "the second is played", g.state.Race.Second, true)
	equal(t, "both were counted", g.state.TurnNo, turn+2)
	behind.SkipTurns = 2
	endsTurn(t, g)
	round := g.state.Race.Round
	endsTurn(t, g)
	equal(t, "both missed", g.state.TurnID+string(rune('0'+behind.SkipTurns)), g.state.Players[0].ID+"0")
	equal(t, "in one round", g.state.Race.Round, round+1)
}

func TestAQuestionSurvivesASecondTurn(t *testing.T) {
	g, behind := lastInside(t, 3)
	turnTo(g, behind)
	do(t, g, behind, Action{Type: "callTime"})
	endsTurn(t, g)
	equal(t, "nobody has had time to answer", g.state.Call != nil && g.state.Race.Second, true)
}

func TestChoosingTheRace(t *testing.T) {
	g := lobby(t, 3)
	host, guest := g.state.HostID, "p1"
	equal(t, "to begin with", g.state.Race.Length, raceNormal)
	refused(t, g.SetLength(guest, raceLong))
	refused(t, g.SetLength(host, "endless"))
	must(t, g.SetLength(host, raceNormal))
	equal(t, "nothing has changed", g.player(guest).Ready, true)
	normal := g.state.Race.Flag
	must(t, g.SetLength(host, raceLong))
	equal(t, "further away", g.state.Race.Flag > normal, true)
	equal(t, "asked again", g.player(guest).Ready || g.player(host).Ready, false)
	everybodyReady(t, g)
	refused(t, g.SetHeadStart(guest, true))
	late := g.state.Race.Walks
	must(t, g.SetHeadStart(host, true))
	equal(t, "The Grind is shorter", g.state.Race.Walks < late, true)
	equal(t, "asked again", g.player(guest).Ready, false)
	everybodyReady(t, g)
	started(t, g)
	refused(t, g.SetLength(host, raceShort))
	equal(t, "stands", g.state.Race.Flag == g.state.Race.Planted && g.state.Race.Round == 1, true)
}

func TestEveryRaceIsLongerThanTheOneBefore(t *testing.T) {
	for n := range courses[raceShort] {
		s, m, l := courses[raceShort][n], courses[raceNormal][n], courses[raceLong][n]
		if s.flag > m.flag || m.flag > l.flag || s.walks >= m.walks || m.walks >= l.walks || s.flag%flagStep+m.flag%flagStep+l.flag%flagStep != 0 {
			t.Errorf("with %d players: %v, %v, %v", n+MinPlayers, s, m, l)
		}
	}
}

// checkRace is part of the invariants every random game is held to.
func checkRace(t *testing.T, g *Game) {
	t.Helper()
	s := g.state
	if s.Race.Flag > s.Race.Planted || s.Race.Flag < 0 {
		t.Fatalf("impossible flag: %+v", s.Race)
	}
	if !g.inPlay() {
		return
	}
	if (s.Encore != nil) == (len(s.Scores) > 0) {
		t.Fatalf("%d scores on the table", len(s.Scores))
	}
	if at := g.player(s.TurnID); g.state.Race.Second && at.Ring == ringOuter && at.EscapedTurn != s.TurnNo && !g.hasRoundAlone(at) && !g.lastQuestion() {
		t.Fatalf("%s has a second turn in The Good Life", s.TurnID)
	}
	for _, score := range s.Scores {
		sum := 0
		for _, part := range parts {
			sum += part.points(score)
		}
		if score.Total != max(0, sum) {
			t.Fatalf("impossible points: %+v", score)
		}
	}
	for _, p := range s.Players {
		seen := map[string]bool{}
		for _, c := range p.Comebacks {
			if seen[c.Kind] || c.Points != comebackPoints[c.Kind] {
				t.Fatalf("%s has an impossible comeback: %+v", p.ID, p.Comebacks)
			}
			seen[c.Kind] = true
		}
	}
}

// A roll may both finish what somebody was coming back from and end their turn. In the last seat, points seen a turn late would be a round late.
func TestAComebackCountsOnTheTurnThatCompletesIt(t *testing.T) {
	g, p := outThere(t, 2)
	turnTo(g, g.state.Players[1])
	p = g.state.Players[1]
	p.Comebacks = []Comeback{{Kind: lossBusiness, Mark: p.thingsPay(), Points: comebackPoints[lossBusiness]}}
	round := g.state.Race.Round
	g.state.Race.Flag = max(p.score(g).Total, g.state.Players[0].score(g).Total) + comebackPoints[lossBusiness]
	g.endTurn()
	equal(t, "called", g.state.Closing != nil, true)
	equal(t, "for them", g.state.Closing.FirstID, p.ID)
	equal(t, "and the last lap is next", g.state.Closing.Left, 1)
	equal(t, "with no round in between", g.state.Race.Round, round+1)
}

// What is counted in rounds goes by one turn each, or whoever is last in The Grind would hurry it along for everybody.
func TestSecondTurnsAreLeftOutOfWhatIsCountedInTurns(t *testing.T) {
	g, p := hardUp(t)
	g.state.TurnNo, g.seconds = 50, 10
	g.showLeaflet(p)
	equal(t, "the leaflet", p.post.leaflet, 40)
	equal(t, "and the last letter", p.post.last, 40)
	p.Ministry = nil
	p.Holdings = append(p.Holdings, Holding{ID: "flat", Kind: kindProperty, Class: "flat", Name: "Flat", Cashflow: 200, Qty: 1})
	p.refresh()
	g.state.TurnNo = 60
	g.firstLetter(p)
	equal(t, "the first letter", p.post.last, 50)
	g.landRedundancy(p)
	equal(t, "losing a job", p.tight.redundant, 50)
}

func TestTheLobbyKnowsWhatEachLengthMeans(t *testing.T) {
	g := New("ABCD", freshDice(1))
	must(t, g.AddPlayer("a", "Ada", false))
	must(t, g.AddPlayer("b", "Ben", false))
	minutes := func(length int) int { return g.state.Race.Choices[length].Minutes }
	equal(t, "three of them", len(g.state.Race.Choices), 3)
	equal(t, "short, normal and long", g.state.Race.Choices[0].Flag < g.state.Race.Choices[1].Flag && minutes(1) < minutes(2), true)
	equal(t, "two people at 35 seconds a turn", minutes(1), 54*2*35/60)
	two := minutes(1)
	must(t, g.AddPlayer("c", "Cat", false))
	equal(t, "longer with three", minutes(1) > two, true)
	g.RemovePlayer("c")
	must(t, g.AddPlayer("c", "Bot", true))
	equal(t, "hardly longer with a bot", minutes(1) > two && minutes(1) < two+15, true)
	fast := minutes(1)
	must(t, g.SetHeadStart("a", false))
	equal(t, "longer without the running start", minutes(1) > fast, true)
	equal(t, "and what is chosen agrees", g.state.Race.Walks, g.state.Race.Choices[1].Walks)
	g.askAgain()
	must(t, g.SetReady("b", true))
	must(t, g.Start("a"))
	equal(t, "nothing to choose any more", len(g.state.Race.Choices), 0)
}

func TestTheMarketShutsForWhoeverReachedTheFlagInEitherSeat(t *testing.T) {
	for seat := range 2 {
		g, first, other := atTheFlag(t, seat)
		l := story(g, 20, 3)
		equal(t, "the other one plays on", g.state.TurnID, other.ID)
		refused(t, g.Apply(first.ID, g.trading(first, "invest", l.ID, 1)))
		do(t, g, other, g.trading(other, "invest", l.ID, 1))
		g.RemovePlayer(other.ID)
		equal(t, "open once nobody has it alone", g.marketShut(first), "")
	}
}

func TestOnePartInTheLastRoundOverBothTurns(t *testing.T) {
	g, _, other := atTheFlag(t, 1)
	other.Cash = 100_000_000
	g.takeStock(other.ID)
	do(t, g, other, build(openOnes(g)[0]))
	endsTurn(t, g)
	equal(t, "their second turn", g.state.TurnID == other.ID && g.state.Race.Second, true)
	other.Cash = 100_000_000
	g.takeStock(other.ID)
	refused(t, g.Apply(other.ID, build(openOnes(g)[0])))
	equal(t, "one", g.partsOf(other.ID), 1)
}

func TestSomebodyLeavesWhileOneOfTwoHasTheEndAlone(t *testing.T) {
	for seat := range 2 {
		for left := 2 - seat; left > 0; left-- { // a call from the last seat begins the last round at once
			for _, whose := range []string{"first", "other"} {
				t.Run(fmt.Sprintf("seat %d, %d rounds left, the %s one", seat, left, whose), func(t *testing.T) {
					g, first, other := atTheFlag(t, seat)
					for g.state.Closing.Left > left {
						endsTurn(t, g)
					}
					leaver, stays := first, other
					if whose == "other" {
						leaver, stays = other, first
					}
					g.RemovePlayer(leaver.ID)
					for n := 0; g.state.Phase != phaseOver; n++ {
						if n > 20 {
							t.Fatal("it never ended")
						}
						if g.lastQuestion() || g.state.Phase == phaseCard && g.state.Card.Kind == kindLast {
							equal(t, "whose", g.state.Waiting[0], stays.ID)
							must(t, g.Apply(stays.ID, Action{Type: "done"}))
							continue
						}
						equal(t, "whose turn", g.state.TurnID, stays.ID)
						endsTurn(t, g)
					}
					equal(t, "the winner", g.state.WinnerID, stays.ID)
				})
			}
		}
	}
}
