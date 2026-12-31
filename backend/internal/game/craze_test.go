package game

import (
	"encoding/json"
	"slices"
	"strings"
	"testing"
)

// famous makes the current player famous with a few turns already behind them, on a rung of the ladder, and deals their next card. For a
// card with versions, it is the one asked for.
func famous(t *testing.T, g *Game, step, rung, version int) *Player {
	t.Helper()
	p := current(g)
	if p.Craze == nil {
		g.becomeFamous(p)
	}
	p.Craze.Left = crazeTurns - step
	p.Craze.reach(rung)
	card := g.crazeCard(p)
	if step < crazeTurns {
		g.craze.version = p.Craze.story.Turns[step].Versions[version]
		card.Body = g.craze.version.Body
	}
	g.show(p, card)
	return p
}

func reply(t *testing.T, g *Game, option int) CrazeOutcome {
	t.Helper()
	do(t, g, current(g), Action{Type: "answer", Option: option})
	return *g.state.Card.Craze.Outcome
}

// comeRound brings a player round to their next roll.
func comeRound(t *testing.T, g *Game, p *Player) {
	t.Helper()
	do(t, g, current(g), Action{Type: "done"})
	for current(g) != p {
		must(t, g.PlayFor(current(g).ID))
	}
}

func withBusiness(p *Player) {
	p.Holdings = append(p.Holdings, Holding{ID: "cafe", Kind: kindBusiness, Class: "cafe", Name: "A cafe", Price: 1_000, Qty: 1})
	p.refresh()
}

// crazeLines is every line of the story that a player may read.
func crazeLines() []string {
	var lines []string
	last := func(endings ...crazeLast) {
		for _, e := range endings {
			lines = append(lines, e.Label, e.Detail, e.GoodLife, e.Text, e.Why)
		}
	}
	for _, r := range content().craze.Ladder {
		lines = append(lines, r.Name, r.Worth)
	}
	for _, s := range content().craze.Stories {
		lines = append(lines, s.Name, s.Line, s.FamousFor, s.Faded, s.Whose.Title, s.Quiet.Title, s.Stopped.Early, s.Stopped.Sold)
		lines = append(lines, slices.Concat(s.Captions, s.Whose.Bodies)...)
		last(s.Whose.Keep, s.Whose.Sell, s.Whose.Give, s.Quiet.Right, s.Quiet.Silent)
		for _, turn := range s.Turns {
			lines = append(lines, turn.Title, turn.How)
			for _, a := range turn.Answers {
				lines = append(lines, a.Label, a.Chose, a.Detail, a.Free, a.Why)
			}
			for _, v := range turn.Versions {
				lines = append(lines, v.Body, v.Quiet, v.Why)
				for _, r := range v.Results {
					lines = append(lines, r.Text, r.Why)
				}
			}
		}
	}
	return lines
}

// Three answers and the story have to fit on a phone together.
func TestCrazeCardsAreShortEnough(t *testing.T) {
	short := func(what, text string, most int) {
		if n := len([]rune(text)); n == 0 || n > most {
			t.Errorf("%s is %d characters, want 1 to %d: %s", what, n, most, text)
		}
	}
	for _, s := range content().craze.Stories {
		for _, turn := range s.Turns {
			for _, a := range turn.Answers {
				short("label", a.Label, 44)
			}
			for _, v := range turn.Versions {
				short("body", v.Body, 300)
				if v.Quiet != "" {
					short("body", v.Quiet, 300)
				}
			}
		}
		for _, body := range s.Whose.Bodies {
			short("body", body, 300)
		}
		for _, e := range []crazeLast{s.Whose.Keep, s.Whose.Sell, s.Whose.Give, s.Quiet.Right, s.Quiet.Silent} {
			short("label", e.Label, 44)
		}
	}
}

