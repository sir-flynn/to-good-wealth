package game

import (
	"slices"
	"testing"
)

// checkGifts is part of the invariants every random game is held to.
func checkGifts(t *testing.T, g *Game, p *Player) {
	t.Helper()
	if p.ornaments() > mostOrnaments || p.kindness.weekends > mostWeekends {
		t.Fatalf("%s has been given too much: %d in the garden and %d weekends", p.ID, p.ornaments(), p.kindness.weekends)
	}
	for _, gift := range p.Gifts {
		if g.player(gift.FromID) == nil || gift.FromID == p.ID || gift.Note == "" || (gift.Kind == giftWeekend) != (gift.Place != nil) || (gift.Kind == giftGarden) != (gift.Ornament != "") {
			t.Fatalf("%s has an impossible gift: %+v", p.ID, gift)
		}
	}
	if len(p.Giving) > 0 && (p.Ring != ringOuter || g.state.Phase != phaseRoll || g.state.TurnID != p.ID) {
		t.Fatalf("%s may give at the wrong moment: %+v", p.ID, p.Giving)
	}
}

func beenTo(p *Player, places ...Place) {
	for _, place := range places {
		p.stamp(placeStamp(&place))
	}
}

func offers(p *Player, to *Player, kind string) bool {
	return slices.ContainsFunc(p.Giving, func(o GiftOffer) bool { return o.ToID == to.ID && o.Kind == kind })
}

func TestAWeekendAway(t *testing.T) {
	g, p := outThere(t, 2)
	to := after(g, p)
	places := content().places
	beenTo(p, places[0], places[1])
	beenTo(to, places[1])
	ready(g, p)
	equal(t, "a quarter of their best payday", p.Giving[0], GiftOffer{ToID: to.ID, Kind: giftWeekend, Cost: 83_000})
	for _, ref := range []string{"", "nowhere", places[1].ID, places[2].ID} {
		refused(t, g.Apply(p.ID, Action{Type: "gift", ToID: to.ID, Ref: ref}))
	}
	do(t, g, p, Action{Type: "gift", ToID: to.ID, Ref: places[0].ID})
	equal(t, "paid", p.Cash, 1_000_000-83_000)
	gift := to.Gifts[0]
	told(t, g, Happening{Kind: saysGiftSent, PlayerID: p.ID, OtherID: to.ID, Ref: gift.ID, Result: giftWeekend, Shot: shotFree})
	equal(t, "nothing else for now", len(p.Giving), 0)
	refused(t, g.Apply(p.ID, Action{Type: "gift", ToID: to.ID, Option: 2, Ref: "swan"}))
	refused(t, g.Apply(to.ID, Action{Type: "receive", Ref: gift.ID}))

	ready(g, to)
	stamps := len(to.Stamps)
	refused(t, g.Apply(to.ID, Action{Type: "receive", Ref: "gift-9"}))
	refused(t, g.Apply(to.ID, Action{Type: "receive", Ref: gift.ID, Option: 2}))
	do(t, g, to, Action{Type: "receive", Ref: gift.ID})
	equal(t, "a stamp", len(to.Stamps), stamps+1)
	equal(t, "from there", to.hasStamp(places[0].Name), true)
	equal(t, "kept", to.Gifts[0].Answered, giftKept)
	equal(t, "thought of", g.court.unknown[p.ID], 1)
	refused(t, g.Apply(to.ID, Action{Type: "receive", Ref: gift.ID}))
}

func TestNobodyKeepsMoreThanTwoWeekends(t *testing.T) {
	g, p := outThere(t, 4)
	to := after(g, p)
	beenTo(p, content().places[:4]...)
	to.kindness.weekends = 1
	ready(g, p)
	equal(t, "a second", offers(p, to, giftWeekend), true)
	to.Gifts = []Gift{{ID: "g", FromID: after(g, to).ID, Kind: giftWeekend}}
	ready(g, p)
	equal(t, "one they have yet to open counts", offers(p, to, giftWeekend), false)
	to.Gifts[0].Answered = giftReturned
	ready(g, p)
	equal(t, "one they sent back does not", offers(p, to, giftWeekend), true)
	to.kindness.weekends = 2
	ready(g, p)
	equal(t, "a third", offers(p, to, giftWeekend), false)
}

