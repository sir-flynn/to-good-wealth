package game

import (
	"slices"
	"strings"
	"testing"
)

func vatLines() []string {
	c := content().vat
	lines := []string{c.InTime, c.Squeeze.Title}
	for _, m := range []moment{c.Zero, c.Collected, c.Found, c.Righted} {
		lines = append(lines, m.Title, m.Body)
	}
	for _, q := range c.Questions {
		lines = append(lines, slices.Concat([]string{q.Title, q.Body}, q.Answers, q.Notes, q.Results)...)
	}
	lines = append(lines, c.Hidden)
	for _, how := range c.Leaving {
		lines = append(lines, how)
	}
	lines = append(lines, c.Squeeze.Answers...)
	for _, v := range c.Squeeze.Versions {
		lines = append(append(lines, v.Body), v.Results...)
	}
	return lines
}

func checkVAT(t *testing.T, p *Player) {
	t.Helper()
	v, k := p.VAT, p.till
	if p.Ring == ringOuter {
		if v != nil || k.registered || k.late != nil || k.split {
			t.Fatalf("%s took their VAT to The Good Life: %+v", p.ID, k)
		}
		return
	}
	if k.registered && (k.late != nil || k.split || k.small > 0) || k.late != nil && (k.split || k.late.Left < 1 || k.late.Left > latePaydays || k.late.Owed < 0 || p.Ministry == nil) {
		t.Fatalf("%s has an impossible till: %+v", p.ID, k)
	}
	if k.small < 0 || k.small > smallPaydays || k.slow < 0 || k.foundIn < 0 || len(k.asked) > 3 {
		t.Fatalf("%s has an impossible till: %+v", p.ID, k)
	}
	total := 0
	for i := range p.Holdings {
		if h := &p.Holdings[i]; h.trades() {
			total += h.takings()
			if want := k.vatOn(customersOf(h.Class, h.Name)); k.registered && h.Cashflow > 0 && h.vat != want {
				t.Fatalf("%s pays %d%% VAT on %s, want %d%%", p.ID, h.vat, h.Name, want)
			}
		}
	}
	if total > 0 && (v == nil || v.Turnover != total) {
		t.Fatalf("%s takes in %d, and is told %+v", p.ID, total, v)
	}
}

// trading is a player on their own turn whose cafes pay this much a month each, and who has heard nothing from the Ministry lately.
func trading(t *testing.T, g *Game, cash int, cafes ...int) *Player {
	t.Helper()
	p := current(g)
	p.Profession, p.Cash, p.Loans, p.Holdings = "Postie", cash, []Loan{}, []Holding{}
	for i, pays := range cafes {
		p.Holdings = append(p.Holdings, Holding{ID: string(rune('a' + i)), Kind: kindBusiness, Class: "cafe", Name: "Cafe", Price: 60_000, Cashflow: pays, Qty: 1, Plot: p.freePlot()})
	}
	p.refresh()
	g.firstLetter(p)
	p.readPost()
	p.post.last = -100
	return p
}

func askedAboutVAT(t *testing.T, g *Game, p *Player, what string) *Card {
	t.Helper()
	if !g.askAboutVAT(p) {
		t.Fatal("nothing was asked")
	}
	equal(t, "asked about", g.state.Card.VAT, what)
	return g.state.Card
}

// aPaydayOfVAT is what a payday does about VAT, without anything else that comes with one.
func aPaydayOfVAT(g *Game, p *Player) {
	p.pay(p.vatInTill(), "VAT you have yet to pay")
	g.monthOfVAT(p)
}

func TestTurnoverCountsEverythingOneOwnerTradesIn(t *testing.T) {
	g := table(t, 2)
	p := trading(t, g, 5_000, 500, 400)
	equal(t, "together", p.VAT.Turnover, 54_000) // twelve months, of which a cafe keeps a fifth
	p.Holdings = append(p.Holdings, Holding{ID: "f", Kind: kindProperty, Class: "flat", Cashflow: 900, Qty: 1})
	p.refresh()
	equal(t, "with a flat", p.VAT.Turnover, 54_000)
	p.Holdings[1].Stage = stageListed
	p.refresh()
	equal(t, "with one on the stock market", p.VAT.Turnover, 30_000)
	p.Holdings[0].Cashflow = -200
	p.refresh()
	equal(t, "one that loses money still takes some in", p.VAT.Turnover, 18_000)
	p.Holdings = p.Holdings[2:]
	p.refresh()
	equal(t, "nothing to say without a business", p.VAT == nil, true)
}

