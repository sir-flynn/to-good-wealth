package game

import (
	"encoding/json"
	"strings"
	"testing"
)

// ended is a table of people in The Good Life whose game is over, with everybody having seen how it ended.
func ended(t *testing.T, players int) *Game {
	t.Helper()
	g, _ := outThere(t, players)
	g.startClosing(closingLate, "")
	g.finish()
	g.StopWatching()
	return g
}

func resultOf(t *testing.T, g *Game) string {
	t.Helper()
	r := *g.state.Result
	r.CarryOn = nil
	raw, err := json.Marshal(r)
	must(t, err)
	return string(raw)
}

func TestCarryingOn(t *testing.T) {
	g := ended(t, 3)
	a, b, c := g.state.Players[0], g.state.Players[1], g.state.Players[2]
	before, winner := resultOf(t, g), g.state.WinnerID
	refused(t, g.Apply(a.ID, Action{Type: "carryOn", Option: 1}))
	refused(t, g.Apply(a.ID, Action{Type: "carryOn", Option: 7}))
	do(t, g, a, Action{Type: "carryOn"})
	equal(t, "asked", len(g.state.Result.CarryOn.Waiting), 2)
	do(t, g, b, Action{Type: "carryOn"})
	do(t, g, c, Action{Type: "carryOn", Option: 1})
	equal(t, "playing", g.state.Phase, phaseRoll)
	equal(t, "from the first seat", g.state.TurnID, a.ID)
	equal(t, "nothing to count down or to count", g.state.Closing == nil && len(g.state.Scores) == 0 && g.state.WinnerID == "", true)
	equal(t, "resting", c.Resting && !a.Resting && !b.Resting, true)
	checkInvariants(t, g)

	refused(t, g.Apply(a.ID, Action{Type: "callTime"}))
	winDream(g, a)
	g.state.Race.Flag = 0
	turnTo(g, a)
	equal(t, "there is no flag now", g.state.Closing == nil, true)
	g.state.Encore.Rounds = 0

	for range postcardEvery {
		turnTo(g, a)
	}
	equal(t, "rounds", g.state.Encore.Rounds, postcardEvery)
	equal(t, "a postcard", strings.HasPrefix(g.state.Encore.Postcard, "A postcard, 10 years later"), true)

	for _, p := range g.state.Players {
		if p.ID != g.state.HostID {
			refused(t, g.Apply(p.ID, Action{Type: "stopHere"}))
		}
	}
	do(t, g, g.player(g.state.HostID), Action{Type: "stopHere"})
	equal(t, "over", g.state.Phase, phaseOver)
	equal(t, "exactly as it was", resultOf(t, g), before)
	equal(t, "the winner", g.state.WinnerID, winner)
	equal(t, "the points", len(g.state.Scores), 3)
	do(t, g, a, Action{Type: "carryOn"}) // and they may think again
	g.StopAsking()
	equal(t, "playing", g.state.Phase, phaseRoll)
	equal(t, "counted afresh", g.state.Encore.Rounds, 0)
}

func TestNothingStartsWhileSomebodyIsBeingShownTheEnd(t *testing.T) {
	g, p := outThere(t, 2)
	other := after(g, p)
	g.startClosing(closingLate, "")
	g.finish()
	refused(t, g.Apply(p.ID, Action{Type: "carryOn"}))
	refused(t, g.Rematch(g.state.HostID))
	do(t, g, p, Action{Type: "watched"})
	refused(t, g.Apply(p.ID, Action{Type: "carryOn"}))
	g.SetConnected(other.ID, false)
	equal(t, "nobody waits for somebody who is not there", g.Watching(), false)
	g.SetConnected(other.ID, true)
	equal(t, "nor when they are back, for they get the results", g.Watching(), false)
	do(t, g, p, Action{Type: "carryOn"})
}

func TestNobodyHoldsUpCarryingOn(t *testing.T) {
	ask := func(t *testing.T) (*Game, *Player, *Player) {
		g := ended(t, 3)
		do(t, g, g.state.Players[0], Action{Type: "carryOn"})
		do(t, g, g.state.Players[1], Action{Type: "carryOn"})
		return g, g.state.Players[0], g.state.Players[2]
	}
	t.Run("by losing their connection", func(t *testing.T) {
		g, _, last := ask(t)
		g.SetConnected(last.ID, false)
		equal(t, "playing", g.inPlay(), true)
		equal(t, "for them too", last.Resting && last.Missed != nil, true)
	})
	t.Run("by leaving", func(t *testing.T) {
		g, _, last := ask(t)
		g.RemovePlayer(last.ID)
		equal(t, "playing", g.inPlay(), true)
		checkInvariants(t, g)
	})
	t.Run("by saying nothing", func(t *testing.T) {
		g, _, last := ask(t)
		g.StopAsking()
		equal(t, "playing", g.inPlay(), true)
		equal(t, "for them", last.Resting, true)
	})
	t.Run("and the question goes with whoever wanted to", func(t *testing.T) {
		g := ended(t, 2)
		p := g.state.Players[0]
		do(t, g, p, Action{Type: "carryOn"})
		do(t, g, p, Action{Type: "carryOn", Option: 1})
		equal(t, "nobody asks", g.state.Result.CarryOn == nil, true)
		equal(t, "still over", g.state.Phase, phaseOver)
	})
}

