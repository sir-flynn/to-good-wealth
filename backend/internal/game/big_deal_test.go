package game

import (
	"fmt"
	"slices"
	"strings"
	"testing"
	"unicode"
)

// dealt puts one big deal in front of the current player, sound or with its snag, in the first of its wordings.
func dealt(t *testing.T, title string, snag bool, cash int) (*Game, *Player) {
	t.Helper()
	g := table(t, 2)
	p := current(g)
	sendOut(p, cash)
	g.becomeKnown(p)
	all := content().goodDeals
	d := all[slices.IndexFunc(all, func(d bigDeal) bool { return d.Title == title })]
	want := d.Sound[0]
	if snag {
		want = d.Snag[0].Says
	}
	for range 1_000 {
		stack(t, g.decks.bigDeals, func(d bigDeal) bool { return d.Title == title })
		g.offerBigDeal(p)
		if g.state.Card.Body == want {
			equal(t, "a snag", g.dealt.snag != "", snag)
			g.takeStock(p.ID)
			return g, p
		}
	}
	t.Fatal("it never came that way")
	return nil, nil
}

const offices = "Offices over a bus station"

func TestASoundBigDeal(t *testing.T) {
	g, p := dealt(t, offices, false, 1_000_000)
	card := g.state.Card
	equal(t, "deposit", card.Cost, 360_000)
	equal(t, "mortgage", card.Mortgage, 1_240_000)
	equal(t, "a survey", card.Approach.Fee, 32_000)
	refused(t, g.Apply(p.ID, Action{Type: "bet", Amount: 1}))
	do(t, g, p, Action{Type: "buy"})
	equal(t, "cash", p.Cash, 640_000)
	equal(t, "payday", p.OuterIncome, 180_000)
	equal(t, "nothing wrong", card.Snag+p.Holdings[0].Snag, "")
	equal(t, "told", latest(t, g).Kind, saysDealBought)
	equal(t, "and then who runs where it stands", lastOf(t, g, saysQuarterTaken).PlayerID, p.ID)
	refused(t, g.Apply(p.ID, Action{Type: "check"}))
	refused(t, g.Apply(p.ID, Action{Type: "buy"}))
	do(t, g, p, Action{Type: "done"})
	equal(t, "next turn", g.state.TurnID != p.ID, true)
}

func TestASnagShowsOnceItIsBought(t *testing.T) {
	g, p := dealt(t, offices, true, 1_000_000)
	card := g.state.Card
	if strings.Contains(snapshot(t, g), "so has the rent") || card.Snag != "" {
		t.Fatal("the snag is in the state before it is bought")
	}
	equal(t, "what the seller says", card.Cashflow, 80_000)
	do(t, g, p, Action{Type: "buy"})
	h := p.Holdings[0]
	equal(t, "pays", h.Cashflow, 28_000)
	equal(t, "worth", h.Worth, 1_040_000)
	equal(t, "payday", p.OuterIncome, 128_000)
	equal(t, "what was wrong", card.Snag, "The brother has gone, and so has the rent.")
	equal(t, "on the thing itself", h.Snag, card.Snag)
	equal(t, "told", latest(t, g).Kind, saysDealSnag)
	checkInvariants(t, g)
	equal(t, "priced by what the seller said", h.fullPay(), 80_000)
	p.Holdings[0].putRight()
	p.refresh()
	equal(t, "pays once it is mended", p.OuterIncome, 180_000)
	equal(t, "worth once it is mended", p.Holdings[0].Worth, 1_600_000)
	equal(t, "nothing wrong any more", p.Holdings[0].Snag, "")
}

// Nine cafes on a railway line are nobody's start-up, and must not close like one.
func TestABigBusinessIsAlreadyGrown(t *testing.T) {
	for _, d := range content().goodDeals {
		for _, snag := range []bool{false, true} {
			g, p := dealt(t, d.Title, snag, 1_000_000)
			do(t, g, p, Action{Type: "buy"})
			want := stageGrowing
			if d.Kind == kindProperty {
				want = stageStartUp // which says nothing about a property
			}
			equal(t, "stage of "+d.Title, p.Holdings[0].Stage, want)
			if d.Kind != kindBusiness {
				continue
			}
			for range 2 * len(content().company) {
				g.landCompany(p)
				if card := g.state.Card; card.Effect == effectClose || card.Effect == effectGrow {
					t.Fatalf("%s was sent %q", d.Title, card.Title)
				}
			}
		}
	}
}

