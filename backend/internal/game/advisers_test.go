package game

import (
	"slices"
	"strings"
	"testing"
)

func adviceLines() []string {
	c := content().advice
	lines := []string{c.Failed.Title, c.Failed.Body, c.Stood.Title, c.Stood.Body, c.Open, c.Enquiry.Title, c.Enquiry.Good, c.Enquiry.Bad,
		c.Found.Title, c.Found.Body, c.Named, c.Told.Title, c.Told.Body, c.ToldLate, c.HiddenOpen}
	a := c.Abroad
	lines = append(lines, a.Place, a.PartnerStays, a.ChildStays, a.Counted.Title, a.Counted.Body, a.Home.Title, a.Home.Body, a.HomeDue, a.Press.Title, a.Press.Lesson)
	for _, x := range a.Press.Answers {
		lines = append(lines, x.Label)
	}
	for _, v := range a.Press.Versions {
		lines = append(lines, v.Body)
		for _, r := range v.Results {
			lines = append(lines, r.Text)
		}
	}
	for _, o := range append(slices.Concat(c.Plans, c.Schemes, c.Hides), a.offer) {
		lines = append(append(lines, o.Title, o.Body, o.Yes, o.No), o.Answers...)
	}
	return lines
}

// advised puts an offer of this kind in front of somebody in The Good Life whose best payday is 400,000.
func advised(t *testing.T, kind string, all []offer) (*Game, *Player) {
	t.Helper()
	g := table(t, 2)
	p := current(g)
	comfortable(p, 1_000_000)
	g.becomeKnown(p)
	g.advise(p, kind, all[0])
	return g, p
}

func TestAdviceIsComplete(t *testing.T) {
	seen := map[string]bool{}
	for _, o := range slices.Concat(content().advice.Plans, content().advice.Schemes, content().advice.Hides) {
		if seen[o.ID] || len(o.Answers) != 2 || !strings.Contains(o.Body, "{saves}") {
			t.Errorf("%q is not a whole offer", o.ID)
		}
		seen[o.ID] = true
	}
	for _, line := range adviceLines() {
		if line == "" {
			t.Error("there is an empty line")
		}
	}
}

func TestOrdinaryPlanningPays(t *testing.T) {
	g, p := advised(t, advicePlan, content().advice.Plans)
	equal(t, "nothing gives it away", strings.Contains(snapshot(t, g), `"`+advicePlan+`"`), false)
	do(t, g, p, Action{Type: "answer", Option: adviceYes})
	equal(t, "the fee", p.Cash, 960_000)
	equal(t, "the lower rate on a business", p.Taxes.Lower, 1_000_000)
	equal(t, "what things pay has not changed", p.OuterIncome, 400_000)
	equal(t, "nor what prices go by", p.Scale, 400_000)
	for range planPaydays {
		equal(t, "but a payday brings more", p.Finances.Cashflow, 520_000)
		g.outerPayday(p)
	}
	equal(t, "for four of them", p.Finances.Cashflow, 400_000)
	equal(t, "in all", p.Cash, 960_000+4*520_000)
}

func TestTwoLettersOnOneDayAreBothRead(t *testing.T) {
	x := &Taxes{}
	x.news(moment{Title: "One", Body: "First."})
	x.news(moment{Title: "Two", Body: "Second."})
	equal(t, "both", *x.News, TaxNews{Title: "One", Body: "First. Two. Second."})
}

func TestSayingNothingIsSayingNo(t *testing.T) {
	g, p := advised(t, adviceScheme, content().advice.Schemes)
	do(t, g, p, Action{Type: "done"})
	equal(t, "nothing spent", p.Cash, 1_000_000)
	equal(t, "told what they missed", g.state.Card.Tax.Outcome.Text != "", true)
	equal(t, "nothing joined", len(p.Taxes.schemes), 0)
}