func TestNobodyIsSentTheSameWeekendTwice(t *testing.T) {
	g, p := outThere(t, 3)
	other := after(g, p)
	to := after(g, other)
	places := content().places
	beenTo(p, places[0])
	beenTo(other, places[0], places[1])
	ready(g, p)
	do(t, g, p, Action{Type: "gift", ToID: to.ID, Ref: places[0].ID})
	ready(g, other)
	refused(t, g.Apply(other.ID, Action{Type: "gift", ToID: to.ID, Ref: places[0].ID}))
	equal(t, "somewhere else is still open", offers(other, to, giftWeekend), true)
	other.Stamps = other.Stamps[:len(other.Stamps)-1]
	ready(g, other)
	equal(t, "until there is nowhere else", offers(other, to, giftWeekend), false)
	to.Gifts[0].Answered = giftReturned
	ready(g, other)
	equal(t, "one that went back leaves the place free", offers(other, to, giftWeekend), true)
}

func TestABuilderAndAGarden(t *testing.T) {
	g, p := outThere(t, 2)
	to := after(g, p)
	do(t, g, p, Action{Type: "gift", ToID: to.ID, Option: 1})
	ready(g, to)
	do(t, g, to, Action{Type: "receive", Ref: to.Gifts[0].ID})
	equal(t, "a builder", to.Builder, true)
	equal(t, "for the next job", to.own("flat").Ways[0].Risk, 0)

	g.round += giftEvery
	ready(g, p)
	equal(t, "one at a time", offers(p, to, giftBuilder), false)
	refused(t, g.Apply(p.ID, Action{Type: "gift", ToID: to.ID, Option: 2, Ref: "a yacht"}))
	cash := p.Cash
	do(t, g, p, Action{Type: "gift", ToID: to.ID, Option: 2, Ref: "swan"})
	equal(t, "not dear", p.Cash, cash-5_000)
	ready(g, to)
	id := to.Gifts[1].ID
	do(t, g, to, Action{Type: "receive", Ref: id})
	cafe := to.own("cafe")
	equal(t, "outside the best of what they own", slices.Equal(cafe.Garden, []string{"swan"}), true)
	told(t, g, Happening{Kind: saysGiftOpened, PlayerID: to.ID, OtherID: p.ID, HoldingID: cafe.ID, Plot: at(1), Class: "cafe", Ref: id, Result: giftGarden, Shot: shotFree})
	equal(t, "thanked once for them all", g.court.unknown[p.ID], 1)

	do(t, g, to, Action{Type: "quickSale", HoldingID: cafe.ID})
	flat := to.own("flat")
	equal(t, "the swan stays when the cafe goes", slices.Equal(flat.Garden, []string{"swan"}), true)
	flat.Garden = []string{"swan", "gnome", "bench"}
	g.round += giftEvery
	ready(g, p)
	equal(t, "a full garden", offers(p, to, giftGarden), false)
}

