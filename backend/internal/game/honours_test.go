package game

import (
	"fmt"
	"math/rand/v2"
	"slices"
	"strings"
	"testing"
)

func honourLines() []string {
	c := content().honours
	lines := append([]string{c.Near, c.Accepted.Titled, c.Accepted.Plain, c.Lost, c.Declined, c.Caller.Yes, c.Caller.No, c.Caller.Silence, c.Caller.Lesson, c.Caller.Barred, c.Caller.Later}, c.Answers...)
	for _, l := range c.Letters {
		lines = append(lines, l.Title, l.Body)
	}
	for _, m := range c.Caller.Callers {
		lines = append(lines, m.Title, m.Body, m.Bought, m.Turned)
	}
	return lines
}

// willing are dice on which an honour always comes, and unwilling ones on which it never does.
type willing uint64

func (w willing) Uint64() uint64 { return uint64(w) }

var (
	alwaysYes = rand.New(willing(1 << 32)) // nought itself is thrown again for ever
	alwaysNo  = rand.New(willing(1<<64 - 1))
)

// reputed is a table in The Good Life, with whoever has the turn having this reputation. A letter comes whenever it may.
func reputed(t *testing.T, players, reputation int) (*Game, *Player) {
	t.Helper()
	g := table(t, players)
	for _, p := range g.state.Players {
		sendOut(p, 1_000_000)
		g.becomeKnown(p)
	}
	g.GiveHonours(alwaysYes)
	p := current(g)
	p.Fame.Reputation = reputation
	g.nameThem(p)
	return g, p
}

// turnOf passes the turn round to somebody, as if nothing had happened on it.
func turnOf(g *Game, p *Player) {
	g.beginTurn(g.indexOf(p.ID))
	g.takeStock(p.ID)
}

// written has a letter from the Cabinet Office waiting for whoever has the turn.
func written(t *testing.T, players int) (*Game, *Player) {
	t.Helper()
	g, p := reputed(t, players, 70)
	turnOf(g, p)
	turnOf(g, p)
	if g.Mine(p.ID).Honours.Letter == nil {
		t.Fatal("there should be a letter")
	}
	return g, p
}

func TestALetterTakesAGoodNameForTwoTurnsRunning(t *testing.T) {
	g, p := reputed(t, 3, trustedFrom)
	has := func() bool { return p.honours.letter != nil }
	turnOf(g, p)
	equal(t, "after one turn", has(), false)
	p.Fame.Reputation = trustedFrom - 1
	turnOf(g, p)
	p.Fame.Reputation = trustedFrom
	turnOf(g, p)
	equal(t, "after a turn, a worse one and another", has(), false)
	turnOf(g, p)
	equal(t, "after two running", has(), true)

	p.honours.letter = nil
	turnOf(g, p)
	equal(t, "and never a second", has(), false)

	g, p = reputed(t, 2, topReputation)
	g.GiveHonours(alwaysNo)
	for range 20 {
		turnOf(g, p)
	}
	equal(t, "it is never certain", has(), false)
	equal(t, "the least chance", honourChance(60, 60), honourPercent)
	equal(t, "the most", honourChance(topReputation, 80), honourMost)
	equal(t, "and more for a better name", honourChance(80, 60) > honourPercent, true)
}

func TestALongerGameAsksForABetterName(t *testing.T) {
	g := lobby(t, 2)
	equal(t, "normal", g.state.Race.Worth.HonourFrom, 60)
	must(t, g.SetLength("p0", raceLong))
	equal(t, "long", g.state.Race.Worth.HonourFrom, 80)
}

func TestNobodyIsWrittenToWhoIsNotThereToReadIt(t *testing.T) {
	for name, set := range map[string]func(*Game, *Player){
		"away":            func(g *Game, p *Player) { g.SetConnected(p.ID, false) },
		"in bed":          func(g *Game, p *Player) { must(t, g.GoToBed(p.ID)) },
		"played for":      func(g *Game, p *Player) { g.SetStill(p.ID, true) },
		"the last lap":    func(g *Game, _ *Player) { g.startClosing(closingCalled, "") },
		"playing on":      func(g *Game, _ *Player) { g.state.Encore = &Encore{} },
		"resting":         func(_ *Game, p *Player) { p.Resting = true },
		"paid for a word": func(_ *Game, p *Player) { p.honours.barred = true },
	} {
		g, p := reputed(t, 3, 90)
		set(g, p)
		for range 3 {
			g.hearOfHonours(p)
		}
		if p.honours.letter != nil {
			t.Errorf("a letter came to somebody %s", name)
		}
	}
	g, p := reputed(t, 3, 90)
	g.SetConnected(p.ID, false)
	turnOf(g, p)
	turnOf(g, p)
	g.SetConnected(p.ID, true)
	turnOf(g, p)
	equal(t, "it comes once they are back", p.honours.letter != nil, true)
}