func TestTheQuestionsComeInOrderAndLeaveRoom(t *testing.T) {
	g := table(t, 2)
	p := trading(t, g, 5_000, 900)
	equal(t, "too small", g.askAboutVAT(p), false)
	p.Holdings[0].Cashflow = 1_050
	p.refresh()
	p.post.last = g.state.TurnNo
	equal(t, "too soon after something else", g.askAboutVAT(p), false)
	p.post.last = -100
	p.Ministry.DueIn = 2
	equal(t, "too close to a return", g.askAboutVAT(p), false)
	p.Ministry.DueIn = returnEvery
	askedAboutVAT(t, g, p, askEarly)
	do(t, g, p, Action{Type: "answer", Option: vatLeave})
	p.post.last = -100
	equal(t, "asked once", g.askAboutVAT(p), false)
	p.Holdings[0].Cashflow = 1_400
	p.refresh()
	askedAboutVAT(t, g, p, askNear)
	do(t, g, p, Action{Type: "answer", Option: vatLeave})
	p.post.last = -100
	p.Holdings[0].Cashflow = 1_600
	p.refresh()
	askedAboutVAT(t, g, p, askDue)
}

func TestAQuestionAboutVATWaitsForTheCardOnTheTable(t *testing.T) {
	g := table(t, 2)
	p := trading(t, g, 5_000, 1_600)
	g.show(p, Card{Kind: kindPayday, Title: "Payday"})
	do(t, g, p, Action{Type: "done"})
	equal(t, "then asked", g.state.Card.VAT, askDue)
	equal(t, "still their turn", g.state.TurnID, p.ID)
	do(t, g, p, Action{Type: "answer", Option: vatRegister})
	do(t, g, p, Action{Type: "done"})
	equal(t, "and over", g.state.TurnID == p.ID, false)
}

func TestWhatEachWayOfPreparingIsWorth(t *testing.T) {
	for _, tc := range []struct {
		name             string
		pays             int
		ask              string
		option           int
		cost, then, with int // cash today, and what the cafe pays before and after registering
	}{
		{"nothing", 1_100, askEarly, vatLeave, 0, 1_100, 913},
		{"prices", 1_100, askEarly, 0, 0, 1_056, 972},
		{"business customers", 1_100, askEarly, 1, 550, 1_100, 1_045},
		{"staying small", 1_400, askNear, 1, 0, 1_400, 1_162},
	} {
		t.Run(tc.name, func(t *testing.T) {
			g := table(t, 2)
			p := trading(t, g, 5_000, tc.pays)
			askedAboutVAT(t, g, p, tc.ask)
			do(t, g, p, Action{Type: "answer", Option: tc.option})
			equal(t, "paid", 5_000-p.Cash, tc.cost)
			equal(t, "pays now", p.Holdings[0].Cashflow, tc.then)
			before := p.VAT.Turnover
			equal(t, "claimed back", g.registerVAT(p), 600)
			equal(t, "pays once registered", p.Holdings[0].Cashflow, tc.with)
			if off := p.VAT.Turnover - before; off < -600 || off > 0 {
				t.Errorf("VAT changed what customers pay by %d", off)
			}
			p.refresh()
			equal(t, "taken once", p.Holdings[0].Cashflow, tc.with)
		})
	}
}

