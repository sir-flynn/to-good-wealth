package game

import (
	"slices"
	"testing"
)

const thruppenny = "THRP"

// wellOff gives a player what the rules use as their example: a flat, a cafe, 100 shares and a pension.
func wellOff(p *Player) {
	p.Holdings = []Holding{
		{ID: "flat", Kind: kindProperty, Class: "flat", Name: "Flat above a chippy", Price: 82_000, Worth: 85_000, Mortgage: 74_000, Cashflow: 260, Qty: 1, Plot: at(0)},
		{ID: "cafe", Kind: kindBusiness, Class: "cafe", Name: "Garden centre cafe", Price: 90_000, Cashflow: 2_350, Qty: 1, Stage: stageGrowing, Plot: at(1)},
		{ID: "energy", Kind: kindShares, Class: thruppenny, Name: "Thruppenny Energy", Price: 20, Cashflow: 100, Qty: 100},
	}
	p.Pension.Pot = 12_000
	p.refresh()
}

func TestEverythingComesToTheGoodLife(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	g.quote(&Card{Kind: kindShares, Class: thruppenny, Title: "Thruppenny Energy", Price: 25})
	wellOff(p)
	cash, before := p.Cash, slices.Clone(p.Holdings)
	g.told.newMove()
	g.state.Happenings = []Happening{}
	g.escapeIfFree(p)

	equal(t, "ring", p.Ring, ringOuter)
	equal(t, "how many", len(p.Holdings), len(before))
	for i, want := range []struct{ pays, worth, qty, quick int }{
		{26_000, 130_000, 1, 91_000}, {235_000, 1_175_000, 1, 822_500}, {10_000, 25, 2_000, 50_000},
	} {
		h, was := p.Holdings[i], before[i]
		equal(t, "the same thing", h.ID+h.Name+h.Class, was.ID+was.Name+was.Class)
		equal(t, "where it stands", number(h.Plot), number(was.Plot))
		equal(t, "stage", h.Stage, was.Stage)
		equal(t, h.Name+" pays", h.Cashflow, want.pays)
		equal(t, "is worth", h.Worth, want.worth)
		equal(t, "counts any gain from today", h.Price, want.worth)
		equal(t, "how many", h.Qty, want.qty)
		equal(t, "what shares cost", h.Paid, map[string]int{kindShares: 2_000}[h.Kind])
		equal(t, "in a hurry", h.Quick, want.quick)
		equal(t, "its mortgage", h.Mortgage, 0)
	}
	equal(t, "the pension pays", p.Pension.Paid, 60_000)
	equal(t, "payday", p.OuterIncome, 331_000)
	equal(t, "scale", p.Scale, 331_000)
	equal(t, "one payday and nothing else", p.Cash, cash+331_000)
	equal(t, "arrival", p.Carried.Paid, 331_000)
	equal(t, "nothing owed", p.Carried.Cleared+len(p.Carried.Loans), 0)
	if list := g.state.Happenings; len(list) != 4 || list[0].Kind != saysArrived || list[3].Kind != saysCarried || list[3].HoldingID != "energy" {
		t.Fatalf("told %+v", list)
	}
	checkPlayer(t, p)

	p.Pos = 7
	g.moveOuter(p, 1)
	equal(t, "and the next is the same", p.Cash, cash+2*331_000)
	g.escapeIfFree(p)
	equal(t, "the summary has been read", p.Carried == nil, true)
}

func TestSomethingWorthMoreInTheGrindKeepsThat(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	p.Holdings = []Holding{
		{ID: "pit", Kind: kindProperty, Name: "A money pit", Price: 60_000, Worth: 50_000, Mortgage: 55_000, Cashflow: -90, Qty: 1},
		{ID: "mill", Kind: kindBusiness, Name: "A mill", Price: 400_000, Cashflow: 3_000, Qty: 1},
	}
	p.refresh()
	g.escapeIfFree(p)
	equal(t, "still loses money", p.Holdings[0].Cashflow, -9_000)
	equal(t, "worth what it was", p.Holdings[0].Worth, 50_000)
	equal(t, "five paydays would be more", p.Holdings[1].Worth, 1_500_000)
	equal(t, "payday", p.OuterIncome, 291_000)
}