func TestAccepting(t *testing.T) {
	for option, want := range []struct{ name, title string }{{"Sir Player 1", titleSir}, {"Dame Player 1", titleDame}, {"Player 1", ""}} {
		g, p := written(t, 3)
		p.Name = "Player 1"
		g.state.Landmarks[0].Parts = []Part{{PlayerID: p.ID, Name: p.Name}}
		points, reputation := p.score(g).Total, p.repute()
		must(t, g.Apply(p.ID, Action{Type: "answerHonour", Option: option}))
		equal(t, "name", p.Name, want.name)
		equal(t, "title", p.Honour.Title, want.title)
		equal(t, "in the scores", p.score(g).Name, want.name)
		equal(t, "on what they built", g.state.Landmarks[0].Parts[0].Name, want.name)
		equal(t, "no points", p.score(g).Total, points)
		equal(t, "nor any reputation", p.repute(), reputation)
		equal(t, "the table is told", timesTold(g, saysHonoured), 1)
		if log := g.state.Log[len(g.state.Log)-1].Text; !strings.Contains(log, want.name) || !strings.Contains(log, "Palace") {
			t.Errorf("the log says %q", log)
		}
		mine := g.Mine(p.ID).Honours
		equal(t, "the letter is answered", mine.Letter == nil && mine.Reply != "", true)
		refused(t, g.Apply(p.ID, Action{Type: "answerHonour", Option: option}))
		turnOf(g, p)
		equal(t, "the reply goes", g.honoursOf(p) == nil, true)
	}
}

// The Cabinet Office asks whether they would be content, in confidence, and they answer in writing. The Palace comes after the list.
func TestTheCabinetOfficeWritesAndNotThePalace(t *testing.T) {
	c := content().honours
	for _, l := range c.Letters {
		for _, word := range []string{"Cabinet Office", "content", "the King", "knighthood"} {
			if !strings.Contains(l.Body, word) {
				t.Errorf("%q does not mention %q", l.Title, word)
			}
		}
		if palace, list := strings.Index(l.Body, "Palace"), strings.Index(l.Body, "list is published"); palace >= 0 && (list < 0 || palace < list) {
			t.Errorf("in %q the Palace comes before the list", l.Title)
		}
	}
	for _, reply := range []string{c.Accepted.Titled, c.Accepted.Plain} {
		if list, palace := strings.Index(reply, "list was published"), strings.Index(reply, "Palace"); list < 0 || palace < list {
			t.Errorf("the list and then the Palace: %q", reply)
		}
	}
	if strings.Contains(c.Declined, "Palace") {
		t.Errorf("the Palace has never heard of it: %q", c.Declined)
	}
}

func TestSomebodyWhoSatDownWithATitleHasOnlyOne(t *testing.T) {
	g, p := written(t, 2)
	p.Name = "Sir Toby"
	do(t, g, p, Action{Type: "answerHonour", Option: acceptDame})
	equal(t, "name", p.Name, "Dame Toby")
	g.adjust(p, -topReputation)
	equal(t, "and has their own back", p.Name, "Sir Toby")
}

func TestTheLetterAndDecliningAreNobodyElsesBusiness(t *testing.T) {
	g, p := reputed(t, 3, 70)
	turnOf(g, p)
	g.office.rng = nil
	turnOf(g, p)
	without := snapshot(t, g)

	g, p = reputed(t, 3, 70)
	turnOf(g, p)
	turnOf(g, p)
	equal(t, "the state is what it would have been", snapshot(t, g), without)
	letter := g.Mine(p.ID).Honours.Letter
	equal(t, "with four answers", len(letter.Answers), declineIt+1)
	for _, other := range g.state.Players {
		if mine := g.Mine(other.ID); other != p && mine != nil && mine.Honours != nil {
			t.Fatalf("%s knows something: %+v", other.ID, mine.Honours)
		}
	}
	log, happened, before := len(g.state.Log), len(g.state.Happenings), snapshot(t, g)
	must(t, g.Apply(p.ID, Action{Type: "answerHonour", Option: declineIt}))
	equal(t, "nothing at all has changed", snapshot(t, g), before)
	equal(t, "and they know that it was heard", g.Mine(p.ID).Honours.Reply, content().honours.Declined)
	equal(t, "their name is what it was", p.repute(), 70)
	equal(t, "nothing in the log", len(g.state.Log), log)
	equal(t, "nothing on the board", len(g.state.Happenings), happened)
	equal(t, "no honour", p.Honour == nil, true)
	raw := snapshot(t, g)
	for _, word := range []string{"Palace", "Cabinet", "knighthood", "honours", "declin"} {
		if strings.Contains(raw, word) {
			t.Fatalf("the table can read %q", word)
		}
	}
	for range 5 {
		turnOf(g, p)
	}
	equal(t, "and it never comes again", p.honours.letter == nil, true)
}