func TestRegisteringEarly(t *testing.T) {
	g := table(t, 2)
	p := trading(t, g, 5_000, 1_400)
	card := askedAboutVAT(t, g, p, askNear)
	do(t, g, p, Action{Type: "answer", Option: 0})
	equal(t, "registered", p.VAT.Registered, true)
	equal(t, "pays", p.Holdings[0].Cashflow, 1_400-1_400*10/100)
	if !strings.Contains(card.Tax.Outcome.Text, "£600") || !strings.Contains(card.Tax.Notes[0], "£140") {
		t.Errorf("told %q, then %q", card.Tax.Notes[0], card.Tax.Outcome.Text)
	}
	g.show(p, Card{Kind: kindBusiness, Class: "cafe", Title: "Another cafe", Price: 60_000, Worth: 60_000, Cost: 1_000, Cashflow: 1_000})
	equal(t, "the next card says what VAT would take", g.state.Card.Trade.Takes, 100)
	do(t, g, p, Action{Type: "buy"})
	equal(t, "and it does", p.Holdings[1].Cashflow, 900)
	p.post.last = -100
	equal(t, "nothing more to ask", g.askAboutVAT(p), false)
}

func TestCustomersDecideWhatVATCosts(t *testing.T) {
	g := table(t, 2)
	p := trading(t, g, 5_000, 1_600)
	p.Holdings[0].Class, p.Holdings[0].Name = "self storage", "Container storage"
	p.Holdings[0].Cashflow = 4_000
	p.refresh()
	equal(t, "nobody to win over", g.askAboutVAT(p) && g.state.Card.VAT == askEarly, false)
	g.registerVAT(p)
	equal(t, "other businesses claim it back", p.Holdings[0].Cashflow, 3_920)

	g = table(t, 2)
	p = trading(t, g, 5_000, 1_600)
	p.Holdings[0].Class, p.Holdings[0].Name, p.Holdings[0].Cashflow = "online shop", "Small pyjamas", 4_000
	p.refresh()
	equal(t, "nothing to decide at a zero rate", g.askAboutVAT(p), false)
	equal(t, "registered all the same", p.VAT.Registered, true)
	equal(t, "for nothing", p.Holdings[0].Cashflow, 4_000)
	equal(t, "and told so", p.VAT.News.Title, content().vat.Zero.Title)
}

func TestStayingSmallTurnsGrowthAway(t *testing.T) {
	g := table(t, 2)
	p := trading(t, g, 5_000, 1_400)
	askedAboutVAT(t, g, p, askNear)
	do(t, g, p, Action{Type: "answer", Option: 1})
	for range 60 {
		p.Holdings = p.Holdings[:min(1, len(p.Holdings))]
		if len(p.Holdings) == 0 {
			p = trading(t, g, 5_000, 1_400)
			p.till.small = smallPaydays
		}
		p.Cash = 50_000
		g.landCompany(p)
		equal(t, "offered to grow", g.state.Card.Effect == effectGrow, false)
	}
	for range smallPaydays {
		g.monthOfVAT(p)
	}
	equal(t, "for so long", p.till.small, 0)
}

func TestTheDrawerIsAlwaysDearer(t *testing.T) {
	g := table(t, 2)
	p := trading(t, g, 20_000, 2_000)
	askedAboutVAT(t, g, p, askDue)
	do(t, g, p, Action{Type: "answer", Option: vatDrawer})
	equal(t, "nothing back, and nothing paid", p.Cash, 20_000)
	equal(t, "still pays in full", p.Holdings[0].Cashflow, 2_000)
	equal(t, "owed", p.VAT.Late.Owed, 340)
	equal(t, "penalty", p.VAT.Late.Penalty, 68)
	equal(t, "what counts towards leaving", p.Finances.Passive, 2_000-340)
	for range latePaydays - 1 {
		told := p.till.late.owed() + p.VAT.Late.Next
		aPaydayOfVAT(g, p)
		equal(t, "as they were told", p.till.late.owed(), told)
	}
	told, before := p.till.late.owed()+p.VAT.Late.Next, p.Cash+340
	equal(t, "the last warning", p.VAT.Late.Next, 1_088)
	aPaydayOfVAT(g, p)
	equal(t, "as they were told, at the last", before-p.Cash, told)
	equal(t, "registered for them", p.VAT.Registered, true)
	equal(t, "four months, and seven tenths more", 20_000-p.Cash, 1_360+952-3*340) // three of those months came in with the paydays
	equal(t, "and what counts is what is left", p.Finances.Passive, p.Holdings[0].Cashflow)
	if body := p.VAT.News.Body; !strings.Contains(body, "£1,360") || !strings.Contains(body, "£952") {
		t.Errorf("told %q", body)
	}
}