func TestLoansComeOutOfTheFirstPayday(t *testing.T) {
	for _, job := range content().professions {
		g := table(t, 2)
		p := current(g)
		p.takeJob(job)
		p.addBankLoan(5_000)
		p.Credit.Score = maxScore // where the bank's loan costs the least for its size
		g.lendDear(p, p.dearLimit())
		p.refresh()
		p.Cash = 0
		p.Holdings = []Holding{{ID: "h", Kind: kindBusiness, Name: "A mill", Qty: 1, Cashflow: p.Finances.Expenses + 1, Plot: at(0)}}
		p.refresh()
		owed, others := 0, 0
		for _, l := range p.Loans {
			if l.ID != homeLoanID {
				owed, others = owed+l.Balance, others+1
			}
		}
		g.escapeIfFree(p)
		equal(t, job.Name+" owes", len(p.Loans), 0)
		equal(t, "cash", p.Cash, p.OuterIncome-owed)
		equal(t, "cleared", p.Carried.Cleared, owed)
		equal(t, "by name, without the home", len(p.Carried.Loans), others)
		equal(t, "One Question Loans", p.Dear.Past[0].Ended, dearLeft)
		checkPlayer(t, p)
	}
}

func TestLiveCoverIsPaidUp(t *testing.T) {
	for _, tc := range []struct {
		plan string
		live bool
		want bool
	}{{"open-all-hours", true, true}, {"open-all-hours", false, false}, {"payslip-protector", true, false}} {
		g := table(t, 2)
		p := current(g)
		p.Insurance.Policies = []Policy{{ID: "c", Plan: tc.plan, Live: tc.live, Months: 2}}
		wellOff(p)
		g.escapeIfFree(p)
		equal(t, tc.plan, p.Cover, tc.want)
		equal(t, "nothing more to pay", len(p.Insurance.Policies), 0)
	}
}

func TestScaleNeverComesDown(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	wellOff(p)
	equal(t, "in The Grind", p.Scale, 0)
	g.escapeIfFree(p)
	answerable(p)
	price := g.next(p, g.relying(p)).Cost
	cause, _ := giftOf(p)
	for len(p.Holdings) > 0 {
		h := p.Holdings[0]
		if h.Space != nil || h.Quick == 0 {
			p.Holdings = p.Holdings[1:] // given by a test, so it stands nowhere
			continue
		}
		do(t, g, p, Action{Type: "quickSale", HoldingID: h.ID, Qty: h.Qty})
	}
	ownHotels(p, 3)
	equal(t, "payday", p.OuterIncome, 60_000)
	equal(t, "scale", p.Scale, 331_000)
	equal(t, "a problem costs what it did", g.next(p, g.relying(p)).Cost, price)
	now, _ := giftOf(p)
	equal(t, "and so does a good cause", now, cause)

	poor := after(g, p)
	sendOut(poor, 0)
	poor.Pension, poor.Scale = Pension{}, 0
	poor.refresh()
	equal(t, "the least", poor.Scale, leastScale)
}

func TestABadPaydayNeverLeavesADebt(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	sendOut(p, 1_000)
	p.Pension.Pot = 0
	p.Holdings = []Holding{{ID: "pit", Kind: kindProperty, Name: "A money pit", Cashflow: -9_000, Qty: 1, Plot: at(0)}}
	p.Residency = &Residency{Cost: 40_000, Spent: 40_000, Months: []StayMonth{{}}}
	p.refresh()
	p.Pos = 7
	g.moveOuter(p, 1)
	equal(t, "cash", p.Cash, 0)
	equal(t, "they checked out first", p.PastStay.Ended, stayBroke)
	equal(t, "and paid for no more of it", p.PastStay.Spent, 40_000)
}

func TestSharesGoOnInTheGoodLife(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	l := story(g, 20, 1)
	do(t, g, p, g.trading(p, "invest", l.ID, 100))
	p.Holdings = append(p.Holdings, Holding{ID: "mine", Kind: kindBusiness, Qty: 1, Cashflow: 3_000})
	p.refresh()
	g.escapeIfFree(p)
	equal(t, "nothing is cashed in", p.Cash, 3_000+300_000)
	equal(t, "twenty for one", p.stakeIn(l.ID).Qty, 2_000)
	room := 300_000/20 - 2_000
	refused(t, g.Apply(p.ID, g.trading(p, "invest", l.ID, room+1)))
	do(t, g, p, g.trading(p, "invest", l.ID, room))
	refused(t, g.Apply(p.ID, g.trading(p, "invest", l.ID, 1)))
	do(t, g, p, g.trading(p, "divest", l.ID, 5_000))
	do(t, g, p, Action{Type: "quickSale", HoldingID: p.stakeIn(l.ID).ID, Qty: 5_000})
	equal(t, "in a hurry or not, the price is the price", p.Cash, 3_000+300_000-room*20+10_000*20)

	sendOut(after(g, p), 0)
	reports := len(g.state.Companies[0].Reports)
	g.publish()
	equal(t, "reports come with nobody in The Grind", len(g.state.Companies[0].Reports), reports+1)
	h := p.stakeIn(l.ID)
	equal(t, "and move what they are worth, before tax", h.Quick+h.QuickTax, g.state.Companies[0].Price*h.Qty)
	cash, held, name := p.Cash, h.Qty, h.Name
	was, seller, taxes := *h, *p, *p.Taxes
	for p.stakeIn(h.Class) != nil {
		was, seller, taxes = *p.stakeIn(h.Class), *p, *p.Taxes
		g.publish()
	}
	end := g.state.Endings[len(g.state.Endings)-1]
	equal(t, "the story ends", end.Name, name)
	seller.Taxes = &taxes
	paid := end.Price * held
	equal(t, "and pays, less the tax on what they gained", p.Cash, cash+paid-seller.saleTax(&was, paid, was.counted(), paid).Tax)
}