func TestWhoMaySendWhat(t *testing.T) {
	g, p := outThere(t, 3)
	to, third := after(g, p), after(g, after(g, p))
	send := Action{Type: "gift", ToID: to.ID, Option: 2, Ref: "gnome"}
	for name, a := range map[string]Action{
		"nobody": {Option: 2, Ref: "gnome"}, "a ghost": {ToID: "ghost", Option: 2, Ref: "gnome"}, "themselves": {ToID: p.ID, Option: 2, Ref: "gnome"},
		"no such present": {ToID: to.ID, Option: 3}, "nor this one": {ToID: to.ID, Option: -1},
	} {
		a.Type = "gift"
		if g.Apply(p.ID, a) == nil {
			t.Errorf("%s was allowed", name)
		}
	}
	refused(t, g.Apply(to.ID, Action{Type: "gift", ToID: p.ID, Option: 2, Ref: "gnome"}))
	p.Cash = 4_999
	refused(t, g.Apply(p.ID, send))
	p.Cash = 1_000_000
	to.Ring = ringInner
	ready(g, p)
	refused(t, g.Apply(p.ID, send))
	to.Ring, to.Connected = ringOuter, false
	ready(g, p)
	refused(t, g.Apply(p.ID, send))
	to.Connected, p.Ring = true, ringInner
	ready(g, p)
	refused(t, g.Apply(p.ID, send))
	p.Ring = ringOuter
	ready(g, p)
	equal(t, "to either of them", offers(p, to, giftGarden) && offers(p, third, giftGarden), true)
	do(t, g, p, send)
	for range giftEvery - 1 {
		g.round++
		ready(g, p)
		equal(t, "not so soon", len(p.Giving), 0)
	}
	g.round++
	ready(g, p)
	equal(t, "one every three rounds", offers(p, third, giftGarden), true)
}

func TestARollSendsBackWhatWasNotOpened(t *testing.T) {
	g, p := outThere(t, 2)
	to := after(g, p)
	do(t, g, p, Action{Type: "gift", ToID: to.ID, Option: 1})
	ready(g, to)
	must(t, g.PlayFor(to.ID))
	equal(t, "returned", to.Gifts[0].Answered, giftReturned)
	equal(t, "no builder", to.Builder, false)
	equal(t, "and nobody is thanked", g.court.unknown[p.ID], 0)
}

func TestKeepingAGiftIsPeace(t *testing.T) {
	g, p := outThere(t, 3)
	to, third := after(g, p), after(g, after(g, p))
	to.Grounds = []Ground{{ID: "a", ByID: p.ID}, {ID: "b", ByID: third.ID}}
	g.Confide(to.ID, "a", "Eleven letters.")
	do(t, g, p, Action{Type: "gift", ToID: to.ID, Option: 2, Ref: "swan"})
	equal(t, "not until it is kept", len(to.Grounds), 2)
	ready(g, to)
	do(t, g, to, Action{Type: "receive", Ref: to.Gifts[0].ID, Option: 1})
	equal(t, "nor if it goes back", len(to.Grounds), 2)
	equal(t, "at peace", g.atPeace(to, p), false)

	g.round += giftEvery
	ready(g, p)
	do(t, g, p, Action{Type: "gift", ToID: to.ID, Option: 2, Ref: "swan"})
	ready(g, to)
	do(t, g, to, Action{Type: "receive", Ref: to.Gifts[1].ID})
	equal(t, "only what they held against the giver", len(to.Grounds), 1)
	equal(t, "is forgotten", to.Grounds[0].ID, "b")
	if g.Mine(p.ID) != nil || g.Mine(to.ID) != nil {
		t.Fatal("what was kept about it is still there")
	}
	equal(t, "for three rounds", g.atPeace(to, p), true)
	equal(t, "one way only", g.atPeace(p, to), false)
	g.state.TurnNo += truceRounds * len(g.state.Players)
	equal(t, "and then no longer", g.atPeace(to, p), false)
}

func TestNoGiftChangesTheLastTwoRounds(t *testing.T) {
	g, p := outThere(t, 3)
	other := g.state.Players[2]
	first := g.state.Players[0]
	g.state.TurnID = first.ID
	beenTo(first, content().places[0])
	beenTo(other, content().places[1])
	for _, tc := range []struct {
		from, to *Player
		left     int
		open     bool
	}{{first, other, 3, true}, {first, other, 2, false}, {other, first, 4, true}, {other, first, 3, false}} {
		g.state.Closing = &Closing{Left: tc.left, Least: tc.left, Most: tc.left}
		ready(g, tc.from)
		equal(t, "a weekend", offers(tc.from, tc.to, giftWeekend), tc.open)
		equal(t, "a swan is always welcome", offers(tc.from, tc.to, giftGarden), true)
	}
	g.state.Closing = &Closing{Left: 2, Least: 2, Most: 2}
	g.thank(p, other)
	equal(t, "and nobody is better thought of", g.court.unknown[other.ID], 0)
}