func TestRegisteringLate(t *testing.T) {
	g := table(t, 2)
	p := trading(t, g, 20_000, 2_000)
	refused(t, g.Apply(p.ID, Action{Type: "registerVat"}))
	askedAboutVAT(t, g, p, askDue)
	do(t, g, p, Action{Type: "answer", Option: vatDrawer})
	refused(t, g.Apply(p.ID, Action{Type: "registerVat"})) // with a card on the table
	g.state.Phase, g.state.Card, g.state.Waiting = phaseRoll, nil, []string{}
	for _, option := range []int{-1, returnTime, 2, 1<<63 - 1} {
		refused(t, g.Apply(p.ID, Action{Type: "registerVat", Option: option}))
	}
	do(t, g, p, Action{Type: "registerVat"})
	equal(t, "paid", 20_000-p.Cash, 408)
	equal(t, "registered", p.VAT.Registered, true)
	refused(t, g.Apply(p.ID, Action{Type: "registerVat"}))

	p = after(g, p)
	g.beginTurn(g.indexOf(p.ID))
	p = trading(t, g, 100, 2_000)
	p.till.late = &LateVAT{Left: 2}
	g.missVAT(p)
	do(t, g, p, Action{Type: "registerVat", Option: returnTime})
	equal(t, "over time", p.loan(taxLoanID).Balance, 408)
	equal(t, "cash", p.Cash, 100)
	if !strings.Contains(p.VAT.News.Body, pounds(p.loan(taxLoanID).Payment)+" a payday") {
		t.Errorf("told %q", p.VAT.News.Body)
	}
}

func splitUp(t *testing.T, foundIn int) (*Game, *Player) {
	t.Helper()
	g := table(t, 2)
	p := trading(t, g, 20_000, 2_000)
	askedAboutVAT(t, g, p, askDue)
	before := snapshot(t, g)
	do(t, g, p, Action{Type: "answer", Option: vatSplit})
	equal(t, "for a second sign", 20_000-p.Cash, splitCost)
	if strings.Contains(before+snapshot(t, g), "evasion") {
		t.Fatal("it says what it is before it is found")
	}
	p.till.foundIn = foundIn
	return g, p
}

func TestSplittingOnPaper(t *testing.T) {
	g, p := splitUp(t, 3)
	same := snapshot(t, g)
	p.till.foundIn = 0
	equal(t, "nothing says whether it will be found", snapshot(t, g), same)
	p.till.foundIn = 3
	for i := range 2 {
		aPaydayOfVAT(g, p)
		equal(t, "only the money so far", p.Cash, 19_600+340*(i+1))
		equal(t, "which gets them out no sooner", p.Finances.Passive, 1_660)
	}
	aPaydayOfVAT(g, p)
	equal(t, "three months, and as much again", 19_600-p.Cash, 3*340)
	equal(t, "registered", p.VAT.Registered && !p.VAT.Split, true)
	equal(t, "told", p.VAT.News.Title, content().vat.Found.Title)

	g, p = splitUp(t, 0)
	for range 30 {
		aPaydayOfVAT(g, p)
	}
	equal(t, "never found", p.Cash, 19_600+30*340)
	equal(t, "but it goes with them when they leave", p.till.owed, 30*340)
}

// What is in the till is real money, so it keeps somebody going who would sink without it. It is only not theirs.
func TestVATInTheTillCoversAShortMonth(t *testing.T) {
	for option, cash := range map[int]int{vatDrawer: 50, vatSplit: 50 + splitCost} {
		g := table(t, 2)
		p := trading(t, g, cash, 2_000)
		p.Living = 0
		p.refresh()
		p.Living = p.Finances.Cashflow - 200 // to spare, with the VAT still in it
		p.refresh()
		askedAboutVAT(t, g, p, askDue)
		do(t, g, p, Action{Type: "answer", Option: option})
		equal(t, "still in business", len(p.Holdings), 1)
		equal(t, "of their own", p.Finances.Cashflow, 200-340)
		equal(t, "in the till", p.VAT.InTill, 340)
		equal(t, "left", p.Cash, 50)
		p.till.foundIn = 0
		equal(t, "came in", g.innerPayday(p), 200)
		equal(t, "and no more", p.Cash, 250)
		equal(t, "nothing borrowed", p.loan(bankLoanID) == nil, true)
		equal(t, "income tax is on what is theirs", p.Ministry.Untaxed, 1_660)
	}
}

