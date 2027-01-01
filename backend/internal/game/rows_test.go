package game

import (
	"encoding/json"
	"fmt"
	"slices"
	"strings"
	"testing"
)

const rowBest = 500_000 // the best payday of everybody at these tables

// rowTable is a table where everybody has been in The Good Life for a while, with one story's contract on offer.
func rowTable(t *testing.T, players int, story string, first int) *Game {
	t.Helper()
	g := table(t, players)
	for _, p := range g.state.Players {
		sendOut(p, 0)
		p.taxes().paydays = rowPaydaysOut
		p.Scale = rowBest
		g.becomeKnown(p)
	}
	c := content().rows
	s := c.Stories[slices.IndexFunc(c.Stories, func(s rowStory) bool { return s.ID == story })]
	g.offerRow(s, c.Countries[first], c.Countries[1-first])
	return g
}

// sign has a player take the contract.
func sign(t *testing.T, g *Game, p *Player) {
	t.Helper()
	g.handTurn(p)
	g.showContract(p)
	do(t, g, p, Action{Type: "answer", Option: rowSign, Ref: g.state.Row.ID})
}

func (g *Game) handTurn(p *Player) {
	g.state.TurnID, g.state.Phase, g.state.Card, g.state.Waiting = p.ID, phaseRoll, nil, []string{}
}

// headline has the papers speak, and lets the round go by after which the notices come.
func headline(g *Game, strong bool) {
	g.speak()
	g.rows.strong = strong
	g.state.Row.Left--
}

func respondTo(t *testing.T, g *Game, p *Player, option int) {
	t.Helper()
	g.handTurn(p)
	if !g.rowTurn(p, 0) {
		t.Fatal("there was no notice")
	}
	if option == rowSilent {
		do(t, g, p, Action{Type: "done"})
		return
	}
	do(t, g, p, Action{Type: "answer", Option: option, Ref: g.state.Row.ID})
}

func dues(p *Player) int {
	sum := 0
	if p.RowBill != nil {
		for _, d := range p.RowBill.Dues {
			sum += d
		}
	}
	return sum
}

// Whether something has been done or only said is for the words to tell. Everything else that anybody is sent has to be the same.
func TestTheSignIsOnlyInTheWords(t *testing.T) {
	c := content().rows
	for _, s := range c.Stories {
		for _, option := range []int{rowSilent, 0, 1, 2} {
			seen := []string{}
			for _, strong := range []bool{true, false} {
				g := rowTable(t, 3, s.ID, 0)
				for _, p := range g.state.Players[:2] {
					sign(t, g, p)
				}
				headline(g, strong)
				g.rows.wording = 0
				g.rows.story.Strong, g.rows.story.Weak = []string{"The same words."}, []string{"The same words."}
				all := snapshot(t, g)
				respondTo(t, g, g.state.Players[0], option)
				g.takeStock("p0")
				all += snapshot(t, g)
				for _, p := range g.state.Players {
					mine, err := json.Marshal(g.Mine(p.ID))
					must(t, err)
					all += string(mine)
				}
				seen = append(seen, all)
			}
			if seen[0] != seen[1] {
				t.Fatalf("%s: what is sent gives the sign away", s.ID)
			}
		}
	}
}

func TestEveryRowReadsWell(t *testing.T) {
	for _, s := range content().rows.Stories {
		for first := range 2 {
			g := rowTable(t, 2, s.ID, first)
			p := g.state.Players[0]
			here := content().rows.Countries[first]
			equal(t, "where", g.state.Row.Here, here)
			read := func(words ...string) {
				t.Helper()
				for _, w := range words {
					if w == "" || strings.Contains(w, "{") || len(w) > 330 {
						t.Errorf("%s: %q", s.ID, w)
					}
				}
			}
			sign(t, g, p)
			read(g.state.Card.Title, g.state.Card.Body, g.state.Card.Row.Outcome.Text, p.Contract.Title, g.state.Row.Body)
			for _, strong := range []bool{true, false} {
				for wording := range 2 {
					g.state.Row.Phase = rowOpen
					headline(g, strong)
					g.rows.wording = wording
					g.showNotice(p)
					read(append([]string{g.state.Card.Title, g.state.Card.Body, g.state.Row.Body}, g.state.Card.Row.More...)...)
				}
			}
			own := g.rows.story
			read(own.Came, own.Passed, own.Lesson, own.Row, own.Silent.Comes, own.Silent.Not)
			for _, a := range own.Answers {
				read(a.Label, a.Comes, a.Not)
			}
		}
	}
}

