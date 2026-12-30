package game

import (
	"slices"
	"strings"
	"testing"
)

// known gives a player their dream and puts the turn in their hands.
func known(t *testing.T, g *Game, style string) *Player {
	t.Helper()
	p := current(g)
	sendOut(p, 0)
	winDream(g, p)
	p.Fame.Style = style
	return p
}

func wed(p *Player, careful, discreet, outgoing bool) {
	p.Partner = &Partner{Name: "Sam", Status: partnerMarried, Clues: []string{}, character: character{is: map[string]bool{
		traitMoney: careful, traitDiscretion: discreet, traitCompany: outgoing}}}
	p.refresh()
}

func TestSituationsMakeSense(t *testing.T) {
	c := content().publicity
	seen := map[string]bool{}
	for _, s := range c.Situations {
		if seen[s.ID] || s.Title == "" || s.Lesson == "" || len(s.Answers) != 3 || len(s.Versions) < 2 {
			t.Errorf("%s is incomplete or appears twice", s.ID)
		}
		seen[s.ID] = true
		best := map[int]bool{}
		for _, v := range s.Versions {
			if len(v.Results) != len(s.Answers) {
				t.Fatalf("%s has %d results for %d answers", s.ID, len(v.Results), len(s.Answers))
			}
			top := 0
			for i, r := range v.Results {
				if r.Points > v.Results[top].Points {
					top = i
				}
				if r.Later != nil && r.Later.Points+r.Points > -5 {
					t.Errorf("%s: getting away with a lie must cost more than it wins", s.ID)
				}
				if strings.Contains(v.Body+r.Text+s.Title, "{partner}") && s.Needs != needsPartner {
					t.Errorf("%s names a partner who may not exist", s.ID)
				}
			}
			best[top] = true
		}
		if s.Needs != needsYoung && len(best) < 2 {
			t.Errorf("%s has the same best answer whatever the card says", s.ID)
		}
		for _, a := range s.Answers {
			known := a.How == mannerDodge || slices.ContainsFunc(styles, func(style string) bool { _, ok := c.Manners[style][a.How]; return ok })
			if !known {
				t.Errorf("%s has an unknown manner, %q", s.ID, a.How)
			}
		}
	}
	for _, style := range styles {
		sum := 0
		for _, m := range c.Manners[style] {
			sum += m.Points
			if (m.Points > 1 || m.Points < -1) != (m.Text != "") {
				t.Errorf("%s: only what makes a real difference needs explaining", style)
			}
		}
		if c.Styles[style].Name == "" || c.Styles[style].About == "" || sum < 0 || sum > 2 {
			t.Errorf("%s is incomplete, or easier than the others (%d)", style, sum)
		}
	}
	for job, style := range styleOfJob {
		if content().profession(job).Name == "" || !slices.Contains(styles, style) {
			t.Errorf("%s leans to %s", job, style)
		}
	}
	for _, d := range content().dreams {
		if !slices.Contains(styles, styleOfDream[d.ID]) {
			t.Errorf("%s leans no way at all", d.ID)
		}
	}
}

func TestImageFollowsPlay(t *testing.T) {
	for style, d := range map[string]deeds{
		styleShowman: {outings: 12, bells: 1}, stylePerfectionist: {checks: 6, passes: 8}, styleRecluse: {nightsIn: 12},
		styleProvocateur: {risks: 14}, styleBuilder: {built: 9, grown: 3},
	} {
		p := freshPlayer(Player{Profession: "Barista", DreamID: "aqualot"})
		p.deeds = d
		got, why := p.image()
		equal(t, "image", got, style)
		if !strings.HasPrefix(why, "You ") {
			t.Errorf("%s is not told why: %q", style, why)
		}
	}
}