func TestACardSaysWhatWouldNotCount(t *testing.T) {
	for _, option := range []int{vatDrawer, vatSplit} {
		g := table(t, 2)
		p := trading(t, g, 20_000, 2_000)
		askedAboutVAT(t, g, p, askDue)
		do(t, g, p, Action{Type: "answer", Option: option})
		g.show(p, Card{Kind: kindBusiness, Class: "cafe", Title: "Another cafe", Price: 60_000, Worth: 60_000, Cost: 1_000, Cashflow: 550})
		takes, before := g.state.Card.Trade.Takes, p.Finances.Passive
		equal(t, "said", takes, 93)
		do(t, g, p, Action{Type: "buy"})
		equal(t, "and so it is", p.Finances.Passive-before, 550-takes)

		grown := p.tradeOn(&Card{Kind: kindCompany, Effect: effectGrow, HoldingID: p.Holdings[0].ID, Cashflow: 1_200})
		equal(t, "growing says so too", grown.Takes, 204)
	}
}

func TestSplittingIsUsuallyFound(t *testing.T) {
	found := 0
	for seed := range uint64(400) {
		g := table(t, 2)
		g.rng = freshDice(seed)
		p := trading(t, g, 20_000, 2_000)
		askedAboutVAT(t, g, p, askDue)
		do(t, g, p, Action{Type: "answer", Option: vatSplit})
		if p.till.foundIn > 0 {
			found++
		}
	}
	if found < 270 || found > 330 {
		t.Errorf("found %d times in 400, want about 300", found)
	}
}

func TestVATIsSettledAtTheCrossing(t *testing.T) {
	leave := func(p *Player, g *Game) (paid int) {
		p.Ministry.Pot = 0
		g.crossOver(p)
		checkVAT(t, p)
		equal(t, "registered on the way in", p.Holdings[0].Cashflow, 166_000)
		equal(t, "the first payday", p.Carried.Paid, 166_000)
		return p.Carried.Tax
	}
	var g *Game
	var p *Player
	for _, foundIn := range []int{4, 0} { // whether it would have been found makes no difference to what a player may see
		g, p = splitUp(t, foundIn)
		g.monthOfVAT(p)
		equal(t, "nothing is asked for at the gate", leave(p, g), 0)
		if told := g.Mine(p.ID).Arrival; !strings.Contains(told, "£34,000") || !strings.Contains(told, "evasion") {
			t.Errorf("told %q", told)
		}
		equal(t, "and nobody else is", strings.Contains(snapshot(t, g), "34,000") || p.Carried.VAT != "", false)
		h := g.hiddenOf(p)
		equal(t, "it is still hidden", h.Tax, 34_000)
		equal(t, "and covered up", h.Penalty, 34_000*content().taxFacts.ConcealedTold.Value/100)
		cash := p.Cash
		must(t, g.tellMinistry(p))
		equal(t, "owning up costs what it said", cash-p.Cash, h.Total)
		equal(t, "and ends it", p.hides(), false)
	}
	g, p = splitUp(t, 0)
	leave(p, g)
	equal(t, "leaving before a payday hides a month of it", g.hiddenOf(p).Tax, 34_000)

	g, p = splitUp(t, 0)
	p.Holdings = []Holding{}
	g.crossOver(p)
	equal(t, "with no business there is nothing to hide", p.hides() || p.mine.Arrival != "" || p.Carried.VAT != "", false)

	g = table(t, 2)
	p = trading(t, g, 20_000, 2_000)
	g.crossOver(p)
	equal(t, "nothing changes for anybody else", p.Holdings[0].Cashflow, 200_000)
	equal(t, "and nothing is said", p.Carried.VAT, "")
}