// The sums have to make reading worth while, and saying nothing never worth it.
func TestEveryAnswerIsBestForSomebody(t *testing.T) {
	for _, s := range content().rows.Stories {
		cost := func(c rowChoice, percent int) int { return c.Now*100 + c.If*percent }
		best := map[int][]int{}
		for percent := range 101 {
			least := 0
			for i, a := range s.Answers {
				if cost(a, percent) < cost(s.Answers[least], percent) {
					least = i
				}
			}
			best[least] = append(best[least], percent)
			if cost(s.Silent, percent) <= cost(s.Answers[least], percent) {
				t.Errorf("%s: saying nothing is as good as anything at %d%%", s.ID, percent)
			}
		}
		equal(t, s.ID+": answers that are best somewhere", len(best), len(s.Answers))
		safe, hope, half := 0, 0, 0
		for i, a := range s.Answers {
			if a.If < s.Answers[safe].If {
				safe = i
			}
			if a.If > s.Answers[hope].If {
				hope = i
			}
		}
		half = len(s.Answers) - safe - hope
		if !slices.Contains(best[half], 50) {
			t.Errorf("%s: going halfway should be best for somebody who cannot tell", s.ID)
		}
		saves, loses := cost(s.Answers[safe], rowUnlikely)-cost(s.Answers[hope], rowUnlikely), cost(s.Answers[hope], rowLikely)-cost(s.Answers[safe], rowLikely)
		if saves*2 < loses || saves > loses*2 {
			t.Errorf("%s: hope saves %d on a weak sign and loses %d on a strong one", s.ID, saves, loses)
		}
	}
}

func TestSigning(t *testing.T) {
	g := rowTable(t, 3, "breakfast", 0)
	a, b := g.state.Players[0], g.state.Players[1]
	sign(t, g, a)
	equal(t, "on signing", a.Cash, rowBest*rowSigning/100)
	equal(t, "each payday", a.Contract.Each, rowBest*rowEach/100)
	refused(t, g.Apply(a.ID, Action{Type: "answer", Option: rowRefuse, Ref: g.state.Row.ID})) // it has been answered
	g.rowPayday(a, 0)
	equal(t, "at a payday", a.Cash, rowBest*(rowSigning+rowEach)/100)
	equal(t, "had so far", a.Contract.Had, a.Cash)

	g.handTurn(b)
	g.showContract(b)
	equal(t, "what they were offered, if they are away", g.offered(b), g.state.Card.Title)
	do(t, g, b, Action{Type: "done"})
	equal(t, "saying nothing is no", b.Contract == nil && b.Cash == 0 && g.state.Card.Row.Outcome.Chosen == rowSilent, true)
	g.handTurn(b)
	equal(t, "asked once", g.rowTurn(b, 0), false)

	c := g.state.Players[2]
	headline(g, true)
	g.handTurn(c)
	equal(t, "nobody signs once the papers have spoken", g.rowTurn(c, 0), false)
	g.rowPayday(a, 0)
	equal(t, "nor is anybody paid", a.Cash, a.Contract.Had)
}