func TestCrazeContentIsComplete(t *testing.T) {
	c := content().craze
	equal(t, "rungs", len(c.Ladder), crazeTurns+1)
	for i, r := range c.Ladder {
		equal(t, "minutes", r.Minutes, 15<<i)
	}
	for _, s := range c.Stories {
		equal(t, "turns", len(s.Turns), crazeTurns)
		equal(t, "captions", len(s.Captions), len(c.Ladder))
		equal(t, "last cards", len(s.Whose.Bodies), len(c.Ladder)-1)
		for step, turn := range s.Turns {
			equal(t, "answers", len(turn.Answers), 3)
			free := slices.ContainsFunc(turn.Answers, func(a crazeReply) bool { return a.Cash >= 0 })
			if !free {
				t.Errorf("%s: somebody with no money has no answer to give", turn.Title)
			}
			for _, a := range turn.Answers {
				if a.Label == "" || a.Chose == "" || a.Detail == "" || (a.Cash != 0) != (a.Why != "") {
					t.Errorf("%s: %q is incomplete", turn.Title, a.Label)
				}
			}
			doubling := map[int]bool{}
			for _, v := range turn.Versions {
				doubling[v.Doubles] = true
				equal(t, "results", len(v.Results), len(turn.Answers))
				for _, r := range v.Results {
					if v.Body == "" || r.Text == "" || (r.Why == "") == (v.Why == "") {
						t.Errorf("%s: a version is incomplete: %.40s", turn.Title, v.Body)
					}
				}
				if v.Quiet != "" && v.Doubles == crazeSign {
					t.Errorf("%s: a bad offer cannot double the time", turn.Title)
				}
			}
			if step > 0 && len(doubling) != len(turn.Answers) {
				t.Errorf("%s: some answer is never right", turn.Title)
			}
		}
		if s.Quiet.Silent.Detail != "Free. In The Good Life, your reputation will start at 30 and not 40" || startReputation-silenceMark != 30 {
			t.Error("the button does not say what saying nothing costs")
		}
		if !strings.Contains(s.Whose.Give.Detail, "5 points") || landmarkPoints != 5 {
			t.Error("the button does not say what giving it away is worth")
		}
	}
}

func TestEveryVersionOfACardLooksTheSame(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	g.becomeFamous(p)
	for step, turn := range p.Craze.story.Turns {
		p.Craze.Left = crazeTurns - step
		seen, face := map[string]bool{}, ""
		for range 200 {
			card := g.crazeCard(p)
			seen[card.Body] = true
			card.Body = ""
			raw, err := json.Marshal(card)
			must(t, err)
			if face == "" {
				face = string(raw)
			}
			equal(t, turn.Title, string(raw), face)
		}
		equal(t, "versions of "+turn.Title, len(seen), len(turn.Versions))
	}
}

func TestNothingIsGivenAwayBeforeTheAnswer(t *testing.T) {
	for step := range crazeTurns {
		for version, v := range content().craze.Stories[0].Turns[step].Versions {
			g := table(t, 2)
			famous(t, g, step, 0, version)
			raw := snapshot(t, g)
			secrets := []string{v.Quiet, v.Why, "outcome", "doubled"}
			for _, r := range v.Results {
				secrets = append(secrets, r.Text, r.Why)
			}
			for _, secret := range secrets {
				told, err := json.Marshal(secret)
				must(t, err)
				if secret != "" && strings.Contains(raw, strings.Trim(string(told), `"`)) {
					t.Errorf("card %d: %q is on the wire before the answer", step+1, secret)
				}
			}
		}
	}
}

// Nobody can tell from the state that somebody is about to be famous, or who.
func TestBeingPickedIsSecret(t *testing.T) {
	g := table(t, 3)
	g.round = crazeFrom - 1
	before := snapshot(t, g)
	for range 10_000 {
		g.stirCraze()
	}
	if !g.craze.used || g.craze.struck == "" {
		t.Fatal("nobody was picked")
	}
	equal(t, "what everybody sees", snapshot(t, g), before)
	picked := g.craze.struck
	g.craze.struck = ""
	for range 10_000 {
		g.stirCraze()
	}
	equal(t, "picked again after "+picked, g.craze.struck, "")
}

func TestWhenFameMayCome(t *testing.T) {
	picked := func(round int, prepare func(*Game)) string {
		g := table(t, 2)
		g.round = round - 1
		g.player("p1").Bot = true
		prepare(g)
		for range 5_000 {
			g.stirCraze()
		}
		return g.craze.struck
	}
	host := func(change func(*Player)) func(*Game) { return func(g *Game) { change(g.player("p0")) } }
	both := func(change func(*Player)) func(*Game) {
		return func(g *Game) { change(g.player("p0")); change(g.player("p1")) }
	}
	poor := func(p *Player) { p.Cash = crazeCash - 1 }
	for _, c := range []struct {
		name    string
		round   int
		prepare func(*Game)
		want    string
	}{
		{"people come before bots", crazeFrom, func(*Game) {}, "p0"},
		{"the last round for it", crazeUntil, func(*Game) {}, "p0"},
		{"too early", crazeFrom - 1, func(*Game) {}, ""},
		{"too late", crazeUntil + 1, func(*Game) {}, ""},
		{"somebody has their dream", crazeFrom, func(g *Game) { g.dreamt = true }, ""},
		{"the last lap has been called", crazeFrom, func(g *Game) { g.state.Closing = &Closing{} }, ""},
		{"no money", crazeFrom, host(poor), "p1"},
		{"no money, but a business", crazeFrom, host(func(p *Player) { poor(p); withBusiness(p) }), "p0"},
		{"missing turns", crazeFrom, host(func(p *Player) { p.SkipTurns = 1 }), "p1"},
		{"in The Good Life", crazeFrom, host(func(p *Player) { sendOut(p, 10_000) }), "p1"},
		{"nearly out", crazeFrom, host(func(p *Player) { p.Finances.Passive = p.Finances.Expenses * crazeFreePercent / 100 }), "p1"},
		{"nobody is ready", crazeFrom, both(poor), ""},
	} {
		equal(t, c.name, picked(c.round, c.prepare), c.want)
	}
}