func TestALetterWaitsThroughEverything(t *testing.T) {
	g, p := written(t, 3)
	other := after(g, p)
	refused(t, g.Apply(other.ID, Action{Type: "answerHonour"}))
	for _, option := range []int{-1, 4} {
		refused(t, g.Apply(p.ID, Action{Type: "answerHonour", Option: option}))
	}
	still := func(when string) {
		t.Helper()
		if mine := g.Mine(p.ID); mine == nil || mine.Honours == nil || mine.Honours.Letter == nil || p.Honour != nil {
			t.Fatalf("the letter should still be there %s", when)
		}
	}
	do(t, g, p, Action{Type: "callTime"})
	still("during a vote")
	do(t, g, other, Action{Type: "vote", Option: voteNo})
	g.SetPause(&Pause{ByID: p.ID, On: true})
	still("during a pause")
	g.SetPause(nil)
	must(t, g.PlayFor(p.ID))
	still("after they were played for")
	for i := 0; g.state.TurnID == p.ID && i < 20; i++ {
		must(t, g.PlayFor(p.ID))
		still("whatever came on a card")
	}
	turnOf(g, p)
	still("on their next turn")
	g.SetConnected(p.ID, false)
	g.SetConnected(p.ID, true)
	still("after they dropped out")
	g.startClosing(closingCalled, "")
	still("once the last lap is called")
	g.beginTurn(g.indexOf(other.ID))
	must(t, g.Apply(p.ID, Action{Type: "answerHonour", Option: acceptPlain})) // it takes no turn
	equal(t, "honoured", p.Honour != nil, true)
}

func TestTheLastQuestionIsTooLate(t *testing.T) {
	g, players := asked(t, func(g *Game, players []*Player) {
		players[0].honours.letter = &OfferLetter{Title: "A letter"}
	}, 1_000_000, 1_000_000)
	equal(t, "taken back", players[0].honours.letter == nil, true)
	refused(t, g.Apply(players[0].ID, Action{Type: "answerHonour"}))
	nobodySays(t, g)
	refused(t, g.Apply(players[0].ID, Action{Type: "answerHonour"}))
}

func TestABadNameForfeitsIt(t *testing.T) {
	g, p := written(t, 3)
	name := p.Name
	do(t, g, p, Action{Type: "answerHonour", Option: acceptDame})
	g.adjust(p, doubtedBelow-p.repute())
	equal(t, "at 30 they keep it", p.Honour != nil, true)
	g.adjust(p, -1)
	equal(t, "under 30 they do not", p.Honour == nil && p.Name == name, true)
	equal(t, "told once", timesTold(g, saysHonourLost), 1)
	equal(t, "they are told in place of being congratulated", g.Mine(p.ID).Honours.Reply, content().honours.Lost)
	turnOf(g, p)
	equal(t, "still on their next turn", g.Mine(p.ID).Honours.Reply, content().honours.Lost)
	turnOf(g, p)
	equal(t, "and then no more", p.honours.reply, "")
	equal(t, "no moment to remember", strings.Contains(kindsOf(p.past.moments), momentHonour), false)
	g.adjust(p, 60)
	for range 5 {
		turnOf(g, p)
	}
	equal(t, "it does not come back", p.Honour == nil && p.honours.letter == nil, true)

	g, p = written(t, 3)
	g.adjust(p, -60)
	equal(t, "nor does a letter wait for a bad name", p.honours.letter == nil && timesTold(g, saysHonourLost) == 0, true)
}