func TestSharesRememberWhatTheyReallyCost(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	l := story(g, 20, 0)
	id := l.ID
	do(t, g, p, g.trading(p, "invest", id, 100))
	do(t, g, p, g.trading(p, "divest", id, 50))
	p.Holdings = append(p.Holdings, Holding{ID: "mine", Kind: kindBusiness, Qty: 1, Cashflow: 3_000, Plot: at(0)})
	p.refresh()
	l.Price = 25
	g.escapeIfFree(p)
	equal(t, "gains out here count from today", p.stakeIn(id).Price, 25)
	equal(t, "but this is what they cost", p.stakeIn(id).Paid, 1_000)
	do(t, g, p, g.trading(p, "invest", id, 200))
	equal(t, "with more bought", p.stakeIn(id).Paid, 6_000)
	do(t, g, p, g.trading(p, "divest", id, 300))
	do(t, g, p, Action{Type: "quickSale", HoldingID: p.stakeIn(id).ID, Qty: 300})
	equal(t, "and half sold", p.stakeIn(id).Paid, 3_000)
	g.publish()
	equal(t, "what the ending says", g.state.Endings[0].Stakes[0],
		Stake{PlayerID: p.ID, Kept: 600, Paid: 3_000, Sold: 650, Takings: 1_000 + 600*25, Extra: 50 * 19})
}

func TestACardMovesThePriceOfSharesOutThere(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	other := after(g, p)
	wellOff(p)
	wellOff(other)
	g.crossOver(p)
	equal(t, "with no card yet, what they cost", p.holding("energy").Worth, 20)
	g.state.TurnID = other.ID
	g.show(other, Card{Kind: kindShares, Class: thruppenny, Title: "Thruppenny Energy", Price: 50, Cashflow: 1})
	equal(t, "today's price", g.state.Tickers[0], Ticker{Class: thruppenny, Name: "Thruppenny Energy", Price: 50})
	equal(t, "for them too, before tax", p.holding("energy").Quick+p.holding("energy").QuickTax, 100_000)
	equal(t, "but nobody waits for them", slices.Contains(g.state.Waiting, p.ID), false)
}

func TestTheGrindsBuyersNeverAskForGoodLifeThings(t *testing.T) {
	g := table(t, 3)
	p := current(g)
	in, out := after(g, p), after(g, after(g, p))
	wellOff(in)
	wellOff(out)
	g.crossOver(out)
	g.show(p, Card{Kind: kindMarket, Class: "flat", Mult: 120})
	equal(t, "waiting", slices.Equal(g.state.Waiting, []string{p.ID, in.ID}), true)
	refused(t, g.Apply(out.ID, Action{Type: "sell", HoldingID: "flat"}))
	do(t, g, in, Action{Type: "sell", HoldingID: "flat"})
}

func TestAPaydayIsAlwaysTheSumOfItsParts(t *testing.T) {
	for seed := range uint64(6) {
		arrived := 0
		playBotsWith(t, seed, 2+int(seed)%5, func(g *Game) {
			checkInvariants(t, g)
			for _, p := range g.state.Players {
				if p.Ring == ringOuter && len(p.Holdings) > 0 {
					arrived++
				}
			}
		})
		if arrived == 0 {
			t.Fatalf("seed %d: nobody took anything to The Good Life", seed)
		}
	}
}