func TestOneDrawForTheWholeTable(t *testing.T) {
	for seed := range 40 {
		g := rowTable(t, 3, "breakfast", 0)
		g.rng = freshDice(uint64(seed))
		for _, p := range g.state.Players {
			sign(t, g, p)
			p.Cash = 0
		}
		headline(g, seed%2 == 0)
		for i, p := range g.state.Players[:2] {
			respondTo(t, g, p, 1+i)
		}
		g.newsOfRow()
		r := g.state.Row
		half, hope := []int{160_000, 560_000}, []int{0, 800_000}
		at := 0
		if *r.Came {
			at = 1
		}
		equal(t, "halfway", dues(g.state.Players[0]), half[at])
		equal(t, "carrying on", dues(g.state.Players[1]), hope[at])
		equal(t, "and what they are told", r.Lines[1].Cost, hope[at])
		equal(t, "a notice that never came costs nothing", dues(g.state.Players[2]), 0)
		equal(t, "and says so", r.Lines[2].Text, content().rows.Lost)
		for _, p := range g.state.Players {
			equal(t, "no contract is left", p.Contract == nil, true)
		}
	}
}

func TestACostComesOffFourPaydays(t *testing.T) {
	g := rowTable(t, 2, "breakfast", 0)
	p := g.state.Players[0]
	p.oweForRow("The row", 333_330)
	equal(t, "four of them", len(p.RowBill.Dues), rowDues)
	equal(t, "that add up", dues(p), 333_330)
	first := p.RowBill.Dues[0]

	p.Cash = 30_000 // as if a payday had brought it
	g.rowPayday(p, 30_000)
	equal(t, "never below nought", p.Cash, 0)
	equal(t, "the rest waits", dues(p), 333_330-30_000)
	equal(t, "for the next payday", p.RowBill.Dues[0], first*2-30_000)

	p.Cash = 1_000_000
	g.rowPayday(p, 0)
	equal(t, "savings are left alone", p.Cash, 1_000_000)
	for range 20 {
		if p.RowBill != nil {
			g.rowPayday(p, 100_000)
		}
	}
	equal(t, "paid in full", p.Cash, 1_000_000-(333_330-30_000))
	equal(t, "and forgotten", p.RowBill == nil, true)
}

func TestARowNeverTouchesPoints(t *testing.T) {
	g := rowTable(t, 2, "permits", 1)
	p := g.state.Players[0]
	g.takeStock(p.ID)
	state := func() string {
		p.refresh()
		return fmt.Sprint(p.score(g), p.Scale, p.empire(), p.OuterIncome, p.Finances)
	}
	before := state()
	still := func(what string) { t.Helper(); equal(t, what, state(), before) }
	sign(t, g, p)
	still("on signing")
	g.rowPayday(p, 100_000)
	still("at a payday")
	headline(g, true)
	respondTo(t, g, p, 0)
	still("on answering")
	g.newsOfRow()
	still("on hearing")
	g.rowPayday(p, 100_000)
	still("and on paying")
}