func TestSomebodyAwayIsRegisteredInTime(t *testing.T) {
	g := table(t, 2)
	p := trading(t, g, 5_000, 1_600)
	g.SetConnected(p.ID, false)
	askedAboutVAT(t, g, p, askDue)
	equal(t, "not an offer", g.offered(p), "")
	must(t, g.PlayFor(p.ID))
	equal(t, "registered", p.VAT.Registered, true)
	equal(t, "and told so", p.Missed.VAT, true)

	g = table(t, 2)
	p = trading(t, g, 5_000, 1_100)
	askedAboutVAT(t, g, p, askEarly)
	do(t, g, p, g.IdleAction(p.ID))
	equal(t, "nothing is spent by silence", p.Cash, 5_000)

	p.till.late = &LateVAT{Left: 2}
	g.missVAT(p)
	g.state.Phase, g.state.Card, g.state.Waiting = phaseRoll, nil, []string{}
	equal(t, "somebody slow decides for themselves", g.IdleAction(p.ID).Type, "roll")
	g.SetConnected(p.ID, false)
	p.Missed.Turns = 1
	must(t, g.PlayFor(p.ID))
	equal(t, "put right for them", p.VAT.Registered && p.Missed.VAT, true)
}

func TestAFreshStartWipesTheVAT(t *testing.T) {
	g := table(t, 2)
	p := trading(t, g, 100, 1_600)
	p.till.late = &LateVAT{Left: 2}
	g.missVAT(p)
	owed := p.till.late.owed()
	g.state.LastRoll = &Roll{PlayerID: p.ID}
	p.Living = 9_000
	g.charge(p, 90_000, "A very large bill")
	equal(t, "nothing left", p.VAT == nil && !p.till.registered && p.till.late == nil, true)
	equal(t, "written off", g.state.LastRoll.FreshStart.Tax, owed)
}

func TestTheTillIsSqueezedOnce(t *testing.T) {
	for option, want := range []string{mendingMended, mendingWorse, mendingWorse} {
		g, p := outThere(t, 2)
		p.Holdings = append(p.Holdings, Holding{ID: "biz", Kind: kindBusiness, Class: "cafe", Name: "Nine cafes", Price: 500_000, Worth: 500_000, Cashflow: 100_000, Qty: 1, Stage: stageGrowing, Plot: p.freePlot(), Quarter: 1})
		p.refresh()
		for p.till.squeezed = false; !g.squeezeTill(p) || !g.mending.deep; p.till.squeezed = false {
		}
		p.till.squeezed = true
		equal(t, "about VAT", g.state.Card.VAT, squeeze)
		do(t, g, p, Action{Type: "answer", Option: option})
		equal(t, "result", g.state.Card.Repair.Outcome.Result, want)
		checkInvariants(t, g)
		for range 100 {
			equal(t, "again", g.squeezeTill(p), false)
		}
	}
}

func TestTheWordsAboutVAT(t *testing.T) {
	words := func(s string) int { return len(strings.Fields(s)) }
	c := content().vat
	equal(t, "questions", len(c.Questions), 3)
	for ask, q := range c.Questions {
		if len(q.Answers) != 3 || len(q.Notes) != 3 || len(q.Results) != 3 {
			t.Errorf("%s does not have three of everything", ask)
		}
		if n := words(q.Body); n > 35 {
			t.Errorf("%s: %d words on the card", ask, n)
		}
		for _, line := range q.Results {
			if n := words(line); n > 32 {
				t.Errorf("%s: %d words in %q", ask, n, line)
			}
		}
	}
	for _, v := range c.Squeeze.Versions {
		if n := words(v.Body); n > 35 || len(v.Results) != len(c.Squeeze.Answers) {
			t.Errorf("%d words, and %d results", n, len(v.Results))
		}
	}
	names := map[string]bool{}
	for _, d := range slices.Concat(content().small, content().big) {
		for _, w := range d.ways() {
			names[w.Title] = true
		}
		if d.Kind == kindBusiness && c.Trades[d.Class].Keeps == 0 {
			t.Errorf("nobody knows what a %s keeps", d.Class)
		}
	}
	for name := range c.Named {
		if !names[name] {
			t.Errorf("there is no %s", name)
		}
	}
	g := table(t, 2)
	for ask, pays := range map[string]int{askEarly: 1_100, askNear: 1_400, askDue: 2_000} {
		p := trading(t, g, 5_000, pays)
		p.till = till{}
		if card := askedAboutVAT(t, g, p, ask); strings.Contains(card.Body+strings.Join(card.Tax.Notes, ""), "{") {
			t.Errorf("a gap is left in %+v", card)
		}
	}
}