// checkGoodLife is part of the invariants every random game is held to: a payday is the sum of its parts, and nothing else.
func checkGoodLife(t *testing.T, g *Game, p *Player) {
	t.Helper()
	hotels := 0
	for _, h := range p.Holdings {
		if h.Kind == kindHotel {
			hotels++
			if h.Space == nil || g.state.Outer[*h.Space].OwnerID != p.ID || g.state.Outer[*h.Space].Place.ID != h.PlaceID || h.ID != stakeID(*h.Space) {
				t.Fatalf("%s holds a hotel that is not theirs: %+v", p.ID, h)
			}
		}
	}
	for _, s := range g.state.Outer {
		if s.OwnerID == p.ID {
			hotels--
		}
	}
	equal(t, "hotels on the board and in hand", hotels, 0)
	if p.Ring == ringInner {
		if p.OuterIncome != 0 || p.Scale != 0 || p.Cover || p.Carried != nil || p.Fame != nil || p.Standing != nil || p.Reserved != 0 {
			t.Fatalf("%s is still in The Grind: %+v", p.ID, p)
		}
		return
	}
	if p.Fame == nil || p.Standing == nil || p.Standing.Name != nameFor(p.Fame.Reputation) || p.Reserved < 0 || p.Reserved > g.dream(p.DreamID).Price {
		t.Fatalf("%s has no name in The Good Life, or an impossible one: %+v", p.ID, p)
	}
	sum := p.Pension.Pot * 5
	for _, h := range p.Holdings {
		sum += h.Cashflow
		if h.Quick+h.QuickTax != h.quickSale(h.Qty) || h.Quick < 0 || h.QuickTax < 0 {
			t.Fatalf("%s has a stale price: %+v", p.ID, h)
		}
		if h.Kind == kindShares && h.Worth != g.priceToday(&h) {
			t.Fatalf("%s has shares at yesterday's price: %+v", p.ID, h)
		}
	}
	equal(t, "a payday", p.OuterIncome, sum)
	extra := p.Taxes.planned()
	if a := p.Taxes.Abroad; a != nil {
		extra += p.lighter() - a.Costs
		if a.Days > a.Limit || a.Days < 0 || a.Left < 0 || a.Due < 0 || a.Left == 0 && a.Due > 0 {
			t.Fatalf("%s lives abroad in an impossible way: %+v", p.ID, a)
		}
	}
	extra += checkDreamLife(t, g, p)
	equal(t, "less the hotel, and with what planning, living abroad and a dream bring", p.Finances.Cashflow, sum-p.hotelBill()+extra)
	if p.Scale < max(leastScale, sum) || len(p.Loans) > 0 || len(p.Insurance.Policies) > 0 {
		t.Fatalf("%s has something The Good Life does not: %+v", p.ID, p)
	}
}

// Every last pound put into shares on the way out must not come back twenty times over.
func TestSharesBoughtOnTheWayOutBringOnePaydayAtMost(t *testing.T) {
	for _, c := range []struct {
		name           string
		bought, become int
	}{
		{"a few", 100, 2_000},
		{"as many as make a payday", 750, 15_000},
		{"more than that", 1_500, 15_000},
		{"so many that they were worth more already", 20_000, 20_000},
	} {
		g := table(t, 2)
		p := current(g)
		l := story(g, 20, 1)
		p.Cash = c.bought * 20
		do(t, g, p, g.trading(p, "invest", l.ID, c.bought))
		p.Holdings = append(p.Holdings, Holding{ID: "mine", Kind: kindBusiness, Qty: 1, Cashflow: 3_000})
		p.refresh()
		g.escapeIfFree(p)
		equal(t, c.name, p.stakeIn(l.ID).Qty, c.become)
	}
}

// arriveWith takes a player to The Good Life with some shares and a payday of what else brings in, in pounds a month.
func arriveWith(g *Game, p *Player, monthly int, shares ...Holding) {
	p.Holdings = append(shares, Holding{ID: "mine", Kind: kindBusiness, Qty: 1, Cashflow: monthly})
	p.refresh()
	g.escapeIfFree(p)
}

func TestSharesThatPayComeInFullAndLeaveNothingBehind(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	arriveWith(g, p, 3_001, Holding{ID: "thrp", Kind: kindShares, Class: "THRP", Price: 25, Qty: 1_001, Cashflow: 1_001})
	equal(t, "twenty for each, whatever they are worth", p.holding("thrp").Qty, 20_020)
	do(t, g, p, Action{Type: "quickSale", HoldingID: "thrp", Qty: 20_019})
	equal(t, "one share keeps one share's dividend", p.holding("thrp").Cashflow, 1_001*100/20_020)
}

// Drizzle & Daughters goes from £5 to £40, so a player who brings it at £5 has only to wait.
func TestSharesFromCardsAreCountedAtTheirBest(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	arriveWith(g, p, 4_500, Holding{ID: "drzl", Kind: kindShares, Class: "DRZL", Price: 5, Qty: 4_500})
	h := p.holding("drzl")
	if best := h.Qty * 40; best > 450_000 || best < 449_000 {
		t.Errorf("%d shares could be worth %d, want one payday of 450000", h.Qty, best)
	}
}

func TestSharesSoldBeforeLeavingAreJudgedByTheSameLimit(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	l := story(g, 20, 1)
	p.Cash = 30_000
	do(t, g, p, g.trading(p, "invest", l.ID, 1_500))
	do(t, g, p, g.trading(p, "divest", l.ID, 1_500))
	arriveWith(g, p, 3_000)
	equal(t, "what they would have become, less what they were", g.outlooks[0].sales[p.ID].Extra, 15_000-1_500)
}