func TestTheLastLapSettlesARow(t *testing.T) {
	ready := func(t *testing.T) (*Game, *Player, *Player) {
		g := rowTable(t, 2, "breakfast", 0)
		a, b := g.state.Players[0], g.state.Players[1]
		sign(t, g, a)
		sign(t, g, b)
		a.Cash, b.Cash = 1_000_000, 100_000
		return g, a, b
	}
	t.Run("before the papers", func(t *testing.T) {
		g, a, _ := ready(t)
		g.startClosing(closingCalled, "")
		equal(t, "over", g.state.Row.Phase == rowOver && g.state.Row.Came == nil && a.Contract == nil, true)
		equal(t, "what it paid is kept", a.Cash, 1_000_000)
		equal(t, "and the table is told", g.state.Log[len(g.state.Log)-1].Text, g.state.Row.Body)
		equal(t, "that there was no trouble", g.state.Row.Body, strings.ReplaceAll(content().rows.Untested, "{here}", g.state.Row.Here))
	})
	t.Run("with nobody told", func(t *testing.T) {
		g, a, b := ready(t)
		headline(g, true)
		g.startClosing(closingCalled, "")
		equal(t, "nothing to pay", a.Cash+b.Cash, 1_100_000)
		equal(t, "and nothing drawn", g.state.Row.Came == nil, true)
		equal(t, "nor is it said that there was no trouble", g.state.Row.Body, strings.ReplaceAll(content().rows.Undecided, "{here}", g.state.Row.Here))
	})
	t.Run("half answered", func(t *testing.T) {
		g, a, b := ready(t)
		headline(g, true)
		respondTo(t, g, b, 0)
		g.startClosing(closingCalled, "")
		equal(t, "drawn there and then", g.state.Row.Came != nil, true)
		equal(t, "whoever had no answer to give", a.Cash, 1_000_000)
		equal(t, "is told why", g.state.Row.Lines[0].Text, content().rows.Unanswered)
		equal(t, "the other pays what they can", b.Cash, 0)
		equal(t, "and the rest at one more payday", len(b.RowBill.Dues), 1)
		equal(t, "of all of it", dues(b), 300_000)
	})
	t.Run("true odds", func(t *testing.T) {
		came := 0
		for seed := range 200 {
			g, a, _ := ready(t)
			g.rng = freshDice(uint64(seed))
			headline(g, true)
			respondTo(t, g, a, 2)
			g.startClosing(closingCalled, "")
			if *g.state.Row.Came {
				came++
				equal(t, "paid at once", a.Cash, 200_000)
			}
		}
		if came < 160 || came > 195 {
			t.Errorf("a strong sign came true %d times in 200", came)
		}
	})
	t.Run("with a card on the table", func(t *testing.T) {
		g, a, _ := ready(t)
		headline(g, true)
		g.handTurn(a)
		g.rowTurn(a, 0)
		g.startClosing(closingCalled, "")
		refused(t, g.Apply(a.ID, Action{Type: "answer", Option: 0, Ref: g.state.Row.ID}))
		do(t, g, a, Action{Type: "done"})
		equal(t, "it cost nothing", a.Cash, 1_000_000)
		equal(t, "and what they landed on comes next", g.state.Card.Kind != kindRow && g.state.TurnID == a.ID, true)
	})
	t.Run("just before a round begins", func(t *testing.T) {
		g, a, b := ready(t)
		headline(g, true)
		respondTo(t, g, a, 0)
		respondTo(t, g, b, 0)
		g.handTurn(b) // who has the last seat, and reaches the flag
		g.state.Race.Flag = 0
		g.endTurn()
		equal(t, "the last round", g.lastLap(), true)
		equal(t, "what came of it can still be read", g.state.Row != nil && g.state.Row.Came != nil, true)
		g.turnRows()
		equal(t, "until the end", g.state.Row != nil, true)
		g.finish()
		equal(t, "and no longer", g.state.Row == nil, true)
	})
	t.Run("bills from before", func(t *testing.T) {
		g, a, b := ready(t)
		headline(g, true)
		respondTo(t, g, a, 0)
		g.newsOfRow()
		g.startClosing(closingCalled, "")
		equal(t, "all at once", a.Cash, 600_000)
		equal(t, "with nothing left", a.RowBill == nil && b.RowBill == nil, true)
		g.turnRows()
		equal(t, "read by now, with nothing new in the last lap", g.state.Row == nil, true)
	})
}

func TestWhatComesFirst(t *testing.T) {
	g := rowTable(t, 2, "breakfast", 0)
	p := g.state.Players[0]
	land := func(pos int) string { // one step, to there
		t.Helper()
		g.handTurn(p)
		p.Pos = (pos + outerSize - 1) % outerSize
		g.moveOuter(p, 1)
		return g.state.Card.Kind
	}
	deal := spaceOf(g.state.Outer, kindDeal)
	for _, kind := range []string{kindVisit, kindGiving, kindDream} {
		if land(spaceOf(g.state.Outer, kind)) == kindRow {
			t.Errorf("a contract came with %s", kind)
		}
	}
	p.DreamTurn, p.landings = 1, publicEvery-1
	equal(t, "the press come before a contract", land(deal) != kindRow, true)
	equal(t, "which comes next", land(deal), kindRow)
	do(t, g, p, Action{Type: "answer", Option: rowSign, Ref: g.state.Row.ID})

	p.DreamTurn = 0
	g.speak()
	equal(t, "no notice in the round of the headline", land(deal) != kindRow, true)
	g.state.Row.Left--
	d := g.dream(p.DreamID)
	p.Cash = d.Price
	fillPassport(p, d.Stamps)
	equal(t, "a dream within reach comes before a notice", land(g.plotOf(p.DreamID)), kindDream)
	p.Cash, p.Stamps = 0, []Stamp{}
	paid := p.Contract.paydays
	equal(t, "and a notice before a payday", land(spaceOf(g.state.Outer, kindPayday)), kindRow)
	equal(t, "with the payday on the way paid once", p.Contract.paydays, paid+1)
}

