package game

import (
	"slices"
	"strings"
	"testing"
)

func TestProblemsMakeSense(t *testing.T) {
	perGroup, seen := map[string]int{}, map[string]bool{}
	for _, p := range content().problems.Problems {
		if seen[p.ID] || p.Title == "" || p.Lesson == "" || len(p.Answers) != 3 || len(p.Versions) != 2 || (p.Group == "") == (p.World == "") {
			t.Errorf("%s is incomplete or appears twice", p.ID)
		}
		seen[p.ID] = true
		perGroup[p.Group+p.World]++
		if !slices.ContainsFunc(p.Answers, func(a troubleAnswer) bool { return a.Cost == "" }) {
			t.Errorf("%s has no free answer", p.ID)
		}
		helps := 0
		for _, a := range p.Answers {
			if a.Cost != "" && a.Cost != costFull && a.Cost != costHalf {
				t.Errorf("%s has a price of %q", p.ID, a.Cost)
			}
			if a.Helps {
				helps++
			}
		}
		if helps > 1 || (helps == 1) != (p.Note != "") {
			t.Errorf("%s should say that it pays the others, and only if it does", p.ID)
		}
		best := map[int]bool{}
		for _, v := range p.Versions {
			if len(v.Results) != len(p.Answers) {
				t.Fatalf("%s has %d results for %d answers", p.ID, len(v.Results), len(p.Answers))
			}
			var tops []int
			for i, r := range v.Results {
				if r.Later != nil && r.Later.Points+r.Points > -5 {
					t.Errorf("%s: hiding something must cost more than it wins", p.ID)
				}
				if r.Points >= 3 {
					tops = append(tops, i)
				}
				if strings.Contains(v.Body+r.Text+p.Title, "{partner}") && p.Needs != needsPartner {
					t.Errorf("%s names a partner who may not exist", p.ID)
				}
			}
			if len(tops) != 1 {
				t.Fatalf("%s has %d answers that do some good, and wants one", p.ID, len(tops))
			}
			best[tops[0]] = true
		}
		if len(best) != 2 {
			t.Errorf("%s has the same best answer whatever the card says", p.ID)
		}
	}
	for _, b := range groups {
		if perGroup[b.id] == 0 {
			t.Errorf("%s bring no problem", b.name)
		}
	}
	for _, e := range content().world {
		equal(t, e.ID, perGroup[e.ID], 1)
	}
}

func TestPricesAndLossesFollowTheSize(t *testing.T) {
	for _, tc := range []struct {
		cost               string
		size, payday, want int
	}{
		{costFull, 1, 400_000, 800_000}, {costHalf, 1, 400_000, 400_000}, {costFull, 2, 400_000, 1_400_000}, {costHalf, 3, 400_000, 1_000_000},
		{costFull, 1, 201_200, 400_000}, {costFull, 1, 201_250, 405_000}, {costHalf, 1, 211_000, 210_000}, {"", 3, 400_000, 0},
	} {
		equal(t, tc.cost, troubleAnswer{Cost: tc.cost}.price(tc.size, tc.payday), tc.want)
	}
	for _, tc := range [][3]int{{4, 1, 4}, {4, 3, 4}, {-9, 1, -4}, {-9, 2, -9}, {-9, 3, -13}, {-1, 1, 0}, {-1, 3, -1}, {-11, 3, -16}, {-12, 3, -16}} {
		equal(t, "points", scaled(tc[0], tc[1]), tc[2])
	}
	for _, p := range content().problems.Problems {
		for _, v := range p.Versions {
			for _, r := range v.Results {
				was := r.Later
				if r.atSize(3); r.Later != was {
					t.Fatal("the content has been changed")
				}
			}
		}
	}
}