// Whoever adds up what the others are sent must come to the same, whether or not there is money in the till that is not theirs.
func TestTheSumsSayNothingOfTheVAT(t *testing.T) {
	with := func(change func(*till)) func(*Player) {
		return func(p *Player) { change(&p.till); p.refresh() }
	}
	for what, does := range map[string]func(*Player){
		"nothing to hide": with(func(*till) {}),
		"registered":      with(func(k *till) { k.registered = true }),
		"in the drawer":   with(func(k *till) { k.late = &LateVAT{Left: latePaydays} }),
		"split on paper":  with(func(k *till) { k.split = true }),
	} {
		for _, living := range []int{500, 1_700, 9_000} { // 1,700 is covered only with the VAT
			g := table(t, 2)
			p := trading(t, g, 50_000, 2_000, -100)
			p.Holdings = append(p.Holdings, Holding{ID: "s", Kind: kindShares, Class: "tech", Cashflow: 30, Qty: 1})
			p.Living, p.Tax = living, 0
			does(p)
			own, others := p.Finances, g.Public().Players[slices.Index(g.state.Players, p)]
			pays := 30
			for _, h := range others.Holdings {
				pays += h.Cashflow
			}
			equal(t, what+": what everything pays", others.Finances.Passive, pays)
			if others.Finances.Passive*100 > others.Finances.Expenses*(coversAtMost+1) {
				t.Errorf("%s: they seem to cover %d of %d, and do not leave", what, others.Finances.Passive, others.Finances.Expenses)
			}
			if f := others.Finances; f.Passive*100 < own.Expenses*coversAtMost {
				equal(t, what+": what they spend", f.Expenses, own.Expenses)
			}
			flow := others.Finances.Cashflow
			equal(t, what+": what a payday brings", g.innerPayday(p), flow)
			equal(t, what+": as the log says", slices.ContainsFunc(g.Public().Log, func(e LogEntry) bool { return e.Text == "Payday for "+p.Name+": "+pounds(flow)+"." }), true)
			equal(t, what+": theirs", own.Passive, pays-map[bool]int{true: 340}[p.till.unpaid()])
		}
	}
}

func TestTheExtraPaydaySaysNothingOfTheVATEither(t *testing.T) {
	for what, k := range map[string]till{
		"nothing to hide": {}, "registered": {registered: true}, "in the drawer": {late: &LateVAT{Left: latePaydays}}, "split on paper": {split: true},
	} {
		for _, living := range []int{500, 2_000, 9_000} { // with 2,000 only the VAT leaves anything
			g := table(t, 2)
			p := trading(t, g, 50_000, 2_000, -100)
			p.Salary, p.Living, p.Tax, p.till = 0, living, 0, k
			p.refresh()
			g.startClosing(closingFlag, after(g, p).ID)
			sees, had, owed := g.Public().Players[slices.Index(g.state.Players, p)].Finances.Cashflow, p.Cash, p.till.late.owed()+p.till.owed
			till := p.vatInTill()
			g.closeRound()
			equal(t, what+": what the others could expect", p.Cash-had, max(0, sees))
			if sees <= 0 {
				till = 0
			}
			if now := p.till.late.owed() + p.till.owed; now < owed+till || (till == 0 && now != owed) {
				t.Errorf("%s: owed %d with %d of it in the payday, and then %d", what, owed, till, now)
			}
		}
	}
}
