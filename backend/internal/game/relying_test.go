package game

import (
	"slices"
	"testing"
)

func TestHowBigEachGroupIs(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	sendOut(p, 0)
	for _, tc := range []struct {
		group string
		do    func(n int)
		sizes []int // for none, one, two and so on
	}{
		{groupTenants, func(n int) { p.deeds.homes = n }, []int{0, 1, 1, 2, 2, 3, 3}},
		{groupStaff, func(n int) { p.deeds.firms, p.deeds.grown = n/2, n-n/2 }, []int{0, 1, 2, 2, 3, 3}},
		{groupSavers, func(n int) { p.deeds.bells = n }, []int{0, 2, 3, 3}},
		{groupMoney, func(n int) { p.deeds.trusted, p.deeds.backed = n/2, make([]string, n-n/2) }, []int{0, 1, 2, 2, 3, 3}},
		{groupGuests, func(n int) { ownHotels(p, n) }, []int{0, 1, 1, 2, 2, 3, 3}},
	} {
		for n, want := range tc.sizes {
			p.deeds = deeds{}
			tc.do(n)
			equal(t, tc.group, find(g.relying(p), tc.group).Size, want)
		}
	}
}

func TestWhatMakesEachGroupSmaller(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	for group, prepare := range map[string]func(*deeds){
		groupTenants: func(d *deeds) { d.insuredHome = true },
		groupStaff:   func(d *deeds) { d.insuredFirm = true },
		groupSavers:  func(d *deeds) { d.saved = savedPaydays },
		groupMoney:   func(d *deeds) { d.vetted = 1 },
		groupGuests:  func(d *deeds) { d.fixes = 1 },
		groupTown:    func(d *deeds) { d.gifts = 1 },
	} {
		p.deeds = deeds{}
		sendOut(p, 0)
		answerable(p)
		p.deeds.saved = savedPaydays - 1
		before := find(g.relying(p), group)
		equal(t, group, before.Size, 2)
		equal(t, group+", unprepared", before.Eased, "")
		equal(t, group+", told how to", before.Advice != "", true)
		prepare(&p.deeds)
		after := find(g.relying(p), group)
		equal(t, group+", prepared", after.Size, 1)
		equal(t, group+", told why", after.Eased != "" && after.Advice == "", true)
	}
	p.deeds = deeds{homes: 1, insuredHome: true}
	r := find(g.relying(p), groupTenants)
	equal(t, "small and prepared is still listed", r.Size, 0)
	equal(t, "with a reason", r.Why, "you let one home")
	_, brings := firstInLine(p, []Relying{r})
	equal(t, "but brings nothing", brings, false)
}

func TestAdviceFitsTheTimeLeft(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	p.deeds.homes = 1
	advice := func(group string) string { return find(g.relying(p), group).Advice }
	equal(t, "in The Grind", advice(groupTenants), "It is a size smaller once you insure your home. Insurers teach people to keep records.")
	sendOut(p, 0)
	equal(t, "too late", advice(groupTenants), "It would have been smaller if you had insured your home. Insurers teach people to keep records.")
	equal(t, "still time to give", advice(groupTown), "It is a size smaller once you give something away.")
	winDream(g, p)
	equal(t, "no more time", advice(groupTown), "It would have been smaller if you had given something away.")
	p.Children = 1
	equal(t, "nothing to be done about growing up", advice(groupFamily), "")
	p.letters[groupTenants] = letterSettled
	equal(t, "settled", advice(groupTenants), "")
}

func TestFamilyCounts(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	family := func() Relying { return find(g.relying(p), groupFamily) }
	p.Children = 2
	equal(t, "a child in The Grind is a child", family().Name, "")
	sendOut(p, 0)
	equal(t, "the eldest", family().Size, 1)
	equal(t, "why", family().Why, "your eldest is grown up and working")
	p.Partner = &Partner{Name: "Sam", Status: partnerSeeing}
	equal(t, "seeing somebody changes nothing", family().Size, 1)
	wed(p, true, false, true)
	equal(t, "a loose partner", family().Size, 3)
	equal(t, "why", family().Why, "you are married to Sam, who is not discreet, and your eldest is grown up and working")
	wed(p, true, true, true)
	equal(t, "a discreet one", family().Size, 1)
	equal(t, "because", family().Eased, "Sam is discreet")
	p.Children = 0
	equal(t, "and nobody else", family().Size, 0)
}