// Apart from the story, the two versions have to look the same, or there would be nothing to read.
func TestASnagIsOnlyInTheWords(t *testing.T) {
	var seen []Card
	for _, snag := range []bool{false, true} {
		g, _ := dealt(t, offices, snag, 1_000_000)
		card := *g.state.Card
		card.ID, card.Body, card.Seller, card.Approach = "", "", "", &Approach{Fee: card.Approach.Fee, Pays: card.Approach.Pays}
		seen = append(seen, card)
	}
	a, b := seen[0], seen[1]
	equal(t, "what its month is made of", fmt.Sprint(*a.Month), fmt.Sprint(*b.Month))
	if a.Price != b.Price || a.Worth != b.Worth || a.Cost != b.Cost || a.Cashflow != b.Cashflow || !slices.Equal(a.Offers, b.Offers) || *a.Lifts != *b.Lifts ||
		a.Approach.Fee != b.Approach.Fee || !a.Sayso || !b.Sayso {
		t.Fatalf("they differ: %+v and %+v", a, b)
	}
}

func TestOneInThreeHasASnag(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	sendOut(p, 0)
	snags := 0
	for range 3_000 {
		g.offerBigDeal(p)
		if g.dealt.snag != "" {
			snags++
		}
	}
	if snags < 900 || snags > 1_100 {
		t.Errorf("%d of 3,000 had a snag", snags)
	}
}

func TestASurvey(t *testing.T) {
	g, p := dealt(t, offices, true, 31_999)
	refused(t, g.Apply(p.ID, Action{Type: "check"}))
	refused(t, g.Apply(after(g, p).ID, Action{Type: "check"}))
	p.Cash = 50_000
	vetted := p.deeds.vetted
	do(t, g, p, Action{Type: "check"})
	equal(t, "cash", p.Cash, 18_000)
	equal(t, "found something out", g.state.Card.Approach.Check != nil, true)
	equal(t, "which is not having a stranger checked", p.deeds.vetted, vetted)
	refused(t, g.Apply(p.ID, Action{Type: "check"}))
	do(t, g, p, Action{Type: "done"})
	equal(t, "one press is enough to leave it", g.state.TurnID != p.ID, true)

	right := 0
	for i := range 2_000 {
		g.dealt.snag = []string{"", "The rent has gone."}[i%2]
		if g.survey().Clean == (g.dealt.snag == "") {
			right++
		}
	}
	if right < 1_700 || right > 1_820 {
		t.Errorf("right %d times in 2,000", right)
	}
}

func TestLeavingABigDealSaysWhatItWas(t *testing.T) {
	said := func(g *Game) string {
		i := slices.IndexFunc(g.state.Log, func(l LogEntry) bool { return strings.Contains(l.Text, offices) })
		if i < 0 {
			t.Fatal("nothing was said")
		}
		return g.state.Log[i].Text
	}
	g, p := dealt(t, offices, true, 1_000_000)
	do(t, g, p, Action{Type: "done"})
	equal(t, "a snag", said(g), p.Name+" left "+offices+". There was a snag. The brother has gone, and so has the rent.")

	g, p = dealt(t, offices, false, 0)
	must(t, g.PlayFor(p.ID))
	equal(t, "a good one", said(g), p.Name+" left "+offices+". It was as good as the seller said.")

	g, p = dealt(t, offices, false, 1_000_000)
	g.state.Card.Haggle, g.state.Card.Offers = &Haggle{Answer: answerGone}, nil
	refused(t, g.Apply(p.ID, Action{Type: "check"}))
	refused(t, g.Apply(p.ID, Action{Type: "buy"}))
	do(t, g, p, Action{Type: "done"})
	equal(t, "gone", said(g), p.Name+" missed "+offices+". It was as good as the seller said.")
}

// Everybody looks twice at a big deal. Counted, it made perfectionists of half the table.
func TestCareOverABigDealIsNotAStyle(t *testing.T) {
	g, p := dealt(t, offices, true, 1_000_000)
	before := p.deeds
	do(t, g, p, Action{Type: "check"})
	do(t, g, p, Action{Type: "haggle", Amount: g.state.Card.Offers[0]})
	do(t, g, p, Action{Type: "done"})
	equal(t, "looked twice", p.deeds.checks, before.checks)
	equal(t, "walked away", p.deeds.passes, before.passes)
}