func TestAForfeitAtTheFinalCount(t *testing.T) {
	g, players := asked(t, func(g *Game, players []*Player) {
		p := players[0]
		g.GiveHonours(alwaysYes)
		g.becomeKnown(p)
		g.honour(p, titleSir)
		p.Fame.Reputation = doubtedBelow
		p.Fame.due = []owed{{-10, "A card", "It came out."}}
	}, 0, 0)
	nobodySays(t, g)
	equal(t, "over", g.state.Phase, phaseOver)
	equal(t, "gone", players[0].Honour == nil, true)
	for _, s := range g.state.Result.Scores {
		if strings.HasPrefix(s.Name, titleSir) {
			t.Errorf("the podium still says %s", s.Name)
		}
	}
}

func TestARematchBeginsWithoutTitles(t *testing.T) {
	g, p := written(t, 2)
	name := p.Name
	do(t, g, p, Action{Type: "answerHonour"})
	equal(t, "the name they sat down with", p.GivenName(), name)
	told := g.office.letters
	g.openLobby()
	p = g.player(p.ID)
	equal(t, "their own name", p.Name, name)
	equal(t, "nothing left over", p.Honour == nil && !p.honours.offered && g.Mine(p.ID) == nil, true)
	equal(t, "and the next letter is another", g.office.letters, told)
	equal(t, "in other words", content().honours.Letters[told%len(content().honours.Letters)] != content().honours.Letters[(told-1)%len(content().honours.Letters)], true)
}

func TestLeavingWithATitle(t *testing.T) {
	g, p := written(t, 3)
	do(t, g, p, Action{Type: "answerHonour"})
	g.RemovePlayer(p.ID)
	checkInvariants(t, g)
	g, p = written(t, 3)
	g.RemovePlayer(p.ID)
	checkInvariants(t, g)
	equal(t, "nobody knows that there was a letter", strings.Contains(snapshot(t, g), "Cabinet"), false)
}

func TestAKnighthoodIsToldAfterwards(t *testing.T) {
	g, p := written(t, 2)
	do(t, g, p, Action{Type: "answerHonour"})
	told := slices.IndexFunc(p.bestMoments(1), func(m Moment) bool { return m.Kind == momentHonour && m.What == "sir" })
	equal(t, "a moment to remember", told >= 0, true)
	for _, dreamt := range []bool{false, true} {
		if dreamt {
			p.DreamTurn = 1
			p.LastChoice = lastRunning
			g.state.Suits = []Suit{{FromID: p.ID, ToID: after(g, p).ID, Outcome: &SuitOutcome{Result: endWon}}}
		}
		told := g.tales(p)
		if !slices.ContainsFunc(told, func(t tale) bool { return t.about == tellsHonour }) || len(told) != epilogueLines {
			t.Errorf("ten years on nobody mentions it: %+v", told)
		}
	}
}

func TestPeopleSayGoodThings(t *testing.T) {
	g, p := reputed(t, 2, 49)
	near := func() bool { m := g.Mine(p.ID); return m != nil && m.Honours != nil && m.Honours.Near != "" }
	equal(t, "not yet", near(), false)
	p.Fame.Reputation = 50
	equal(t, "now", near(), true)
	g.startClosing(closingCalled, "")
	equal(t, "too late", near(), false)
}

// calledOn has the man who sells honours at the door of whoever has the turn.
func calledOn(t *testing.T, reputation int) (*Game, *Player) {
	t.Helper()
	g, p := reputed(t, 2, reputation)
	g.state.Phase, g.state.Card, g.state.Waiting = phaseCard, &Card{ID: "c", Kind: kindPayday, Taken: true}, []string{p.ID}
	do(t, g, p, Action{Type: "done"})
	return g, p
}

func TestAManWhoSellsHonours(t *testing.T) {
	for _, reputation := range []int{49, 60, 90} {
		if g, _ := calledOn(t, reputation); g.state.Card != nil && g.state.Card.Kind == kindCaller {
			t.Errorf("he called on somebody with a reputation of %d", reputation)
		}
	}
	g, p := calledOn(t, 55)
	equal(t, "he calls", g.state.Card.Kind, kindCaller)
	equal(t, "on the same turn", g.state.TurnID, p.ID)
	checkInvariants(t, g)
	cash, cost := p.Cash, g.state.Card.Publicity.Costs[callerYes]
	equal(t, "what he asks", cost, 40_000)

	do(t, g, p, Action{Type: "answer", Option: callerNo})
	equal(t, "no costs nothing", p.Cash == cash && p.repute() == 55 && !p.honours.barred, true)
	do(t, g, p, Action{Type: "done"})
	equal(t, "and the turn is over", g.state.TurnID != p.ID, true)

	g, p = calledOn(t, 55)
	do(t, g, p, Action{Type: "done"})
	equal(t, "nor does saying nothing", p.Cash == cash && !p.honours.barred && g.state.Card.Publicity.Outcome.Chosen == -1, true)
	do(t, g, p, Action{Type: "done"})
	equal(t, "over", g.state.TurnID != p.ID, true)

	g, p = calledOn(t, 55)
	do(t, g, p, Action{Type: "answer", Option: callerYes})
	equal(t, "yes costs what he said", p.Cash, cash-cost)
	equal(t, "it may come out, and they know it", len(g.Mine(p.ID).Secrets), 1)
	equal(t, "no title", p.Honour == nil, true)
	do(t, g, p, Action{Type: "done"})
	turnOf(g, p)
	equal(t, "it comes out", p.repute(), 55+callerCosts)
	p.Fame.Reputation = 95
	for range 5 {
		turnOf(g, p)
	}
	equal(t, "and there is never a real one", p.honours.letter == nil && !strings.Contains(snapshot(t, g), "good things"), true)

	g, p = reputed(t, 2, 55)
	p.Cash = 1_000
	equal(t, "he wants somebody who can pay", g.callOn(p), false)
}