func TestTheTownWaitsForTheDream(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	equal(t, "nothing yet", len(g.relying(p)), 0)
	if g.next(p, g.relying(p)) != nil {
		t.Fatal("nobody is first in line")
	}
	p.deeds.homes = 1
	equal(t, "the town, in grey", find(g.relying(p), groupTown).Why, "once you have your dream")
	equal(t, "first in line", *g.next(p, g.relying(p)), Next{Group: groupTown, Name: "The town", Size: 2})
	p.deeds.homes = 0
	sendOut(p, 0)
	winDream(g, p)
	equal(t, "alone, with a dream", len(g.relying(p)), 1)
	equal(t, "three landings away", g.next(p, g.relying(p)).In, problemEvery)
}

func TestADeedIsNotedOnce(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	p.Cash = 1_000_000
	l := g.state.Companies[0]
	for range 2 {
		do(t, g, p, Action{Type: "invest", CompanyID: l.ID, Qty: 1})
	}
	do(t, g, p, Action{Type: "invest", CompanyID: g.state.Companies[1].ID, Qty: 1})
	equal(t, "different companies", len(p.deeds.backed), 2)
	equal(t, "on the wire at once", find(p.Relying, groupMoney).Why, "you backed 2 companies")

	for _, tc := range []struct {
		card Card
		got  func() int
	}{
		{Card{Kind: kindProperty, Class: "flat"}, func() int { return p.deeds.homes }},
		{Card{Kind: kindBusiness}, func() int { return p.deeds.firms }},
		{Card{Kind: kindApproach, Approach: &Approach{}}, func() int { return p.deeds.trusted }},
	} {
		p.saidYes(&tc.card)
		equal(t, tc.card.Kind, tc.got(), 1)
	}
	p.saidYes(&Card{Kind: kindApproach, Approach: &Approach{Check: &Finding{}}})
	equal(t, "a checked stranger is not trusted blindly", p.deeds.trusted, 1)
	equal(t, "both reasons", find(g.relying(p), groupMoney).Why, "you backed 2 companies and you said yes to one stranger without checking")
}

func TestPreparingIsNoted(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	p.Cash = 100_000
	p.Pension.Rate = 5
	p.refresh()
	for range savedPaydays {
		g.innerPayday(p)
	}
	equal(t, "paydays saved on", p.deeds.saved, savedPaydays)
	p.Pension.Rate = 0
	p.refresh()
	g.innerPayday(p)
	equal(t, "and none without", p.deeds.saved, savedPaydays)

	p.Insurance.Policies = []Policy{{ID: "a", Plan: "paws-for-thought", Months: coverMonths, Left: coverMonths}}
	equal(t, "not until it is live", p.deeds.insuredAny, false)
	g.innerPayday(p)
	equal(t, "any cover", p.deeds.insuredAny, true)
	equal(t, "but not the home", p.deeds.insuredHome || p.deeds.insuredFirm, false)
	p.Insurance.Policies = append(p.Insurance.Policies, Policy{ID: "b", Plan: "the-full-house", Months: coverMonths, Left: coverMonths})
	g.innerPayday(p)
	equal(t, "the home", p.deeds.insuredHome, true)

	g.offerGiving(p, "giving")
	do(t, g, p, Action{Type: "buy"})
	equal(t, "gifts", p.deeds.gifts, 1)
}

// The moves themselves have to be remembered, or the game would promise a smaller problem and then forget.
func TestEveryPreparationIsRemembered(t *testing.T) {
	smaller := func(t *testing.T, g *Game, p *Player, group string, prepare func()) {
		t.Helper()
		before := find(g.relying(p), group).Size
		prepare()
		equal(t, group, find(g.relying(p), group).Size, before-1)
	}
	t.Run("a stranger checked", func(t *testing.T) {
		g, p := offered(t, approachScam, 0)
		p.deeds.backed = []string{"a", "b"}
		smaller(t, g, p, groupMoney, func() { do(t, g, p, Action{Type: "check"}) })
	})
	t.Run("a rate fixed", func(t *testing.T) {
		g, p := borrower(t)
		ownHotels(p, 3)
		smaller(t, g, p, groupGuests, func() { do(t, g, p, Action{Type: "fix"}) })
	})
	t.Run("a business insured", func(t *testing.T) {
		g := table(t, 2)
		p := current(g)
		p.Holdings = []Holding{{ID: "h", Kind: kindBusiness, Class: "cafe", Name: "Station cafe", Price: 90_000, Qty: 1, Stage: stageStartUp}}
		p.deeds.firms = 2
		quoted(t, g, "open-all-hours", 100)
		do(t, g, p, Action{Type: "insure"})
		equal(t, "not until it is live", p.deeds.insuredFirm, false)
		smaller(t, g, p, groupStaff, func() { g.innerPayday(p) })
	})
	for _, tc := range []struct {
		name string
		owns []Holding
		cost int
	}{
		{"two kinds of thing", []Holding{{ID: "a", Kind: kindProperty, Qty: 1, Cashflow: 9_000}, {ID: "b", Kind: kindBusiness, Qty: 1}}, 5_000},
		{"one kind of thing", []Holding{{ID: "a", Kind: kindProperty, Qty: 1, Cashflow: 9_000}, {ID: "b", Kind: kindProperty, Qty: 1}}, 10_000},
	} {
		t.Run("leaving with "+tc.name, func(t *testing.T) {
			g, first := eventAt(t, 2, worldMachines, worldArrives)
			p := after(g, first)
			p.Holdings = tc.owns
			p.refresh()
			g.escapeIfFree(p)
			equal(t, "out", p.Ring, ringOuter)
			p.Holdings, p.Pension.Pot = []Holding{}, 100_000/pensionScale
			ownHotels(p, 2)
			equal(t, "what the event takes", g.worldCut(p), tc.cost)
		})
	}
}