func TestBotsReadABigDeal(t *testing.T) {
	for _, tc := range []struct {
		name           string
		snag, misread  bool
		cash, saving   int
		survey         *Finding
		surveys, takes bool
	}{
		{name: "sounds right", cash: 1_000_000, takes: true},
		{name: "sounds wrong", snag: true, cash: 1_000_000, surveys: true},
		{name: "a snag they missed", snag: true, misread: true, cash: 1_000_000, takes: true},
		{name: "sounds wrong, but passed", snag: true, cash: 1_000_000, survey: &Finding{Clean: true}, takes: true},
		{name: "found out", snag: true, cash: 1_000_000, survey: &Finding{}},
		{name: "cannot pay", cash: 100_000},
		{name: "nothing left for it to pay back", cash: 1_000_000, saving: 1},
	} {
		t.Run(tc.name, func(t *testing.T) {
			g, p := dealt(t, offices, tc.snag, tc.cash)
			g.dealt.misread = tc.misread
			g.state.Card.Offers, g.state.Card.Approach.Check = nil, tc.survey
			if tc.saving > 0 {
				p.Cash = g.dreamPrice(g.dream(p.DreamID))
				fillPassport(p, g.dream(p.DreamID).Stamps)
			}
			want := Action{Type: "done"}
			if tc.surveys {
				want.Type = "check"
			}
			if tc.takes {
				want.Type = "buy"
			}
			equal(t, "move", g.BotAction(p.ID), want)
			do(t, g, p, want)
		})
	}
}

func TestBotsHaggleOverABigDeal(t *testing.T) {
	g, p := dealt(t, offices, false, 1_000_000)
	g.dealt.misread, g.seller.clue = false, moodEager
	equal(t, "move", g.BotAction(p.ID), Action{Type: "haggle", Amount: g.state.Card.Offers[1]})
}

// What the words mean gives a snag away. No one word may, or it could be looked for without reading the rest.
func TestNoSingleWordGivesASnagAway(t *testing.T) {
	const most = 9 // of the 48 ways of each kind, which is no more than "is" and "and" come to by chance
	extra := map[string]int{}
	count := func(text string, by int) {
		words := strings.FieldsFunc(strings.ToLower(text), func(r rune) bool { return !unicode.IsLetter(r) && r != '\'' && r != '-' })
		slices.Sort(words)
		for _, w := range slices.Compact(words) {
			extra[w] += by
		}
	}
	for _, d := range content().goodDeals {
		for _, s := range d.Snag {
			count(s.Says, 1)
		}
		for _, s := range d.Sound {
			count(s, -1)
		}
	}
	for word, n := range extra {
		if max(n, -n) > most {
			t.Errorf("%q is in %d more snags than sound versions", word, n)
		}
	}
	for _, word := range []string{"seller", "says"} {
		if n := extra[word]; max(n, -n) > 2 {
			t.Errorf("%q is in %d more snags than sound versions", word, n)
		}
	}
}

func TestBigDealsAreWorthReading(t *testing.T) {
	kinds, titles := map[string]int{}, map[string]bool{}
	for _, d := range content().goodDeals {
		kinds[d.Kind]++
		if titles[d.Title] {
			t.Errorf("%s comes twice", d.Title)
		}
		titles[d.Title] = true
		if d.Price < 900_000 || d.Price > 4_000_000 || d.Down*100 < d.Price*20 || d.Down*100 > d.Price*25 {
			t.Errorf("%s: a deposit of %d on %d", d.Title, d.Down, d.Price)
		}
		if d.Cashflow*100 < d.Down*20 || d.Cashflow*100 > d.Down*25 {
			t.Errorf("%s pays %d on a deposit of %d", d.Title, d.Cashflow, d.Down)
		}
		if len(d.Sound) < 2 || len(d.Snag) != len(d.Sound) {
			t.Errorf("%s needs as many ways to have a snag as to be sound, and more than one of each", d.Title)
		}
		lengths := map[string]int{}
		for _, s := range d.Sound {
			lengths[s] = 35
		}
		for _, s := range d.Snag {
			lengths[s.Says], lengths[s.Wrong] = 35, 20
		}
		equal(t, "different things said of "+d.Title, len(lengths), 3*len(d.Sound))
		for text, most := range lengths {
			if n := len(strings.Fields(text)); n > most {
				t.Errorf("%d words is too long: %s", n, text)
			}
		}
	}
	equal(t, "properties", kinds[kindProperty], 14)
	equal(t, "businesses", kinds[kindBusiness], 10)
	for _, clean := range []bool{true, false} {
		if !slices.ContainsFunc(content().approach.Surveys, func(c checkContent) bool { return c.Clean == clean && c.Title != "" && c.Body != "" }) {
			t.Errorf("a survey has nothing to say when clean is %t", clean)
		}
	}
}
