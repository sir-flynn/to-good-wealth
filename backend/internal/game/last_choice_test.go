package game

import (
	"slices"
	"strings"
	"testing"
)

// inTheGrind is a table with this many rounds left, counting the one it is in.
func inTheGrind(t *testing.T, left int) (*Game, *Player) {
	t.Helper()
	g := table(t, 2)
	p := current(g)
	g.state.Closing = &Closing{Left: left}
	ready(g, p)
	return g, p
}

// lastTurn has a player with something to their name finish the last turn they will have.
func lastTurn(t *testing.T, players int) (*Game, *Player) {
	t.Helper()
	g, p := outThere(t, players)
	g.startClosing(closingLate, "")
	g.closeRound()
	ready(g, p)
	g.show(p, Card{Kind: kindSetback, Title: "Rain"})
	do(t, g, p, Action{Type: "done"})
	return g, p
}

func TestTheLastChoice(t *testing.T) {
	for option, want := range []string{lastRunning, lastHanded, lastGiven} {
		g, p := lastTurn(t, 2)
		equal(t, "asked", g.state.Card.Kind, kindLast)
		refused(t, g.Apply(p.ID, Action{Type: "lastChoice", Option: 3}))
		refused(t, g.Apply(p.ID, Action{Type: "lastChoice", Option: -1}))
		refused(t, g.Apply(after(g, p).ID, Action{Type: "lastChoice"}))
		points := p.score(g)
		do(t, g, p, Action{Type: "lastChoice", Option: option})
		equal(t, "chosen", p.LastChoice, want)
		equal(t, "no points", p.score(g), points)
		equal(t, "on to the next", g.state.TurnID, after(g, p).ID)
		refused(t, g.Apply(p.ID, Action{Type: "lastChoice"}))
	}
}

func TestSayingNothingKeepsItRunning(t *testing.T) {
	g, p := lastTurn(t, 2)
	must(t, g.PlayFor(p.ID))
	equal(t, "running", p.LastChoice, lastRunning)
}

func TestNobodyIsAskedAboutNothing(t *testing.T) {
	g, p := outThere(t, 2)
	p.Holdings = []Holding{}
	g.state.Closing = &Closing{Left: 1}
	ready(g, p)
	g.show(p, Card{Kind: kindSetback, Title: "Rain"})
	do(t, g, p, Action{Type: "done"})
	equal(t, "on to the next", g.state.TurnID, after(g, p).ID)
}

func TestBotsChooseByStyle(t *testing.T) {
	for _, style := range styles {
		g, p := lastTurn(t, 2)
		p.Style = style
		must(t, g.Apply(p.ID, g.BotAction(p.ID)))
		equal(t, style, p.LastChoice, botLasts[style])
		equal(t, "one of the three", slices.Contains(lastChoices, p.LastChoice), true)
	}
}

func TestLooseEnds(t *testing.T) {
	g, p, other := courtTable(t, 2)
	winDream(g, p)
	winDream(g, other)
	s := sued(t, g, p, other)
	id := s.ID
	settleFacts(g, id, true)
	p.Fame.due = append(p.Fame.due, owed{-6, "The slide", "Somebody has found it."})
	g.state.Closing = &Closing{Left: 1}
	g.finish()
	loose := g.state.Result.Loose
	equal(t, "how many", len(loose), 2)
	equal(t, "the case first", loose[0].Kind+loose[0].Ref+loose[0].PlayerID, looseSuit+id+other.ID)
	equal(t, "with the judge's words", loose[0].Text, lastSuit(g).Outcome.Line)
	news := loose[1]
	equal(t, "then the news", news.Kind+news.PlayerID+news.About+news.Text, looseNews+p.ID+"The slide"+"Somebody has found it.")
	equal(t, "what it did to their name", news.Change, -6)
}