func TestAnswering(t *testing.T) {
	g := table(t, 2)
	p := known(t, g, styleBuilder)
	other := after(g, p)
	g.invite(p, &Space{Kind: kindVisit})
	raw := snapshot(t, g)
	for _, r := range g.spotlight.results {
		if strings.Contains(raw, r.Text) {
			t.Fatal("how an answer will go down is on the wire before it has been given")
		}
	}
	refused(t, g.Apply(other.ID, Action{Type: "answer"}))
	refused(t, g.Apply(p.ID, Action{Type: "answer", Option: 3}))
	refused(t, g.Apply(p.ID, Action{Type: "answer", Option: -1}))
	want, _, _ := p.weigh(g.spotlight.hows[1], g.spotlight.results[1].Points)
	do(t, g, p, Action{Type: "answer", Option: 1})
	out := g.state.Card.Publicity.Outcome
	equal(t, "change", out.Change, want)
	equal(t, "reputation", p.Fame.Reputation, startReputation+want)
	equal(t, "chosen", out.Chosen, 1)
	refused(t, g.Apply(p.ID, Action{Type: "answer", Option: 0}))
	do(t, g, p, Action{Type: "done"})
	equal(t, "turn passes", g.state.TurnID, other.ID)
}

func TestSilenceIsAnAnswer(t *testing.T) {
	g := table(t, 2)
	p := known(t, g, styleRecluse)
	g.invite(p, &Space{Kind: kindVisit})
	do(t, g, p, Action{Type: "done"})
	equal(t, "still their turn, to read what happened", g.state.TurnID, p.ID)
	equal(t, "change", g.state.Card.Publicity.Outcome.Change, silencePoints)
	do(t, g, p, Action{Type: "done"})
	if g.state.TurnID == p.ID {
		t.Fatal("the turn did not pass")
	}
}

func TestSameAnswerFromDifferentPeople(t *testing.T) {
	g := table(t, 2)
	p := known(t, g, styleShowman)
	worth := func(style, how string, points int) int {
		p.Fame.Style = style
		change, _, _ := p.weigh(how, points)
		return change
	}
	equal(t, "a showman's joke", worth(styleShowman, "joke", 3), 6)
	equal(t, "a perfectionist's joke", worth(stylePerfectionist, "joke", 3), 0)
	equal(t, "a recluse's statement", worth(styleRecluse, "written", 1), 4)
	equal(t, "a showman's statement", worth(styleShowman, "written", 1), -2)
	equal(t, "an apology is good from anybody", worth(stylePerfectionist, mannerSorry, 5), 5)
}

func TestWhatElseMovesReputation(t *testing.T) {
	g := table(t, 2)
	p := known(t, g, stylePerfectionist)
	worth := func(how string, points int) int {
		change, _, _ := p.weigh(how, points)
		return change
	}
	equal(t, "a plain loss", worth(mannerDodge, -8), -8)
	p.Fame.mistakes = 5
	equal(t, "a loss after others", worth(mannerDodge, -8), -8-mostGrudge)
	wed(p, true, true, true)
	equal(t, "softened by a steady partner", worth(mannerDodge, -8), -8-mostGrudge+calmedBy)
	p.Fame.mistakes = 0
	equal(t, "never below a point", worth(mannerDodge, -2), -1)
	equal(t, "a partner who suits you", worth(mannerSorry, 5), 5+suitedBy)
	p.Partner.is[traitCompany] = false
	equal(t, "one who does not costs nothing", worth(mannerSorry, 5), 5)
	p.Fame.manners = []string{"facts", "facts"}
	equal(t, "the third time running", worth("facts", 5), 5+1+sameAgain)
	p.Fame.manners = []string{mannerSorry, mannerSorry}
	equal(t, "apologies do not wear out", worth(mannerSorry, 5), 5)
	p.Fame.Reputation = 90
	equal(t, "harder near the top", worth(mannerSorry, 5), 3)
}

