package game

import (
	"fmt"
	"slices"
)

const (
	residencyPercent = 35 // of splurges in The Grind that turn out to be an offer to stay for longer
	suitePercent     = 30 // the same for landing on a payday in The Good Life, for somebody who still needs stamps
	residencyMonths  = 6  // the longest anyone may stay
	suiteNights      = 30

	leastNights = 2
	mostNights  = 10

	stayLeft    = "left"
	stayFull    = "full"    // the hotel wanted the room back
	stayBroke   = "broke"   // the money ran out
	stayEscaped = "escaped" // they left The Grind
)

// How likely each month in a hotel is to lead to something. Whoever is worth meeting has soon been met, but the bill never changes.
var (
	usefulOdds = [residencyMonths]int{85, 60, 30, 10, 5, 5}
	vainOdds   = [residencyMonths]int{20, 10, 5, 5, 5, 5}
)

// stayReason is why somebody might move in. Its words are the only clue to whether it is useful, and the lesson explains it afterwards.
type stayReason struct {
	Useful bool   `json:"useful"`
	Body   string `json:"body"`
	Lesson string `json:"lesson"`
}

type residencyContent struct {
	Grind    []stayReason `json:"grind"`
	GoodLife []stayReason `json:"goodLife"`
	Paid     []string     `json:"paid"`    // a month that brought in work
	Stamped  []string     `json:"stamped"` // a month that led to somewhere new
	Quiet    []string     `json:"quiet"`
}

// roomRates are the few hotels with a range of their own: the cheapest room, then the best suite, for one night.
var roomRates = map[string][2]int{"the-grove": {400, 2_000}, "estelle-manor": {450, 1_600}}

func roomRate(p Place) (room, suite int) {
	if r, ok := roomRates[p.ID]; ok {
		return r[0], r[1]
	}
	return roundTo(400+variation(p, "room", 251), 10), roundTo(1_200+variation(p, "suite", 801), 50)
}

func (r *Residency) odds(month int) int {
	switch {
	case month >= residencyMonths:
		return 0
	case r.useful:
		return usefulOdds[month]
	}
	return vainOdds[month]
}

// offerResidency sometimes invites a player to live in a hotel for a while: a few nights a month in The Grind, all of them in The Good Life.
// The first month is paid on arrival. Paid is the payday they have just had, for the card.
func (g *Game) offerResidency(p *Player, paid int) bool {
	percent, reasons := residencyPercent, g.decks.stays
	if p.Ring == ringOuter {
		percent, reasons = suitePercent, g.decks.suites
	}
	if p.Residency != nil || p.tight.inCar || p.Ring == ringOuter && g.stampsShort(p) == 0 || !g.chance(percent) {
		return false
	}
	place := pick(g, slices.DeleteFunc(g.placesOffBoard(), func(h Place) bool { return h.Category != categoryHotel }))
	why := reasons.draw()
	r := &Residency{Place: place, Nights: suiteNights, Longest: residencyMonths, Months: []StayMonth{}, useful: why.Useful, lesson: why.Lesson}
	room, suite := roomRate(place)
	r.Nightly = suite
	if p.Ring == ringInner {
		r.Nightly = room
		r.Nights = min(mostNights, max(leastNights, p.Salary*g.between(40, 70)/100/room))
	}
	r.Cost = r.Nightly * r.Nights
	if p.Ring == ringInner {
		r.Fee = tens(r.Cost * g.between(130, 220) / 100)
	}
	g.show(p, Card{Kind: kindResidency, Title: place.Name, Body: why.Body, Place: &place, Cost: r.Cost, Cashflow: paid, Residency: r})
	return true
}

func (g *Game) moveIn(p *Player, card *Card) {
	r := *card.Residency
	r.Spent = r.Cost
	p.Residency, p.PastStay = &r, nil
	p.stamp(placeStamp(card.Place))
	p.refresh()
	g.log(p.ID, fmt.Sprintf("%s moved into %s, at %s a month.", p.Name, r.Place.Name, pounds(r.Cost)))
	g.tellPlace(saysMovedIn, p, r.Place)
}

// hotelBill is what the hotel adds to a player's monthly expenses. The first month was paid on arrival.
func (p *Player) hotelBill() int {
	if p.Residency == nil || len(p.Residency.Months) == 0 {
		return 0
	}
	return p.Residency.Cost
}

// monthInHotel settles what a month away led to. Call it once the payday's figures, with any bill in them, have been worked out.
func (g *Game) monthInHotel(p *Player) {
	r := p.Residency
	if r == nil {
		return
	}
	r.Spent += p.hotelBill()
	c := content().residency
	month := StayMonth{Text: pick(g, c.Quiet)}
	if g.chance(r.odds(len(r.Months))) {
		if p.Ring == ringInner {
			month = StayMonth{Text: pick(g, c.Paid), Brought: r.Fee}
			p.pay(r.Fee, "Work found at "+r.Place.Name)
			r.Brought += r.Fee
			g.log(p.ID, fmt.Sprintf("%s earned %s through somebody they met at %s.", p.Name, pounds(r.Fee), r.Place.Name))
		} else if place := g.drawSplurge(p); !p.hasStamp(place.Name) {
			month = StayMonth{Text: pick(g, c.Stamped), Stamp: place.Name}
			p.stamp(placeStamp(&place))
			g.log(p.ID, fmt.Sprintf("%s was taken to %s by another guest at %s.", p.Name, place.Name, r.Place.Name))
			g.tellPlace(saysWentOut, p, place)
		}
	}
	r.Months = append(r.Months, month)
	if len(r.Months) == residencyMonths {
		g.endStay(p, stayFull)
	}
	p.refresh()
}

func (g *Game) checkOut(p *Player) error {
	switch {
	case p.ID != g.state.TurnID || g.state.Phase != phaseRoll:
		return refuse("you can only check out on your own turn, before rolling")
	case p.Residency == nil:
		return refuse("you are not staying anywhere")
	}
	g.endStay(p, stayLeft)
	return nil
}

// endStay closes the account and tells the player how it went, whoever's idea it was.
func (g *Game) endStay(p *Player, why string) {
	if p.Residency == nil {
		return
	}
	past := *p.Residency
	past.Ended, past.Turn, past.Lesson = why, g.state.TurnNo, past.lesson
	p.Residency, p.PastStay = nil, &past
	p.refresh()
	g.log(p.ID, fmt.Sprintf("%s checked out of %s after spending %s.", p.Name, past.Place.Name, pounds(past.Spent)))
	g.tellPlace(saysMovedOut, p, past.Place)
}