// The end can come closer after a weekend has been sent, when the last player leaves The Grind.
func TestAWeekendOpenedTooLateBringsNoStamp(t *testing.T) {
	g, p := outThere(t, 3)
	to, last := after(g, p), after(g, after(g, p))
	last.Ring = ringInner
	beenTo(p, content().places[0])
	g.state.Closing = &Closing{Least: 2, Most: 8}
	ready(g, p)
	equal(t, "with six rounds more, perhaps", g.state.Closing.Left, 8)
	do(t, g, p, Action{Type: "gift", ToID: to.ID, Ref: content().places[0].ID})
	last.Ring = ringOuter
	ready(g, to)
	equal(t, "but now two", g.state.Closing.Left, 2)
	to.Grounds = []Ground{{ID: "a", ByID: p.ID}}
	equal(t, "a bot sees nothing in it", g.botKeeps(to, to.Gifts[0]), false)
	stamps := len(to.Stamps)
	do(t, g, to, Action{Type: "receive", Ref: to.Gifts[0].ID})
	equal(t, "no stamp", len(to.Stamps), stamps)
	equal(t, "nor one of their two", to.kindness.weekends, 0)
	equal(t, "nobody better thought of", g.court.unknown[p.ID], 0)
	equal(t, "but peace all the same", g.atPeace(to, p) && len(to.Grounds) == 0, true)
}

func TestAGiverWhoLeavesTakesWhatIsUnopened(t *testing.T) {
	g, p := outThere(t, 3)
	to := after(g, p)
	do(t, g, p, Action{Type: "gift", ToID: to.ID, Option: 2, Ref: "bench"})
	g.RemovePlayer(p.ID)
	equal(t, "nothing from a ghost", len(to.Gifts), 0)
	checkInvariants(t, g)
}

func TestOldGiftsAreForgotten(t *testing.T) {
	p := &Player{}
	for i := range 9 {
		p.Gifts = append(p.Gifts, Gift{ID: string(rune('a' + i)), Answered: giftKept})
	}
	p.Gifts[0].Answered = ""
	p.forgetOldGifts()
	equal(t, "how many", len(p.Gifts), mostGiftsShown)
	equal(t, "never one that waits", p.Gifts[0].ID, "a")
	equal(t, "the oldest of the rest", p.Gifts[1].ID, "e")
}

func TestBotsGiveAfterHarmAndTakeWhatTheyNeed(t *testing.T) {
	g, p := outThere(t, 2)
	to := after(g, p)
	if a, ok := g.botGifts(p); ok {
		t.Fatalf("out of nowhere, %+v", a)
	}
	beenTo(p, content().places[0])
	p.jobs.amends = to.ID
	ready(g, p)
	a, _ := g.botGifts(p)
	equal(t, "a weekend, to somebody short of stamps", a.Ref, content().places[0].ID)
	fillPassport(to, 20)
	a, _ = g.botGifts(p)
	equal(t, "or something for the garden", a.Option, 2)
	do(t, g, p, a)
	equal(t, "once", p.jobs.amends, "")

	ready(g, to)
	a, _ = g.botGifts(to)
	equal(t, "kept", a.Type, "receive")
	equal(t, "with nothing against them", a.Option, 0)
	to.Grounds = []Ground{{ID: "a", ByID: p.ID}}
	a, _ = g.botGifts(to)
	equal(t, "but not when it could sue", a.Option, 1)
	do(t, g, to, a)
	_, more := g.botGifts(to)
	equal(t, "and that is all", more, false)

	harmed := 0
	p.Bot = true
	for range 600 {
		p.jobs.amends = ""
		g.harm(p, &Harm{PlayerID: to.ID, HoldingID: to.own("flat").ID})
		if p.jobs.amends != "" {
			harmed++
		}
	}
	if harmed < 150 || harmed > 250 {
		t.Errorf("sorry %d times in 600, want about 200", harmed)
	}
}