func TestSomebodyRestingJoinsInWhenTheyLike(t *testing.T) {
	g := ended(t, 2)
	a, b := g.state.Players[0], g.state.Players[1]
	do(t, g, a, Action{Type: "carryOn"})
	do(t, g, b, Action{Type: "carryOn", Option: 1})
	turnTo(g, b)
	must(t, g.PlayFor(b.ID))
	equal(t, "still resting", b.Resting, true)
	refused(t, g.Apply(a.ID, Action{Type: "carryOn"}))
	do(t, g, b, Action{Type: "carryOn"})
	equal(t, "back at the table", b.Resting, false)
}

func TestWhatWentUpInTheLastLapMayGoUpAgainWhenPlayingOn(t *testing.T) {
	g, p := outThere(t, 2)
	p.Cash = 90_000_000
	p.Holdings = append(p.Holdings, business("van", stageStartUp))
	g.startClosing(closingFlag, p.ID)
	g.state.Closing.Left = 1
	ready(g, p)
	for _, id := range []string{p.own("flat").ID, "van"} {
		do(t, g, p, Action{Type: "improve", HoldingID: id})
		refused(t, g.Apply(p.ID, Action{Type: "improve", HoldingID: id}))
	}
	g.finish()
	g.StopWatching()
	do(t, g, p, Action{Type: "carryOn"})
	g.StopAsking()
	ready(g, p)
	equal(t, "the flat was done up", p.own("flat").Level, 1)
	do(t, g, p, Action{Type: "improve", HoldingID: p.own("flat").ID})
	equal(t, "and is being extended", p.own("flat").Works.Level, topLevel)

	p.holding("van").Stage = stageStartUp
	equal(t, "news of a business may offer more", p.mayRise(p.holding("van")), true)
}

func TestNoComebackOpensOnceNothingIsCounted(t *testing.T) {
	g := ended(t, 2)
	p := g.state.Players[0]
	do(t, g, p, Action{Type: "carryOn"})
	g.StopAsking()
	g.noteLoss(p, lossBroke, 0, "")
	equal(t, "open", len(p.Comebacks), 0)
}

// Somebody who left on the final screen used to leave their lawsuits behind, which would have stopped the room for everybody as soon as
// the table played on.
func TestPlayingOnWithoutSomebodyWhoHadGroundsAgainstThem(t *testing.T) {
	g, p, other := courtTable(t, 3)
	third := after(g, other)
	g.wrong(groundWorks, p, other, nil)
	g.wrong(groundStaff, p, third, nil)
	g.wrong(groundWorks, other, p, nil)
	g.state.Closing = &Closing{Left: 1}
	g.finish()
	g.StopWatching()
	g.RemovePlayer(p.ID)
	equal(t, "nothing against them", len(other.Grounds)+len(third.Grounds), 0)
	equal(t, "nor kept", len(g.court.facts)+len(g.court.debts), 0)
	do(t, g, other, Action{Type: "carryOn"})
	do(t, g, third, Action{Type: "carryOn"})
	for range 60 {
		id := g.Pending()[0]
		must(t, g.Apply(id, g.BotAction(id)))
		checkInvariants(t, g)
		checkCourt(t, g)
	}
}

func TestARematchStartsClean(t *testing.T) {
	g := ended(t, 2)
	a := g.state.Players[0]
	do(t, g, a, Action{Type: "carryOn"})
	g.StopAsking()
	do(t, g, g.player(g.state.HostID), Action{Type: "stopHere"})
	a.Comebacks, g.firstOut, g.dreamt = []Comeback{{Kind: lossBroke, Back: true}}, 9, true
	a.Reserved, a.Ministry, a.Car, a.Missed = 5, &Ministry{}, &Car{}, &Missed{}
	a.wheels, a.post = wheels{}, post{untaxed: 9}
	must(t, g.Rematch(g.state.HostID))
	s := g.state
	equal(t, "nothing left of the last game", s.Closing == nil && s.Call == nil && s.CallIn == 0 && s.Result == nil && s.Encore == nil && g.after.saved == nil && len(g.after.leavers) == 0, true)
	equal(t, "nor of the race", g.firstOut == 0 && !g.dreamt && s.Race.Round == 0, true)
	for _, p := range s.Players {
		equal(t, "nor of what anybody did", p.LastChoice == "" && len(p.Comebacks) == 0 && !p.Resting &&
			p.Fame == nil && p.Standing == nil && p.Reserved == 0 && p.Ministry == nil && p.Car == nil && p.Missed == nil && p.post.untaxed == 0, true)
	}
}

func TestEverybodyMayLeaveWhilePlayingOn(t *testing.T) {
	g := ended(t, 2)
	do(t, g, g.state.Players[0], Action{Type: "carryOn"})
	g.StopAsking()
	g.RemovePlayer(g.state.Players[0].ID)
	equal(t, "one is enough", g.inPlay(), true)
	equal(t, "nobody is added to a finale that is over", len(g.after.leavers), 0)
	g.RemovePlayer(g.state.Players[0].ID)
	equal(t, "nobody is not", g.state.Phase, phaseOver)
}

// playsOn has whoever is left at the end of a random game play on, if any of them are people.
func playsOn(g *Game) bool {
	if g.state.Result == nil || g.after.saved != nil {
		return false
	}
	g.StopWatching()
	for _, p := range g.people() {
		if g.Apply(p.ID, Action{Type: "carryOn"}) == nil {
			g.StopAsking()
			return g.inPlay()
		}
	}
	return false
}