func TestOnlyHomesHaveTenants(t *testing.T) {
	c, seen := content(), map[string]bool{}
	for _, d := range slices.Concat(c.small, c.big) {
		if d.Kind != kindProperty {
			continue
		}
		seen[d.Class] = true
		p := &Player{}
		p.saidYes(&Card{Kind: kindProperty, Class: d.Class})
		equal(t, d.Title, p.deeds.homes == 1, slices.Contains(livedIn, d.Class))
		equal(t, "built all the same", p.deeds.built, 1)
	}
	for _, class := range livedIn {
		equal(t, class, seen[class], true)
	}
	equal(t, "a garage", slices.Contains(livedIn, "garage") || slices.Contains(livedIn, "holiday let"), false)
}

func TestAFreshStartWipesNothing(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	p.deeds.homes, p.deeds.insuredHome = 3, true
	p.Holdings = []Holding{{ID: "pit", Kind: kindProperty, Name: "A money pit", Cashflow: -2_000, Qty: 1}}
	p.refresh()
	p.Cash = 0
	g.freshStartIfSunk(p)
	equal(t, "sold", len(p.Holdings), 0)
	equal(t, "remembered", find(g.relying(p), groupTenants).Size, 1)
}

func TestACardSaysWhomItWouldLift(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	home := Card{Kind: kindProperty, Class: "terrace"}
	equal(t, "the first home", *g.lifts(p, &home), Lift{Name: "Old tenants", Size: 1})
	p.deeds.homes = 1
	if g.lifts(p, &home) != nil {
		t.Fatal("the second changes nothing")
	}
	p.deeds.homes = 2
	equal(t, "the third", g.lifts(p, &home).Size, 2)
	if g.lifts(p, &Card{Kind: kindProperty, Class: "garage"}) != nil {
		t.Fatal("nobody lives in a garage")
	}
	equal(t, "only asked", p.deeds.homes, 2)
	equal(t, "a business", g.lifts(p, &Card{Kind: kindBusiness}).Name, "Staff")
	equal(t, "a stake", g.lifts(p, &Card{Kind: kindVenture}).Name, "Guests")
	if g.lifts(p, &Card{Kind: kindVenture, Taken: true}) != nil || g.lifts(p, &Card{Kind: kindShares}) != nil {
		t.Fatal("neither a stay nor a share is owed to anybody")
	}
	p.letters[groupTenants] = letterSettled
	if g.lifts(p, &home) != nil {
		t.Fatal("what is settled stays settled")
	}
	g.show(p, Card{Kind: kindBusiness, Title: "A kiosk", Price: 100, Worth: 100})
	equal(t, "on the card", g.state.Card.Lifts.Size, 1)
}

func TestReasonsReadWell(t *testing.T) {
	for want, r := range map[string]Relying{
		"This came to you because you let 3 homes.":                                                               {Why: "you let 3 homes"},
		"This came to you because you let 3 homes. It would have been smaller.":                                   {Why: "you let 3 homes", Advice: "It would have been smaller."},
		"This came to you because you let 3 homes. It was smaller because you once insured your home.":            {Why: "you let 3 homes", Eased: "you once insured your home"},
		"This came to you because you let 3 homes. It was bigger because you had a letter about it, and left it.": {Why: "you let 3 homes", Eased: "x", Left: true},
		"This came to you because you let 3 homes. It came first because you had a letter about it, and left it.": {Why: "you let 3 homes", Left: true, capped: true},
	} {
		equal(t, "reason", r.because(), want)
	}
	g := table(t, 2)
	p := current(g)
	sendOut(p, 0)
	answerable(p)
	for _, r := range g.relying(p) {
		if hit := banned.FindString(r.Name + r.Why + r.Advice); hit != "" || r.Advice == "" || slices.Contains([]string{r.Name, r.Why}, "") {
			t.Errorf("%+v", r)
		}
	}
}