// After the dream one landing in four is not like anybody else's: the press, and then a problem.
func TestOneLandingInEightIsAProblem(t *testing.T) {
	g := table(t, 2)
	p := known(t, g, styleBuilder)
	answerable(p)
	p.Children = 1
	want := []string{groupFamily, groupTenants, groupStaff, groupSavers, groupMoney, groupGuests, groupTown, groupFamily, groupTenants, groupStaff}
	equal(t, "the partner and the eldest", find(g.relying(p), groupFamily).Size, 3)
	var got []string
	for i := range problemEvery * len(want) {
		coming := g.next(p, g.relying(p))
		equal(t, "landings away", coming.In, problemEvery-i%problemEvery)
		g.landOuter(p, 0)
		card := g.state.Card
		equal(t, "the press", card.Kind == kindPublicity, i%problemEvery == publicEvery-1)
		equal(t, "a problem", card.Kind == kindProblem, i%problemEvery == problemEvery-1)
		if card.Kind == kindProblem {
			got = append(got, card.Publicity.Problem.Group)
			equal(t, "as foretold", coming.Group, card.Publicity.Problem.Group)
			equal(t, "and as big", coming.Size, card.Publicity.Problem.Size)
		}
	}
	if !slices.Equal(got, want) {
		t.Fatalf("got %v\nwant %v", got, want)
	}
	for range problemEvery * len(content().problems.Problems) {
		g.landOuter(p, 0)
	}
	for _, id := range p.faced {
		equal(t, id, len(slices.DeleteFunc(slices.Clone(p.faced), func(o string) bool { return o != id })), 1)
	}
	equal(t, "every card but those of the event", len(p.faced), len(content().problems.Problems)-len(content().world))
	if g.next(p, g.relying(p)) != nil {
		t.Fatal("there are none left to come")
	}
	for range problemEvery {
		g.landOuter(p, 0)
	}
	equal(t, "then only the press", g.state.Card.Kind, kindPublicity)
}

func TestALetterLeftComesFirst(t *testing.T) {
	g := table(t, 2)
	p := known(t, g, styleBuilder)
	answerable(p)
	p.deeds.homes, p.deeds.bells = 1, 2
	p.letters[groupTenants], p.letters[groupSavers] = letterLeft, letterSettled
	n := g.next(p, g.relying(p))
	equal(t, "first", n.Group, groupTenants)
	equal(t, "one size bigger", n.Size, 2)
	p.landings = problemEvery - 1
	g.landOuter(p, 0)
	from := g.state.Card.Publicity.Problem
	equal(t, "it came", from.Group, groupTenants)
	equal(t, "and the card says so before anybody answers", from.Why, "you let one home, and left the letter about it")
	p.landings, p.turnsHad, p.faced = 0, nil, nil
	p.deeds.homes, p.deeds.firms = 0, 0
	equal(t, "never the one put right", g.next(p, g.relying(p)).Group, groupMoney)
	p.deeds.homes = 5
	equal(t, "at most", g.next(p, g.relying(p)).Size, biggestSize)
}

func TestAFamilyProblemFitsTheFamily(t *testing.T) {
	g := table(t, 2)
	p := known(t, g, styleBuilder)
	p.Children = 1
	equal(t, "no husband or wife", len(p.troubles(groupFamily)), 1)
	wed(p, true, false, true)
	equal(t, "both", len(p.troubles(groupFamily)), 2)
	troubleCalled(t, g, p, "introductions", 0, 2)
	equal(t, "named", strings.HasPrefix(g.state.Card.Body, "Sam's brother"), true)
	p.Children, p.faced = 0, nil
	equal(t, "no children", p.troubles(groupFamily)[0].Needs, needsPartner)
}

func TestNothingGivesTheAnswerAway(t *testing.T) {
	g := table(t, 2)
	p := known(t, g, styleBuilder)
	p.Children = 1
	wed(p, true, false, true)
	for _, tr := range content().problems.Problems {
		for v := range tr.Versions {
			troubleCalled(t, g, p, tr.ID, v, 3)
			raw := snapshot(t, g)
			for _, hidden := range tr.Versions[v].Results {
				if strings.Contains(raw, p.named(hidden.Text)) || hidden.Later != nil && strings.Contains(raw, hidden.Later.Text) {
					t.Fatalf("%s: how it will go is on the wire", tr.ID)
				}
			}
			for _, word := range []string{`"` + tr.ID + `"`, tr.Lesson, `"points"`, `"percent"`, `"because"`} {
				if strings.Contains(raw, word) {
					t.Fatalf("%s: %q is on the wire", tr.ID, word)
				}
			}
		}
	}
}