func TestGoodwillIsUsedUp(t *testing.T) {
	g := table(t, 2)
	p := known(t, g, stylePerfectionist)
	p.Goodwill = 1
	for _, tc := range []struct {
		what               string
		points, lost, left int
	}{
		{"a small loss does not use it", bigMistake + 1, bigMistake + 1, 1},
		{"a bad one is halved", -8, -4, 0},
		{"the next is not", -8, -9, 0},
	} {
		before := p.Fame.Reputation
		g.invite(p, &Space{Kind: kindVisit})
		g.respond(p, 0, mannerSorry, result{Points: tc.points}, "")
		equal(t, tc.what, p.Fame.Reputation-before, tc.lost)
		equal(t, tc.what+": gifts left", p.Goodwill, tc.left)
	}
}

func TestWhatIsHiddenComesOut(t *testing.T) {
	g := table(t, 2)
	p := known(t, g, styleBuilder)
	p.Fame.due = []owed{{-10, "The leak", "It came out."}}
	g.overnight(p)
	equal(t, "news", p.Fame.News.Text, "It came out.")
	equal(t, "where from", p.Fame.News.About, "The leak")
	equal(t, "reputation", p.Fame.Reputation, startReputation-10)
	p.Children = 0
	g.overnight(p)
	if p.Fame.News != nil {
		t.Fatal("yesterday's news is still news")
	}
}

func TestSituationsWaitForAFamily(t *testing.T) {
	g := table(t, 2)
	p := known(t, g, styleBuilder)
	for range 200 {
		g.invite(p, &Space{Kind: kindVisit})
		title := g.state.Card.Title
		for _, s := range content().publicity.Situations {
			if s.Needs != "" && s.Title == title {
				t.Fatalf("%q came to somebody single with no children", title)
			}
		}
		if strings.Contains(g.state.Card.Body+title, "{") {
			t.Fatalf("an empty place for a name in %q", g.state.Card.Body)
		}
	}
}

func TestMarriage(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	for !g.meet(p, 0) {
	}
	card := g.state.Card
	equal(t, "clues", len(card.Partner.Clues), len(traits))
	do(t, g, p, Action{Type: "buy"})
	refused(t, g.Apply(p.ID, Action{Type: "marry"})) // not with a card on the table
	do(t, g, p, Action{Type: "done"})
	x := p.Partner
	if x == nil || x.Truths != nil {
		t.Fatalf("unexpected partner: %+v", x)
	}
	for range 10 {
		g.monthTogether(p)
	}
	equal(t, "clues stop", len(x.Clues), mostClues)
	g.beginTurn(g.indexOf(p.ID))
	refused(t, g.Apply(after(g, p).ID, Action{Type: "marry"}))
	p.Cash = x.Wedding - 1
	refused(t, g.Apply(p.ID, Action{Type: "marry"}))
	p.Cash, x.is[traitMoney] = x.Wedding, true
	before := p.Finances.Expenses
	do(t, g, p, Action{Type: "marry"})
	equal(t, "paid for", p.Cash, 0)
	equal(t, "shared bills", p.Finances.Expenses, before-tens(p.Living*sharedBillsPercent/100))
	equal(t, "truths", len(x.Truths), len(traits))
	refused(t, g.Apply(p.ID, Action{Type: "marry"}))
	refused(t, g.Apply(p.ID, Action{Type: "part"}))
}

func TestMarriageCostsNothingAMonthInTheGoodLife(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	wed(p, false, true, true)
	p.Partner.Status = partnerSeeing
	sendOut(p, goodLifeWedding)
	do(t, g, p, Action{Type: "marry"})
	equal(t, "expenses", p.Finances.Expenses, 0)
	equal(t, "married out there", p.Partner.Monthly, 0)

	other := after(g, p)
	wed(other, false, true, true)
	equal(t, "married in The Grind", other.Partner.Monthly, 120)
	sendOut(other, 0)
	equal(t, "and then out of it", other.Partner.Monthly, 0)
}

