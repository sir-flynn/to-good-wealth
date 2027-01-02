package game

import (
	"reflect"
	"slices"
	"strconv"
	"testing"
)

// placesTold is what the board was told of somebody and the places they went to, in order, and that it was told nothing else about them.
func placesTold(t *testing.T, g *Game) (out []string) {
	t.Helper()
	for _, h := range g.state.Happenings {
		if h.Kind != saysWentOut && h.Kind != saysMovedIn && h.Kind != saysMovedOut {
			continue
		}
		if want := (Happening{Seq: h.Seq, Kind: h.Kind, PlayerID: h.PlayerID, PlaceID: h.PlaceID, Shot: shotNone}); h != want || h.PlaceID == "" {
			t.Fatalf("told %+v", h)
		}
		out = append(out, h.Kind+" "+h.PlaceID)
	}
	return out
}

func sameList(t *testing.T, what string, got, want []string) {
	t.Helper()
	if !slices.Equal(got, want) {
		t.Fatalf("%s: got %v, want %v", what, got, want)
	}
}

func TestTheBoardIsToldWhereSomebodyWent(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	place := content().places[0]
	for range 2 { // the second time there is no new stamp, but they still went
		g.show(p, Card{Kind: kindSplurge, Title: place.Name, Place: &place, Cost: 10})
		do(t, g, p, Action{Type: "buy"})
	}
	sameList(t, "twice", placesTold(t, g), []string{"went-out " + place.ID, "went-out " + place.ID})

	g.show(p, Card{Kind: kindSplurge, Title: place.Name, Place: &place, Cost: 10})
	do(t, g, p, Action{Type: "done"})
	equal(t, "nothing for staying at home", len(placesTold(t, g)), 2)
}

func TestTheBoardIsToldOfAWeekendAndADayWithFriends(t *testing.T) {
	g, p := dreamOwner(t, 2, "mediterranean-summer")
	daysGoBy(g, p, 3)
	been := p.Stamps[len(p.Stamps)-1].PlaceID
	sameList(t, "friends", placesTold(t, g), []string{"went-out " + been})

	g, p = outThere(t, 2)
	place := content().places[0]
	p.Gifts = []Gift{{ID: "gift-1", FromID: after(g, p).ID, Kind: giftWeekend, Place: &place}, {ID: "gift-2", FromID: after(g, p).ID, Kind: giftWeekend, Place: &place}}
	g.sendBack(p, &p.Gifts[1])
	equal(t, "one sent back", len(placesTold(t, g)), 0)
	g.keep(p, &p.Gifts[0])
	sameList(t, "one kept", placesTold(t, g), []string{"went-out " + place.ID})
}

// However a stay ends, the board is told the same.
func TestTheBoardIsToldOfAStayAndNeverWhyItEnded(t *testing.T) {
	want := []string{"moved-in the-grove", "moved-out the-grove"}
	for _, why := range []string{stayLeft, stayFull, stayBroke, stayEscaped} {
		g := table(t, 2)
		p := current(g)
		offeredRoom(t, g, p, false)
		do(t, g, p, Action{Type: "buy"})
		sameList(t, "in", placesTold(t, g), want[:1])
		switch why {
		case stayLeft:
			beforeRoll(g)
			do(t, g, p, Action{Type: "checkout"})
		case stayFull:
			p.Cash = 100_000
			p.Residency.Months = make([]StayMonth, residencyMonths-1)
			g.monthInHotel(p)
		case stayBroke:
			p.Residency.Months = []StayMonth{{}}
			p.refresh()
			p.Cash = 100
			p.Living += 1_500
			p.refresh()
			g.freshStartIfSunk(p)
		case stayEscaped:
			g.crossOver(p)
		}
		equal(t, "ended", p.PastStay.Ended, why)
		sameList(t, why, placesTold(t, g), want)
		g.endStay(p, stayLeft)
		equal(t, "nobody leaves twice", len(placesTold(t, g)), 2)
	}
}