// Without its letters, its visits and its titles a whole game is the same, card by card and roll by roll.
func TestHonoursChangeNoOtherCardOrRoll(t *testing.T) {
	visits, letters := 0, 0
	for seed := range uint64(40) {
		play := func(with bool) (cards []string) {
			g := newBotGame(t, seed, 4)
			if !with {
				g.office = office{}
			}
			must(t, g.Start("p0"))
			for g.inPlay() && g.state.TurnNo < 4*simTurnsPerPlayer {
				id := g.Pending()[0]
				a := g.BotAction(id)
				if a.Type == "answerHonour" {
					letters++
				}
				own := a.Type == "answerHonour" || g.state.Card != nil && g.state.Card.Kind == kindCaller
				must(t, g.Apply(id, a))
				if c := g.state.Card; c != nil && c.Kind == kindCaller {
					if !own {
						visits++
					}
					continue
				}
				if own && a.Type != "done" {
					continue
				}
				line := fmt.Sprintf("%d %s %s", g.state.TurnNo, g.state.Phase, g.state.TurnID)
				if c := g.state.Card; c != nil {
					line += fmt.Sprintf(" %s %s %s %d", c.Kind, c.Title, c.Body, c.Cost)
				}
				if r := g.state.LastRoll; r != nil {
					line += fmt.Sprint(r.Dice, r.To)
				}
				for _, p := range g.state.Players {
					line += fmt.Sprintf(" %d/%d", p.Cash, p.repute())
				}
				cards = append(cards, line)
			}
			return cards
		}
		with, without := play(true), play(false)
		with, without = slices.Compact(with), slices.Compact(without) // a visit takes a move of its own
		if at := firstApart(with, without); at >= 0 {
			t.Fatalf("seed %d: move %d is\n%s\nand would have been\n%s", seed, at, with[at], without[at])
		}
	}
	if visits == 0 || letters == 0 {
		t.Fatalf("%d visits and %d letters are too few to tell", visits, letters)
	}
}

func firstApart(a, b []string) int {
	for i := range min(len(a), len(b)) {
		if a[i] != b[i] {
			return i
		}
	}
	if len(a) != len(b) {
		return min(len(a), len(b)) - 1
	}
	return -1
}

func TestBotsNearlyAlwaysAccept(t *testing.T) {
	g, p := written(t, 2)
	g.GiveHonours(honourDice(1))
	said := map[int]int{}
	for range 2_000 {
		a, ok := g.botHonour(p)
		equal(t, "an answer", ok && a.Type == "answerHonour", true)
		said[a.Option]++
	}
	if said[declineIt] > 200 || said[acceptSir] < 700 || said[acceptDame] < 700 || said[acceptPlain] == 0 {
		t.Errorf("they said %v", said)
	}
}

// checkHonour is part of checkInvariants.
func checkHonour(t *testing.T, p *Player) {
	t.Helper()
	h := p.honours
	if p.Honour != nil && (p.repute() < doubtedBelow || h.letter != nil || !h.offered || p.Honour.Title != "" && !strings.HasPrefix(p.Name, p.Honour.Title+" ")) {
		t.Fatalf("%s has an honour that cannot be: %+v %+v", p.Name, p.Honour, h)
	}
	if p.Honour == nil && p.Name != p.GivenName() || h.letter != nil && !h.offered {
		t.Fatalf("%s has a title or a letter from nowhere: %+v", p.Name, h)
	}
}