func TestParting(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	for !g.meet(p, 0) {
	}
	do(t, g, p, Action{Type: "buy"})
	g.beginTurn(g.indexOf(p.ID))
	do(t, g, p, Action{Type: "part"})
	if p.Partner != nil {
		t.Fatal("still together")
	}
	refused(t, g.Apply(p.ID, Action{Type: "part"}))
}

func TestTheEnd(t *testing.T) {
	buyDream := func(t *testing.T, g *Game, p *Player) {
		t.Helper()
		d := g.dream(p.DreamID)
		sendOut(p, d.Price)
		fillPassport(p, d.Stamps)
		p.Pos = g.plotOf(p.DreamID) - 1
		g.moveOuter(p, 1)
		do(t, g, p, Action{Type: "buy"})
	}
	t.Run("somebody is still in The Grind", func(t *testing.T) {
		g := table(t, 2)
		p := current(g)
		buyDream(t, g, p)
		equal(t, "still playing", g.state.Phase, phaseCard)
		equal(t, "one dream each", p.Fame.Reputation, startReputation)
		equal(t, "what is left to earn", g.state.Closing.Worth, Worth{Freedom: 20, Walk: 10, Stamp: 3, Reputation: startReputation, KeptEach: 25_000, KeptMost: 30})
		equal(t, "what a dream brings", g.state.Scores[0].Dream, g.state.Scores[0].DreamWorth)
		equal(t, "and would bring the other", g.state.Scores[1].DreamWorth > 0 && g.state.Scores[1].Dream == 0, true)
		for range roundsForTwo {
			equal(t, "over early", g.closeRound(), false)
		}
		equal(t, "over at last", g.closeRound(), true)
		equal(t, "winner", g.state.WinnerID, p.ID)
	})
	t.Run("no sooner once everybody is out", func(t *testing.T) {
		g := table(t, 2)
		p := current(g)
		other := after(g, p)
		sendOut(other, 0)
		buyDream(t, g, p)
		for range roundsForTwo {
			equal(t, "over early", g.closeRound(), false)
		}
		equal(t, "over", g.closeRound(), true)
	})
	t.Run("the best score wins, whoever was first", func(t *testing.T) {
		g := table(t, 2)
		p := current(g)
		other := after(g, p)
		buyDream(t, g, p)
		do(t, g, p, Action{Type: "done"})
		buyDream(t, g, other)
		p.Fame.Reputation, other.Fame.Reputation = 5, 95
		g.finish()
		equal(t, "winner", g.state.WinnerID, other.ID)
		equal(t, "points", g.state.Winner.Points, g.state.Scores[0].Total)
		s := g.state.Scores[0]
		equal(t, "total", s.Total, s.Freedom+s.Dream+s.Stamps+s.Reputation)
	})
	t.Run("who was first outlives them leaving", func(t *testing.T) {
		for _, over := range []bool{false, true} {
			g := table(t, 3)
			p := current(g)
			other := after(g, p)
			buyDream(t, g, p)
			do(t, g, p, Action{Type: "done"})
			buyDream(t, g, other)
			if over {
				g.finish()
			}
			g.RemovePlayer(p.ID)
			equal(t, "first", g.state.Closing.FirstID, p.ID)
			for _, s := range g.state.Scores {
				if s.PlayerID == other.ID {
					equal(t, "their own dream", s.DreamTurn, other.DreamTurn)
				}
			}
			equal(t, "still scored", slices.ContainsFunc(g.state.Scores, func(s Score) bool { return s.PlayerID == p.ID && s.DreamTurn == p.DreamTurn }), over)
		}
	})
	t.Run("a dream is bought once", func(t *testing.T) { // and is a place like any other from then on
		g := table(t, 2)
		p := current(g)
		buyDream(t, g, p)
		do(t, g, p, Action{Type: "done"})
		p.Cash, p.Pos = 90_000_000, g.plotOf(p.DreamID)-1
		g.moveOuter(p, 1)
		equal(t, "nobody sells it again", g.state.Card.Kind != kindDream, true)
	})
}