// Whoever leaves the game, or goes back to the lobby with it, is not said to have moved out. The player says who lives where.
func TestNobodyIsToldThatALeaverMovedOut(t *testing.T) {
	inHotel := func() (*Game, *Player) {
		g := table(t, 3)
		p := current(g)
		offeredRoom(t, g, p, false)
		do(t, g, p, Action{Type: "buy"})
		return g, p
	}
	in := []string{"moved-in the-grove"}
	g, p := inHotel()
	g.RemovePlayer(p.ID)
	equal(t, "gone", g.player(p.ID) == nil, true)
	sameList(t, "left", placesTold(t, g), in)

	g, p = inHotel()
	g.state.Phase = phaseOver
	g.StopWatching()
	must(t, g.Rematch(g.state.HostID))
	equal(t, "at home again", g.player(p.ID).Residency == nil, true)
	equal(t, "and nothing said", len(g.state.Happenings), 0)
}

func TestAnotherGuestTakesSomebodyOut(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	sendOut(p, 500_000)
	for range 50 {
		p.Residency = &Residency{Place: Place{ID: "the-grove", Name: "The Grove"}, Months: []StayMonth{}, useful: true}
		had := len(p.Stamps)
		g.state.Happenings = []Happening{}
		g.monthInHotel(p)
		if len(p.Stamps) > had {
			sameList(t, "out", placesTold(t, g), []string{"went-out " + p.Stamps[had].PlaceID})
			return
		}
		equal(t, "a quiet month", len(placesTold(t, g)), 0)
	}
	t.Fatal("nobody was ever taken anywhere")
}

// A page that joins late, or comes back, has only the state to draw a town from. So whatever changes one must leave what is there in the order
// it was bought, on its own plot, and everything the page is told of a stay must agree with where they live now.
func TestTheTownsCanBeDrawnFromTheStateAlone(t *testing.T) {
	stays, outings := 0, 0
	for seed := range uint64(6) {
		order, living := map[string][]string{}, map[string]string{}
		last := 0
		playBotsWith(t, seed+1, 2+int(seed)%5, func(g *Game) {
			for _, h := range g.state.Happenings {
				if h.Seq <= last {
					continue
				}
				last = h.Seq
				switch h.Kind {
				case saysWentOut:
					outings++
				case saysMovedIn:
					stays++
					living[h.PlayerID] = h.PlaceID
				case saysMovedOut:
					equal(t, "out of where they were", h.PlaceID, living[h.PlayerID])
					delete(living, h.PlayerID)
				case saysStakeBought:
					equal(t, "the place of the stake", h.PlaceID, g.state.Outer[*h.Space].Place.ID)
				}
			}
			placesTold(t, g)
			for _, p := range g.state.Players {
				checkPlots(t, p)
				at := ""
				if p.Residency != nil {
					at = p.Residency.Place.ID
				}
				equal(t, "living at", living[p.ID], at)
				ids := []string{}
				for _, h := range p.Holdings {
					ids = append(ids, h.ID)
				}
				kept := slices.DeleteFunc(slices.Clone(order[p.ID]), func(id string) bool { return !slices.Contains(ids, id) })
				if !slices.Equal(kept, ids[:len(kept)]) {
					t.Fatalf("what %s owns was put in another order: %v, then %v", p.ID, order[p.ID], ids)
				}
				order[p.ID] = ids
			}
		})
	}
	if stays == 0 || outings == 0 {
		t.Fatalf("%d stays and %d outings", stays, outings)
	}
}

// The seed is for the pictures only: with it or without, a game goes the same way to the last move.
func TestTheTownSeedNeverTouchesTheGame(t *testing.T) {
	play := func(seed uint32) (states []string) {
		playBotsWith(t, 5, 3, func(g *Game) {
			g.SetTownSeed(seed)
			raw := snapshot(t, g)
			if seed != 0 {
				g.SetTownSeed(0)
				without := snapshot(t, g)
				equal(t, "all it adds", len(raw)-len(without), len(`"townSeed":,`)+len(strconv.Itoa(int(seed))))
				raw = without
			}
			states = append(states, raw)
		})
		return states
	}
	sameList(t, "the game", play(4_294_967_295), play(0))
}