func TestSilenceAndAbsence(t *testing.T) {
	for _, s := range content().rows.Stories {
		t.Run(s.ID, func(t *testing.T) {
			g := rowTable(t, 3, s.ID, 0)
			a, b, c := g.state.Players[0], g.state.Players[1], g.state.Players[2]
			for _, p := range g.state.Players {
				sign(t, g, p)
			}
			headline(g, false)
			respondTo(t, g, a, rowSilent)
			equal(t, "silence costs", dues(a), rowBest*s.Silent.Now/100)

			g.SetConnected(b.ID, false) // only just, which is no better
			respondTo(t, g, b, rowSilent)
			equal(t, "and so does dropping out at the last moment", dues(b), dues(a))

			g.SetConnected(c.ID, false)
			c.Missed.Turns = 1
			g.handTurn(c)
			g.rowTurn(c, 0)
			equal(t, "nothing was turned down", g.offered(c), "")
			must(t, g.PlayFor(c.ID))
			equal(t, "somebody away has the fairest answer given for them", dues(c), rowBest*s.Answers[s.Away].Now/100)
			equal(t, "which the table can see", g.state.Row.Lines[2].Answer, content().rows.Said.Away)
		})
	}
}

func TestWhatARowRefuses(t *testing.T) {
	g := rowTable(t, 2, "breakfast", 0)
	p, other := g.state.Players[0], g.state.Players[1]
	sign(t, g, p)
	headline(g, true)
	g.handTurn(p)
	g.rowTurn(p, 0)
	before := snapshot(t, g)
	for _, a := range []Action{{Option: 0}, {Option: 0, Ref: "row-0"}, {Option: 3, Ref: g.state.Row.ID}, {Option: -1, Ref: g.state.Row.ID}} {
		a.Type = "answer"
		refused(t, g.Apply(p.ID, a))
	}
	refused(t, g.Apply(other.ID, Action{Type: "answer", Ref: g.state.Row.ID}))
	equal(t, "nothing has changed", snapshot(t, g), before)
	do(t, g, p, Action{Type: "answer", Option: 1, Ref: g.state.Row.ID})
	refused(t, g.Apply(p.ID, Action{Type: "answer", Option: 0, Ref: g.state.Row.ID}))
}

func TestLeavingARow(t *testing.T) {
	g := rowTable(t, 3, "breakfast", 0)
	a, b := g.state.Players[0], g.state.Players[1]
	sign(t, g, a)
	sign(t, g, b)
	headline(g, true)
	respondTo(t, g, a, 2)
	g.RemovePlayer(a.ID)
	equal(t, "their line goes too", len(g.state.Row.Lines), 1)
	g.newsOfRow()
	g.startClosing(closingCalled, "")
	g.finish()
	g.StopWatching()
	must(t, g.Rematch(g.state.HostID))
	equal(t, "a rematch begins with none", g.state.Row == nil && len(g.rows.used) == 0 && g.rows.begun == 0, true)
}