func TestAnsweringAProblem(t *testing.T) {
	g := table(t, 2)
	p := known(t, g, styleShowman)
	other := after(g, p)
	at := troubleCalled(t, g, p, "damp", 0, 2)
	costs := g.state.Card.Publicity.Costs
	equal(t, "full", costs[at[0]], 350_000)
	equal(t, "half", costs[at[1]], 175_000)
	equal(t, "free", costs[at[2]], 0)
	p.Cash = 349_999
	refused(t, g.Apply(p.ID, Action{Type: "answer", Option: at[0]}))
	refused(t, g.Apply(other.ID, Action{Type: "answer", Option: at[2]}))
	refused(t, g.Apply(p.ID, Action{Type: "answer", Option: 3}))
	refused(t, g.Apply(p.ID, Action{Type: "buy"}))
	p.Cash = 350_000
	do(t, g, p, Action{Type: "answer", Option: at[0]})
	out := g.state.Card.Publicity.Outcome
	equal(t, "paid", out.Paid, 350_000)
	equal(t, "cash", p.Cash, 0)
	equal(t, "why", p.CashMoves[len(p.CashMoves)-1].Why, "The damp at number nine")
	equal(t, "the same from anybody", out.Change, 4)
	equal(t, "no style", out.Style, "")
	equal(t, "the reason", out.Because, "This came to you because of something.")
	equal(t, "no manner", len(p.Fame.manners), 0)
	equal(t, "log", g.state.Log[len(g.state.Log)-1].Text, p.Name+": The damp at number nine. Reputation +4, to 44.")
	p.Cash = 1_000_000
	refused(t, g.Apply(p.ID, Action{Type: "answer", Option: at[0]}))
	equal(t, "charged once", p.Cash, 1_000_000)
	do(t, g, p, Action{Type: "done"})
	equal(t, "turn passes", g.state.TurnID, other.ID)
}

func TestWhatElseCountsInAProblem(t *testing.T) {
	g := table(t, 2)
	p := known(t, g, styleBuilder)
	reaction := func(points int) int {
		change, _, _ := p.weigh(conduct, points)
		return change
	}
	p.Fame.manners = []string{"facts", "facts"}
	equal(t, "manner does not come into it", reaction(-4), -4)
	p.Fame.mistakes = 2
	equal(t, "past mistakes do", reaction(-4), -6)
	p.Fame.mistakes = 9
	equal(t, "but never past the most", reaction(-16), -mostLost)
	wed(p, true, true, true)
	equal(t, "a discreet partner", reaction(-9), -10)
	equal(t, "who balances you", reaction(4), 5)
	p.Fame.Reputation = 80
	equal(t, "near the top", reaction(4), 3)
}

func TestAGiftHalvesABadProblem(t *testing.T) {
	g := table(t, 2)
	p := known(t, g, styleBuilder)
	p.Goodwill = 1
	at := troubleCalled(t, g, p, "damp", 0, 2)
	do(t, g, p, Action{Type: "answer", Option: at[2]})
	equal(t, "halved", g.state.Card.Publicity.Outcome.Change, -4)
	equal(t, "used", p.Goodwill, 0)
}

func TestFreeStaysFreeInDebt(t *testing.T) {
	asked := &Publicity{Answers: []string{"Pay", "Wait"}, Costs: []int{100, 0}}
	equal(t, "paying in debt", asked.affordable(0, -10), false)
	equal(t, "a free answer in debt", asked.affordable(1, -10), true)
}

func TestSayingNothingToAProblem(t *testing.T) {
	for size, want := range map[int]int{1: -4, 2: -9, 3: -13} { // as if they had said that it is the council's job
		g := table(t, 2)
		p := known(t, g, styleRecluse)
		p.Cash = 5_000_000
		troubleCalled(t, g, p, "last-bus", 0, size)
		do(t, g, p, Action{Type: "done"})
		out := g.state.Card.Publicity.Outcome
		equal(t, "change", out.Change, want)
		equal(t, "chosen", out.Chosen, -1)
		equal(t, "words", out.Text, content().problems.Silence)
		equal(t, "lesson", out.Lesson, content().problems.SilenceLesson)
		equal(t, "nothing spent", p.Cash, 5_000_000)
		equal(t, "still theirs to read", g.state.TurnID, p.ID)
		do(t, g, p, Action{Type: "done"})
		equal(t, "turn passes", g.state.TurnID != p.ID, true)
	}
}

func TestSilenceIsNeverTheBestAnswer(t *testing.T) {
	g := table(t, 2)
	p := known(t, g, styleBuilder)
	p.Children = 1
	for _, discreet := range []bool{false, true} {
		wed(p, true, discreet, true)
		for _, tr := range content().problems.Problems {
			for v := range tr.Versions {
				for size := 1; size <= biggestSize; size++ {
					troubleCalled(t, g, p, tr.ID, v, size)
					silent := g.worthOf(p, g.worstFor(p))
					if silent > 0 {
						t.Errorf("%s, version %d at size %d: silence does some good", tr.ID, v, size)
					}
					for i, cost := range g.state.Card.Publicity.Costs {
						if cost == 0 && silent > g.worthOf(p, i) {
							t.Errorf("%s, version %d at size %d: silence is worth %d, and a free answer %d", tr.ID, v, size, silent, g.worthOf(p, i))
						}
					}
				}
			}
		}
	}
}