func TestTheTownSeedGoesWithItsGame(t *testing.T) {
	g := ended(t, 3)
	g.SetTownSeed(7)
	equal(t, "over", g.state.TownSeed, 7)
	for _, p := range g.state.Players {
		do(t, g, p, Action{Type: "carryOn"})
	}
	equal(t, "playing on", g.inPlay(), true)
	g.RemovePlayer(g.state.Players[2].ID)
	equal(t, "after somebody left", g.state.TownSeed, 7)
	do(t, g, g.player(g.state.HostID), Action{Type: "stopHere"})
	equal(t, "back at the result", g.state.TownSeed, 7)
	must(t, g.Rematch(g.state.HostID))
	equal(t, "in the lobby", g.state.TownSeed, 0)
}

// Two tables do the same things with the same dice. At one of them somebody has something in every top-level field of Mine, and nobody else
// could tell which table it is. It covers those fields and no more: not every field inside them, nor what a player has that Mine leaves out.
func TestNothingSentGivesASecretAway(t *testing.T) {
	play := func(secrets bool) string {
		g, p := allOut(t, dreamTable(t, 3, "mediterranean-summer"))
		g.beginDream(p)
		p.Missed = &Missed{Offers: []string{}}
		if secrets {
			g.Confide(p.ID, "suit-1", "The builder wrote twice.")
			p.Taxes.secrets = []secret{{title: "A drawer", tax: 180_000, concealed: true}}
			p.Taxes.schemes = []taxScheme{{title: "A film", tax: 90_000, left: 3, fails: true}}
			p.quiet = []string{"An interview"}
			p.mine.Arrival = "The second set of books came too."
			p.tight = tight{asked: true, home: 440, inCar: true, news: "The window will not shut."}
			p.Missed.reasons = []CashMove{{Change: -4_200, Why: "The boiler"}}
			p.letterbox.changes = 3
			p.honours.letter = &OfferLetter{Title: "A thick envelope"}
			p.dinner.invitation = &DinnerInvitation{ID: "dinner-41", Title: "A card too thick to bend", Answers: []string{"Accept", "Decline"}}
			p.backing = backing{asked: true, amount: 900_000, quarter: 2}
			p.chose.report = &Choosing{ID: "a1b2", Judged: 14, Enough: 12, Luck: "The dice were kind."}
			g.state.Result = &Result{} // without which nobody is told how well they chose
			mine := reflect.ValueOf(*g.Mine(p.ID))
			g.state.Result = nil
			for i := range mine.NumField() {
				if mine.Field(i).IsZero() {
					t.Fatalf("there is a secret missing from this test: %s", mine.Type().Field(i).Name)
				}
			}
		}
		g.SetTownSeed(7)
		place := content().places[0]
		flat, cafe := aFlat(), Card{Kind: kindBusiness, Class: "cafe", Title: "A cafe", Price: 50_000, Cashflow: 900}
		g.goOut(p, &Card{Place: &place})
		g.moveIn(p, &Card{Place: &place, Residency: &Residency{Place: place, Months: []StayMonth{}}})
		g.endStay(p, stayLeft)

		p.Gifts = []Gift{{ID: "gift-1", FromID: after(g, p).ID, Kind: giftWeekend, Place: &place}}
		g.keep(p, &p.Gifts[0])
		g.dreamTakes(p, slices.IndexFunc(p.DreamLife.effects, func(e dreamEffect) bool { return e.Kind == dreamTakes }))
		p.Residency = &Residency{Place: place, Months: []StayMonth{}, useful: true}
		for had := len(p.Stamps); p.Residency != nil && len(p.Stamps) == had; {
			g.monthInHotel(p)
		}
		g.endStay(p, stayLeft)
		outings := 0
		for _, h := range g.state.Happenings {
			if h.Kind == saysWentOut {
				outings++
			}
		}
		equal(t, "out, a weekend, friends and another guest", outings, 4)

		g.addAsset(p, &flat)
		g.runDown(p, p.holding(g.addAsset(p, &cafe)))
		p.Pos = spaceOf(g.state.Outer, kindVenture)
		g.buyStake(p, &Card{Title: "A hotel", Place: g.state.Outer[p.Pos].Place})
		p.refresh()
		g.keepScore()
		g.state.Result = &Result{}
		return snapshot(t, g)
	}
	equal(t, "sent", play(true), play(false))
}