func TestWhenRowsBegin(t *testing.T) {
	g := table(t, 2)
	for range 5 {
		g.turnRows()
	}
	equal(t, "nobody is out there yet", g.state.Row == nil, true)
	p := g.state.Players[0]
	sendOut(p, 0)
	p.taxes().paydays = 1
	g.turnRows()
	equal(t, "nor for long enough", g.state.Row == nil, true)
	p.taxes().paydays = 2
	g.turnRows()
	equal(t, "now", g.state.Row.Phase, rowOpen)
	seen := []string{g.state.Row.Story}

	sign(t, g, p)
	for range 20 {
		g.turnRows()
	}
	equal(t, "nobody has held it for long", g.state.Row.Phase, rowOpen)
	p.Contract.paydays = rowHeld
	flag := g.state.Race.Flag
	g.state.Race.Flag = g.standings()[0].Total + rowNearFlag
	for range 20 {
		g.turnRows()
	}
	equal(t, "somebody is close to the flag", g.state.Row.Phase, rowOpen)
	g.state.Race.Flag = flag
	g.state.World = &World{round: worldArrives}
	for range 20 {
		g.turnRows()
	}
	equal(t, "the world has the front page", g.state.Row.Phase, rowOpen)
	g.state.World = nil
	for g.state.Row.Phase == rowOpen {
		g.turnRows()
	}
	for left := rowRounds; left > 0; left-- {
		equal(t, "rounds until the news", g.state.Row.Left, left)
		g.turnRows()
	}
	equal(t, "then it is over", g.state.Row.Phase == rowOver && g.state.Row.Came != nil, true)

	for range 2 { // nobody wants the next one, which counts for nothing, and there is no fourth story
		g.turnRows()
		equal(t, "the next begins a round later", g.state.Row.Phase, rowOpen)
		seen = append(seen, g.state.Row.Story)
		g.rows.asked[p.ID] = true
		for range rowIdle {
			g.turnRows()
		}
		equal(t, "nobody signed", g.state.Row.Phase == rowOver && g.state.Row.Came == nil, true)
	}
	g.turnRows()
	equal(t, "no more", g.state.Row == nil, true)
	slices.Sort(seen)
	equal(t, "different stories", len(slices.Compact(seen)), 3)
}

func TestHowManyRows(t *testing.T) {
	for length, most := range mostRows {
		g := table(t, 2)
		g.state.Race.Length = length
		p := g.state.Players[0]
		sendOut(p, 0)
		p.taxes().paydays = 2
		g.rows.begun = most
		g.turnRows()
		equal(t, "no more in a "+length+" game", g.state.Row == nil, true)
		g.rows.begun--
		g.turnRows()
		equal(t, "one more in a "+length+" game", g.state.Row != nil, true)
	}
}

func TestBotsReadANotice(t *testing.T) {
	g := rowTable(t, 2, "permits", 0)
	p := g.state.Players[0]
	sign(t, g, p)
	for _, strong := range []bool{true, false} {
		headline(g, strong)
		g.handTurn(p)
		g.rowTurn(p, 0)
		given := map[int]int{}
		for range 3_000 {
			a, ok := g.botRow(p, g.state.Card)
			equal(t, "answers", ok && a.Ref == g.state.Row.ID, true)
			given[a.Option]++
		}
		right, wrong := given[2], given[0] // leaving, for a strong sign
		if !strong {
			right, wrong = wrong, right
		}
		if right < wrong*3/2 || right > wrong*5/2 || given[1] < 450 || given[1] > 750 {
			t.Errorf("strong %v: %v", strong, given)
		}
	}
}