func TestAnArtificialSchemeMayFail(t *testing.T) {
	failed := 0
	const tries = 400
	for try := range uint64(tries) {
		g, p := advised(t, adviceScheme, content().advice.Schemes)
		g.rng = freshDice(try)
		do(t, g, p, Action{Type: "answer", Option: adviceYes})
		equal(t, "at once", p.Cash, 1_000_000-40_000+200_000)
		x := p.Taxes.schemes[0]
		if strings.Contains(snapshot(t, g), "fails") {
			t.Fatal("the state says how it will end")
		}
		cash, name := p.Cash, p.Fame.Reputation
		for range x.left {
			equal(t, "nothing yet", p.Taxes.News == nil, true)
			g.yearOfTax(p)
		}
		equal(t, "a letter", p.Taxes.News != nil, true)
		if !x.fails {
			equal(t, "it stands", p.Cash, cash)
			continue
		}
		failed++
		equal(t, "the tax, the interest and three tenths more", p.Cash, cash-200_000-g.interestOn(200_000, x.left)-60_000)
		equal(t, "and their name", p.Fame.Reputation, name+schemePoints)
		equal(t, "which the letter mentions", strings.HasSuffix(p.Taxes.News.Body, "Your reputation goes down by 4."), true)
	}
	if percent := failed * 100 / tries; percent < schemeFails-7 || percent > schemeFails+7 {
		t.Errorf("%d%% failed, want about %d%%", percent, schemeFails)
	}
}

func TestASchemeThatWouldFailComesOutAtTheEnd(t *testing.T) {
	g, p := advised(t, adviceScheme, content().advice.Schemes)
	p.Taxes.schemes = []taxScheme{{title: "A thing", tax: 100_000, left: 2, fails: true}, {title: "Another", tax: 100_000, left: 2}}
	name, cash := p.Fame.Reputation, p.Cash
	loose := g.tellSecrets(g.standings())
	equal(t, "one of them", len(loose), 1)
	equal(t, "said which", loose[0].About, "A thing")
	equal(t, "their name", p.Fame.Reputation, name+schemePoints)
	equal(t, "paid", p.Cash, cash-130_000)
	equal(t, "and it is over", len(p.Taxes.schemes), 0)
}

func TestWhatCannotBePaidWaitsForAPayday(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	sendOut(p, 30_000)
	g.becomeKnown(p)
	g.payMinistry(p, 90_000)
	equal(t, "all they had", p.Cash, 0)
	equal(t, "and the rest", p.Owing, 60_000)
	g.outerPayday(p)
	equal(t, "comes out of the next payday", p.Cash, 40_000)
	equal(t, "said as it is", p.CashMoves[len(p.CashMoves)-1].Why, "Owed to the Ministry")
}

func TestAnEnquiryIsNothingToSomebodyWithRecords(t *testing.T) {
	for name, keep := range map[string]func(*Player){
		"a box of receipts": func(p *Player) { p.post.kept = true },
		"records":           func(p *Player) { p.deeds.saved = savedPaydays },
		"":                  func(*Player) {},
	} {
		g := table(t, 2)
		p := current(g)
		comfortable(p, 1_000_000)
		keep(p)
		g.advise(p, adviceEnquiry, offer{ID: adviceEnquiry})
		want := 0
		if name == "" {
			want = 32_000 + 4_800
		}
		equal(t, "paid with "+name, 1_000_000-p.Cash, want)
		equal(t, "the card says so", g.state.Card.Cost, want)
		do(t, g, p, Action{Type: "done"})
	}
}

func TestTaxIsAThreadAndNotTheGame(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	comfortable(p, 1_000_000)
	g.becomeKnown(p)
	seen, last := map[string]bool{}, -adviceEvery
	for turn := range 2_000 {
		p.taxWait = max(0, p.taxWait-1)
		if !g.taxAffair(p) {
			continue
		}
		if turn-last < adviceEvery {
			t.Fatalf("two within %d turns", turn-last)
		}
		last = turn
		if seen[g.state.Card.Title] {
			t.Fatalf("%q came twice", g.state.Card.Title)
		}
		seen[g.state.Card.Title] = true
		if g.state.Card.Tax != nil {
			g.settleAsked(p, adviceYes, adviceYes)
		}
	}
	equal(t, "three plans without a partner, two schemes, two things to hide and a question", len(seen), 8)
}