func TestTheEpilogues(t *testing.T) {
	g, p := outThere(t, 3)
	other, third := after(g, p), after(g, after(g, p))
	p.Gifts = []Gift{{FromID: other.ID, Kind: giftGarden, Ornament: "swan", Answered: giftKept}}
	p.LastChoice = lastGiven
	other.Holdings, other.Stamps, other.Pension, other.Children = []Holding{}, []Stamp{}, Pension{}, 0
	g.RemovePlayer(third.ID)
	g.state.Closing = &Closing{Left: 1}
	g.finish()
	all := g.state.Result.Epilogues
	equal(t, "everybody, and whoever had left", len(all), 3)
	equal(t, "one line for them", len(all[2].Lines) == 1 && all[2].Left && all[2].Name == third.Name, true)
	used := map[string]bool{}
	for _, e := range all {
		for _, line := range e.Lines {
			if strings.ContainsAny(line, "{}") || used[line] {
				t.Errorf("%q is not finished, or has been said before", line)
			}
			used[line] = true
		}
	}
	mine := all[g.indexOf(p.ID)]
	equal(t, "three lines", len(mine.Lines), 3)
	equal(t, "the gift", strings.Contains(mine.Lines[0], other.Name), true)
	equal(t, "what came from The Grind", strings.Contains(mine.Lines[1], p.Holdings[0].Name), true)
	equal(t, "for the camera", mine.HoldingID, p.bestThing().ID)
	bare := all[g.indexOf(other.ID)]
	equal(t, "somebody with nothing has their dream still to come, and a seat", len(bare.Lines), 2)
}

func TestWhatWasKeptFitsEveryLastChoice(t *testing.T) {
	e := content().ending.Epilogues
	for _, line := range slices.Concat(e[tellsHome], e[tellsWork]) {
		for _, claim := range []string{"still own", "still run", "looks in", "will not hear", "gave", "sold", "first thing"} {
			if strings.Contains(line, claim) {
				t.Errorf("%q may be followed by its owner giving it away, or keeping it", line)
			}
		}
	}
}

// endingLines are the words of the end, for the check on what does not belong in the game.
func endingLines() []string {
	e := content().ending
	lines := slices.Concat([]string{e.Last.Title, e.Last.Body}, e.Last.Answers, e.Leavers, e.Postcards, e.Empty)
	for _, words := range e.Epilogues {
		lines = append(lines, words...)
	}
	return lines
}

func TestTheEndHasAllItsWords(t *testing.T) {
	e := content().ending
	equal(t, "a line for each choice", len(e.Last.Answers), len(lastChoices))
	for _, about := range slices.Concat(lastChoices, []string{
		tellsWon, tellsLost, tellsSettled, tellsWeekend, tellsBuilder, tellsGarden, tellsSeat, tellsHome, tellsWork, tellsDream, tellsWishing,
		tellsMarried, tellsParents, tellsPension, tellsTravels, tellsTable,
	}) {
		if len(e.Epilogues[about]) < 3 {
			t.Errorf("there is too little to say about %q", about)
		}
	}
	if len(e.Leavers) < 3 || len(e.Postcards) < 3 || len(e.Empty) < 3 {
		t.Error("too few kind words")
	}
}

func TestATaxReturnComesBeforeTheLastChoice(t *testing.T) {
	g, p := inTheGrind(t, 1)
	p.Cash, p.Holdings = 50_000, []Holding{{ID: "h", Kind: kindBusiness, Name: "Corner laundrette", Cashflow: 100, Qty: 1, Plot: at(0)}}
	p.Ministry = &Ministry{Due: 200, DueIn: 6}
	g.show(p, Card{Kind: kindSetback, Title: "Rain"})
	do(t, g, p, Action{Type: "done"})
	equal(t, "first the return", g.state.Card.Return != nil, true)
	do(t, g, p, Action{Type: "answer", Option: returnPay})
	do(t, g, p, Action{Type: "done"})
	equal(t, "then the choice", g.state.Card.Kind, kindLast)
	do(t, g, p, Action{Type: "lastChoice"})
	equal(t, "and on", g.state.TurnID, after(g, p).ID)
}

func TestLeavingWithTheLastChoiceOnTheTable(t *testing.T) {
	g, p := lastTurn(t, 3)
	next := after(g, p).ID
	g.RemovePlayer(p.ID)
	equal(t, "on to the next", g.state.TurnID, next)
	equal(t, "still playing", g.inPlay(), true)
}