func TestTheMicrophone(t *testing.T) {
	c := content().publicity
	mic := c.Situations[slices.IndexFunc(c.Situations, func(s situation) bool { return s.ID == "microphone" })]
	g := rowTable(t, 2, "hinges", 0)
	p := g.state.Players[0]
	equal(t, "nobody is asked without a contract", p.fits(mic.Needs), false)
	sign(t, g, p)
	equal(t, "and with one they may be", p.fits(mic.Needs), true)
	g.handTurn(p)
	g.question(p, mic, mic.Versions[0], nil)
	raw, err := json.Marshal(g.state.Card)
	must(t, err)
	if strings.Contains(string(raw), "{here}") || strings.Contains(string(raw), "{things}") || !strings.Contains(string(raw), "gates") {
		t.Fatalf("not filled in: %s", raw)
	}
	crime := g.spotlight.crime - 1
	equal(t, "the clock", strings.Contains(g.state.Card.Publicity.Answers[crime], "clock"), true)
	for i := range g.spotlight.results {
		if i != crime && g.worthOf(p, i) <= g.worthOf(p, crime) {
			t.Error("a bribe is better than an honest answer")
		}
	}
	sent := func(style string) (n int) {
		p.Style = style
		for range 1_000 {
			if g.botAnswer(p).Option == crime {
				n++
			}
		}
		return n
	}
	equal(t, "most bots would not think of it", sent(styleBuilder), 0)
	if n := sent(styleProvocateur); n < 200 || n > 300 {
		t.Errorf("a provocateur sent it %d times in 1,000", n)
	}
	cash := p.Cash
	do(t, g, p, Action{Type: "answer", Option: crime})
	equal(t, "no money moves", p.Cash, cash)
}

// rowLines are its words, for the check on what does not belong in the game.
func rowLines() []string {
	c := content().rows
	lines := []string{c.Terms, c.Sign, c.Refuse, c.Signed, c.Refused, c.Wait, c.Lapsed, c.Lost, c.Unanswered, c.Untested, c.Undecided, c.Unsigned, c.Said.Nothing, c.Said.Away}
	for _, s := range c.Stories {
		lines = append(lines, s.Things, s.Pays, s.Row, s.Contract.Title, s.Contract.Body, s.Papers, s.Notice.Title, s.Notice.Body, s.Came, s.Passed, s.Lesson)
		lines = append(lines, slices.Concat(s.Strong, s.Weak, s.More)...)
		for _, a := range s.Answers {
			lines = append(lines, a.Label, a.Comes, a.Not)
		}
		lines = append(lines, s.Silent.Comes, s.Silent.Not)
	}
	return lines
}

// checkRows holds for every moment of every game.
func checkRows(t *testing.T, g *Game) {
	t.Helper()
	r := g.state.Row
	if r != nil && (r.Lines == nil || r.Left < 0 || r.Phase != rowPapers && r.Left > 0 || r.Phase != rowOver && (r.Came != nil || g.closing()) || g.rows.begun > mostRows[g.state.Race.Length]) {
		t.Fatalf("impossible row: %+v", r)
	}
	for _, p := range g.state.Players {
		if p.Contract != nil && (r == nil || r.Phase == rowOver || p.Contract.RowID != r.ID || p.Ring != ringOuter) {
			t.Fatalf("%s has a contract with nobody: %+v", p.ID, p.Contract)
		}
		if b := p.RowBill; b != nil && (p.Ring != ringOuter || len(b.Dues) == 0 || len(b.Dues) > rowDues || slices.Min(b.Dues) < 0) {
			t.Fatalf("%s has a bad bill: %+v", p.ID, b)
		}
	}
}

func TestAContractThatNobodyWants(t *testing.T) {
	g := rowTable(t, 2, "breakfast", 0)
	for _, p := range g.state.Players {
		g.rows.asked[p.ID] = true
	}
	for range rowIdle - 1 {
		g.turnRows()
	}
	equal(t, "still going", g.state.Row.Phase, rowOpen)
	here := g.state.Row.Here
	g.turnRows()
	equal(t, "over", g.state.Row.Phase, rowOver)
	equal(t, "and the table is told whose it was", strings.Contains(g.state.Row.Body, here) && !strings.Contains(g.state.Row.Body, "{"), true)
	equal(t, "it was never a row", g.rows.begun, 0)
	equal(t, "nothing came of it that could be told", g.state.Row.Came == nil, true)
}