func TestTheFirstCardTakesThePlaceOfALanding(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	g.craze.struck = p.ID
	do(t, g, p, Action{Type: "roll", Dice: 1})
	card := g.state.Card
	if card == nil || card.Kind != kindCraze || card.Craze.Step != 1 || !p.hasStamp(stampFamous) || p.Cash != 5_000 {
		t.Fatalf("card %+v, cash %d", card, p.Cash)
	}
	equal(t, "turns", p.Craze.Left, crazeTurns)
	equal(t, "caption", p.Craze.Caption, "the one from the bus")
	equal(t, "waiting", len(g.state.Waiting), 1)
	refused(t, g.Apply(after(g, p).ID, Action{Type: "answer"}))
	refused(t, g.Apply(p.ID, Action{Type: "answer", Option: 3}))
	refused(t, g.Apply(p.ID, Action{Type: "answer", Option: -1}))
	refused(t, g.Apply(p.ID, Action{Type: "buy"}))
	reply(t, g, 0)
	refused(t, g.Apply(p.ID, Action{Type: "answer", Option: 0}))

	comeRound(t, g, p)
	do(t, g, p, Action{Type: "roll", Dice: 1})
	equal(t, "the next card", g.state.Card.Craze.Step, 2)
}

func TestFameLapsesOnceSomebodyHasTheirDream(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	g.craze.struck, g.dreamt = p.ID, true
	do(t, g, p, Action{Type: "roll", Dice: 1})
	if p.Craze != nil || g.craze.struck != "" {
		t.Fatal("famous after all")
	}
}

func TestTheFirstAnswer(t *testing.T) {
	for option, want := range []struct {
		cash, minutes, left int
		ended               string
		doubled             bool
	}{{3_500, 30, 2, "", true}, {5_500, 15, 2, "", false}, {5_000, 15, 0, crazeHome, false}} {
		g := table(t, 2)
		p := famous(t, g, 0, 0, 0)
		out := reply(t, g, option)
		equal(t, "cash", p.Cash, want.cash)
		equal(t, "minutes", p.Craze.Minutes, want.minutes)
		equal(t, "left", p.Craze.Left, want.left)
		equal(t, "ended", p.Craze.Ended, want.ended)
		equal(t, "outcome", out.Doubled, want.doubled)
		equal(t, "before", out.Before, 15)
		equal(t, "after", out.Minutes, want.minutes)
		equal(t, "past", len(p.Craze.Past), 1)
		if out.Text == "" || out.Why == "" {
			t.Fatalf("not told how it went: %+v", out)
		}
	}

	g := table(t, 2)
	p := current(g)
	withBusiness(p)
	p.Cash = 0
	famous(t, g, 0, 0, 0)
	if a := g.state.Card.Craze.Answers[0]; a.Cash != 0 || !strings.HasPrefix(a.Detail, "Free, because") {
		t.Fatalf("a business should make it free: %+v", a)
	}
	reply(t, g, 0)
	equal(t, "cash", p.Cash, 0)

	g = table(t, 2)
	p = famous(t, g, 0, 0, 0)
	p.Cash = 1_499
	refused(t, g.Apply(p.ID, Action{Type: "answer", Option: 0}))
	do(t, g, p, Action{Type: "borrow", Amount: loanStep})
	reply(t, g, 0)
	equal(t, "after borrowing for it", p.Cash, 999)
}

func TestEveryAnswerToEveryVersion(t *testing.T) {
	for step := 1; step < crazeTurns; step++ {
		turn := content().craze.Stories[0].Turns[step]
		for version, v := range turn.Versions {
			for option, a := range turn.Answers {
				g := table(t, 2)
				p := famous(t, g, step, 1, version)
				out := reply(t, g, option)
				bad := v.Quiet != "" && option == crazeSign
				minutes := 30
				if option == v.Doubles {
					minutes = 60
				}
				equal(t, "cash", p.Cash, 5_000+a.Cash)
				equal(t, "minutes", p.Craze.Minutes, minutes)
				equal(t, "doubled", out.Doubled, option == v.Doubles)
				equal(t, "spoiled", out.Spoiled, bad)
				equal(t, "spoiled, for good", p.Craze.Spoiled, bad)
				equal(t, "text", out.Text, v.Results[option].Text)
				equal(t, "why", out.Why, v.Why)
				equal(t, "ended", p.Craze.Ended, "")
			}
		}
	}
}