// Hiding something by saying nothing comes out as surely as hiding it in words.
func TestSilenceCanComeOutLater(t *testing.T) {
	g := table(t, 2)
	p := known(t, g, styleBuilder)
	for len(p.Fame.due) == 0 {
		troubleCalled(t, g, p, "check-in", 0, 2)
		do(t, g, p, Action{Type: "done"})
		equal(t, "nothing on the day", g.state.Card.Publicity.Outcome.Change, 0)
	}
	equal(t, "and the rest later", p.Fame.due[0].points, -11)
}

func TestPayingEverybodyPaysTheTable(t *testing.T) {
	g := table(t, 4)
	p := known(t, g, styleBuilder)
	p.Cash = 1_000_000
	out, grind := after(g, p), after(g, after(g, p))
	done := after(g, grind)
	sendOut(out, 0)
	sendOut(done, 0)
	winDream(g, done)
	grind.Cash = 0
	at := troubleCalled(t, g, p, "forty-firms", 0, 1)
	from := g.state.Card.Publicity.Problem
	equal(t, "said beforehand", *from.Helps, at[0])
	equal(t, "in words", from.Note != "", true)
	do(t, g, p, Action{Type: "answer", Option: at[0]})
	equal(t, "a quarter of a payday", out.Cash, 25_000)
	equal(t, "half a month", grind.Cash, 1_500)
	equal(t, "not somebody with a dream", done.Cash, 0)
	notes := g.state.Card.Publicity.Outcome.Notes
	equal(t, "named", notes[len(notes)-1], "Others at the table were paid too: "+strings.Join(names(g.stillSaving(p)), ", ")+".")

	at = troubleCalled(t, g, p, "forty-firms", 0, 1)
	do(t, g, p, Action{Type: "answer", Option: at[1]})
	equal(t, "half measures pay nobody else", out.Cash, 25_000)
	winDream(g, out)
	grind.DreamTurn, grind.Fame = out.DreamTurn, out.Fame
	troubleCalled(t, g, p, "forty-firms", 0, 1)
	if g.state.Card.Publicity.Problem.Helps != nil {
		t.Fatal("nobody is left to be paid")
	}
}

func names(players []*Player) []string {
	var out []string
	for _, p := range players {
		out = append(out, p.Name)
	}
	return out
}

func TestALieInTheLastRoundIsNotFree(t *testing.T) {
	g := table(t, 2)
	p := known(t, g, styleBuilder)
	g.state.Closing = &Closing{Left: 1}
	for len(p.Fame.due) == 0 {
		at := troubleCalled(t, g, p, "check-in", 0, 3)
		do(t, g, p, Action{Type: "answer", Option: at[2]})
	}
	equal(t, "at the size of the problem", p.Fame.due[0].points, -16)
	before := p.Fame.Reputation
	g.finish()
	equal(t, "it came out", p.Fame.Reputation, before-16)
	equal(t, "in the news", p.Fame.News.Text, "Somebody has found the slide.")
	if !slices.ContainsFunc(g.state.Log, func(e LogEntry) bool {
		return strings.Contains(e.Text, p.Name+" is in the news, and was told: “Somebody has found the slide.” Reputation -16")
	}) {
		t.Error("the others were not told what the news was")
	}
	equal(t, "and where from", p.Fame.News.About, "Nobody can check in")
	equal(t, "as the game ended", g.state.Result.Loose[0].About, p.Fame.News.About)
	i := slices.IndexFunc(g.state.Scores, func(s Score) bool { return s.PlayerID == p.ID })
	equal(t, "before the scores", g.state.Scores[i].Reputation, pointsForName(before-16))
}

func TestBotsAnswerWhatTheyCanPayFor(t *testing.T) {
	g := table(t, 2)
	p := known(t, g, styleBuilder)
	count := func(cash int) map[int]int {
		at, got := troubleCalled(t, g, p, "damp", 0, 1), map[int]int{}
		p.Cash = cash
		for range 300 {
			got[slices.Index(at, g.BotAction(p.ID).Option)]++
		}
		return got
	}
	rich := count(1_000_000)
	if rich[0] < 160 || rich[1]+rich[2] < 60 {
		t.Errorf("two in three should be the best: %v", rich)
	}
	if short := count(120_000); short[0] > 0 || short[1] == 0 || short[2] == 0 {
		t.Errorf("only what it can pay for: %v", short)
	}
	equal(t, "with one answer left it takes it", count(0)[2], 300)
}