// Neither card costs anybody a turn: what they landed on comes after it, and only then does the turn pass.
func TestTheLandingComesAfterwards(t *testing.T) {
	g := rowTable(t, 2, "breakfast", 0)
	p, other := g.state.Players[0], g.state.Players[1]
	land := func(kind string) {
		t.Helper()
		g.handTurn(p)
		p.Pos = (spaceOf(g.state.Outer, kind) + outerSize - 1) % outerSize
		g.moveOuter(p, 1)
		equal(t, "first the card", g.state.Card.Kind, kindRow)
	}
	finish := func() {
		t.Helper()
		do(t, g, p, Action{Type: "answer", Option: 0, Ref: g.state.Row.ID})
		do(t, g, p, Action{Type: "done"})
	}
	land(kindDeal)
	finish()
	equal(t, "then the landing", g.state.Card.Kind != kindRow && g.state.TurnID == p.ID, true)
	do(t, g, p, Action{Type: "done"})
	for g.state.TurnID == p.ID {
		do(t, g, p, Action{Type: "done"})
	}
	equal(t, "and then the next player", g.state.TurnID, other.ID)

	headline(g, true)
	land(kindVisit)
	finish()
	equal(t, "an outing too", g.state.Card.Kind, kindVisit)
	equal(t, "with the notice answered", len(g.rows.told), 1)
}

// What a contract is worth goes by when it is signed. The card has to say so, and a bot has only the card to go by.
func TestTheCardSaysWhetherToSign(t *testing.T) {
	for length := range mostRows {
		for _, s := range content().rows.Stories {
			for held := range rowHeldLong + 1 {
				g := rowTable(t, 3, s.ID, 0)
				g.state.Race.Length = length
				p, other := g.state.Players[0], g.state.Players[1]
				if held > 0 {
					sign(t, g, other)
					other.Contract.paydays = held
				}
				g.handTurn(p)
				g.showContract(p)
				card := g.state.Card
				paydays := max(rowHeld-held, 0) + rowAfter
				for _, figure := range []string{pounds(rowBest * rowSigning / 100), pounds(rowBest * rowEach / 100), fmt.Sprintf("about %d paydays", paydays), pounds(rowBest * s.trouble() / 100)} {
					if !strings.Contains(card.Body, figure) {
						t.Errorf("%s, held for %d: %q does not say %s", s.ID, held, card.Body, figure)
					}
				}
				if len(card.Body) > 330 {
					t.Errorf("%s: %d letters are too many", s.ID, len(card.Body))
				}
				signed := 0
				for range 200 {
					if a, _ := g.botRow(p, card); a.Option == rowSign {
						signed++
					}
				}
				worth := held == 0 || held == 1 && s.ID != "permits"
				if worth && (signed < 160 || signed == 200) || !worth && signed > 0 {
					t.Errorf("%s, held for %d: a bot signs %d times in 200", s.ID, held, signed)
				}
				do(t, g, p, Action{Type: "answer", Option: rowSign, Ref: g.state.Row.ID})
				equal(t, "what was offered is what comes", p.Cash, -card.Row.Answers[rowSign].Now)
			}
		}
	}
}

// Whoever held it longest may have left, and then there is more time again.
func TestTheCardForgetsWhoeverHasLeft(t *testing.T) {
	g := rowTable(t, 3, "breakfast", 0)
	p, other := g.state.Players[0], g.state.Players[1]
	sign(t, g, other)
	other.Contract.paydays = rowHeld
	g.RemovePlayer(other.ID)
	g.handTurn(p)
	g.showContract(p)
	equal(t, "paydays", g.state.Card.Row.paydays, rowHeld+rowAfter)
}

// The papers never speak so close to the flag, so a contract signed there would be money for nothing.
func TestNoContractsNearTheFlag(t *testing.T) {
	g := rowTable(t, 2, "breakfast", 0)
	p, leader := g.state.Players[0], g.standings()[0].Total
	g.state.Outer[p.Pos].Kind = kindDeal
	g.state.Race.Flag = leader + rowNearFlag
	g.handTurn(p)
	equal(t, "nobody is asked", g.rowTurn(p, 0) || g.rows.asked[p.ID], false)
	g.state.Race.Flag++
	equal(t, "until nobody is so close", g.rowTurn(p, 0), true)
}
