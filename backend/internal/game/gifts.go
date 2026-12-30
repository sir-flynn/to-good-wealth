package game

import (
	"fmt"
	"slices"
	"strings"
)

const (
	giftWeekend = "weekend"
	giftBuilder = "builder"
	giftGarden  = "garden"

	giftKept     = "kept"
	giftReturned = "returned"

	giftScalePercent = 25 // of the giver's best payday, for a weekend or a builder
	gardenCost       = 5_000
	giftEvery        = 3 // rounds between one player's gifts
	truceRounds      = 3 // in which nobody may sue whoever they kept a gift from
	mostWeekends     = 2 // that one player may keep in a game, since each is a stamp
	mostOrnaments    = 3 // in one garden
	settledRounds    = 2 // at the end, in which no gift may change anybody's points
	mostGiftsShown   = 6 // to each player, besides any they have yet to answer
)

// giftKinds is in the order of the options a player sends.
var giftKinds = []string{giftWeekend, giftBuilder, giftGarden}

type giftContent struct {
	Notes     map[string][]string `json:"notes"` // by kind: weekend, builder or garden
	Opened    []string            `json:"opened"`
	Returned  []string            `json:"returned"`
	Ornaments []ornament          `json:"ornaments"`
}

type ornament struct {
	ID   string `json:"id"`
	Name string `json:"name"`
}

// kindness is what a player has sent and kept this game.
type kindness struct {
	again    int             // the first round in which they may send something more
	thanked  map[string]bool // who has thought better of them for it, which happens once each
	weekends int             // kept
	truces   map[string]int  // the round in which each giver may be sued again
}

// giftOffers is everything a player may send today. What it costs is for them to find: these are the rules.
func (g *Game) giftOffers(p *Player) []GiftOffer {
	if p.ID != g.state.TurnID || g.state.Phase != phaseRoll || p.Ring != ringOuter || g.round < p.kindness.again {
		return nil
	}
	var offers []GiftOffer
	for _, to := range g.state.Players {
		if to == p || to.Ring != ringOuter || !to.Connected { // an absent player could only send it back
			continue
		}
		dear := roundTo(p.Scale*giftScalePercent/100, 1_000)
		if to.kindness.weekends+to.unopened(giftWeekend) < mostWeekends && len(weekendsFor(p, to)) > 0 && !g.nearlyOver(p, to) {
			offers = append(offers, GiftOffer{ToID: to.ID, Kind: giftWeekend, Cost: dear})
		}
		if !to.Builder && to.unopened(giftBuilder) == 0 {
			offers = append(offers, GiftOffer{ToID: to.ID, Kind: giftBuilder, Cost: dear})
		}
		if to.bestThing() != nil && to.ornaments()+to.unopened(giftGarden) < mostOrnaments {
			offers = append(offers, GiftOffer{ToID: to.ID, Kind: giftGarden, Cost: gardenCost})
		}
	}
	return offers
}

// settled reports whether it is too late for a gift to change anybody's points. It can come sooner than it seemed when something was sent,
// since the end moves closer once nobody is left in The Grind.
func (g *Game) settled() bool { return g.state.Closing != nil && g.state.Closing.Left <= settledRounds }

// nearlyOver reports whether something sent now would be opened when it is too late to change anybody's points.
func (g *Game) nearlyOver(from, to *Player) bool {
	c := g.state.Closing
	if c == nil {
		return false
	}
	left := c.Left
	if g.indexOf(to.ID) < g.indexOf(from.ID) { // they have had their turn this round
		left--
	}
	return left <= settledRounds
}

func (p *Player) unopened(kind string) int {
	n := 0
	for _, gift := range p.Gifts {
		if gift.Kind == kind && gift.Answered == "" {
			n++
		}
	}
	return n
}

func (p *Player) ornaments() int {
	n := 0
	for _, h := range p.Holdings {
		n += len(h.Garden)
	}
	return n
}

// bestThing is what a garden goes with: whatever is worth the most, of everything that stands somewhere.
func (p *Player) bestThing() *Holding {
	var best *Holding
	for i := range p.Holdings {
		if h := &p.Holdings[i]; h.Kind != kindShares && (best == nil || h.value() > best.value()) {
			best = h
		}
	}
	return best
}

// replant moves the garden of something that has gone to the next best thing. An owner with nothing left loses it.
func (p *Player) replant(was Holding) {
	if to := p.bestThing(); to != nil && len(was.Garden) > 0 {
		to.Garden = slices.Concat(to.Garden, was.Garden)
	}
}

// weekendsFor lists the places one player has been to and another has not, nor has a weekend at waiting to be opened.
func weekendsFor(from, to *Player) []Place {
	var places []Place
	for _, s := range from.Stamps {
		i := slices.IndexFunc(content().places, func(pl Place) bool { return s.PlaceID != "" && pl.ID == s.PlaceID })
		if i >= 0 && !to.hasStamp(s.Name) && !to.expects(s.Name) {
			places = append(places, content().places[i])
		}
	}
	return places
}

// expects reports whether somebody has already sent this player a weekend at a place, which they have yet to open.
func (p *Player) expects(name string) bool {
	return slices.ContainsFunc(p.Gifts, func(gift Gift) bool { return gift.Answered == "" && gift.Place != nil && gift.Place.Name == name })
}

// sendGift gives a weekend away with option 0, a builder with 1 or something for the garden with 2. Ref is the place or the ornament.
func (g *Game) sendGift(p *Player, toID string, option int, ref string) error {
	to := g.player(toID)
	switch {
	case p.Ring != ringOuter:
		return refuse("presents are for The Good Life")
	case p.ID != g.state.TurnID || g.state.Phase != phaseRoll:
		return refuse("you can only send something on your own turn, before rolling")
	case to == nil || to == p:
		return refuse("choose somebody else at the table")
	case option < 0 || option >= len(giftKinds):
		return refuse("that is not something you can send")
	case g.round < p.kindness.again:
		return refuse("you sent something not long ago. Wait a round or two")
	}
	offers := g.giftOffers(p)
	i := slices.IndexFunc(offers, func(o GiftOffer) bool { return o.ToID == to.ID && o.Kind == giftKinds[option] })
	if i < 0 {
		return refuse("%s cannot be sent one of those today", to.Name)
	}
	if offers[i].Cost > p.Cash {
		return refuse("you do not have enough cash")
	}
	// Nobody sends twice in a turn, so this needs no number of its own.
	gift := Gift{ID: fmt.Sprintf("gift-%s-%d", p.ID, g.state.TurnNo), FromID: p.ID, Kind: offers[i].Kind}
	switch gift.Kind {
	case giftWeekend:
		places := weekendsFor(p, to)
		at := slices.IndexFunc(places, func(pl Place) bool { return pl.ID == ref })
		if at < 0 {
			return refuse("choose somewhere you have been, and they have neither been nor been sent")
		}
		gift.Place = &places[at]
	case giftGarden:
		if ornamentName(ref) == "" {
			return refuse("choose something for the garden")
		}
		gift.Ornament = ref
	}
	gift.Note = pick(g, content().gifts.Notes[gift.Kind])
	p.pay(-offers[i].Cost, "A present for "+to.Name)
	p.kindness.again = g.round + giftEvery
	if p.jobs.amends == to.ID {
		p.jobs.amends = ""
	}
	to.Gifts = append(to.Gifts, gift)
	to.forgetOldGifts()
	g.log(p.ID, fmt.Sprintf("%s sent %s %s.", p.Name, to.Name, gift.what()))
	g.tell(Happening{Kind: saysGiftSent, PlayerID: p.ID, OtherID: to.ID, Ref: gift.ID, Result: gift.Kind})
	return nil
}

// ornamentName is empty for one that does not exist.
func ornamentName(id string) string {
	for _, o := range content().gifts.Ornaments {
		if o.ID == id {
			return o.Name
		}
	}
	return ""
}

// what a gift is, in the middle of a sentence.
func (gift Gift) what() string {
	switch gift.Kind {
	case giftWeekend:
		return "a weekend at " + gift.Place.Name
	case giftBuilder:
		return "the loan of their best builder"
	}
	return strings.Replace(ornamentName(gift.Ornament), "A ", "a ", 1)
}

// forgetOldGifts keeps the list short. One that has not been answered is never dropped.
func (p *Player) forgetOldGifts() {
	extra := len(p.Gifts) - mostGiftsShown
	p.Gifts = slices.DeleteFunc(p.Gifts, func(gift Gift) bool {
		if extra <= 0 || gift.Answered == "" {
			return false
		}
		extra--
		return true
	})
}

// receive keeps a gift with option 0 and sends it back with 1.
func (g *Game) receive(p *Player, ref string, option int) error {
	i := slices.IndexFunc(p.Gifts, func(gift Gift) bool { return gift.ID == ref && gift.Answered == "" })
	switch {
	case p.ID != g.state.TurnID || g.state.Phase != phaseRoll:
		return refuse("you can only open something on your own turn, before rolling")
	case i < 0:
		return refuse("there is nothing like that waiting for you")
	case option != 0 && option != 1:
		return refuse("keep it or send it back")
	case option == 1:
		g.sendBack(p, &p.Gifts[i])
		return nil
	}
	g.keep(p, &p.Gifts[i])
	return nil
}

func (g *Game) keep(p *Player, gift *Gift) {
	gift.Answered = giftKept
	from := g.player(gift.FromID)
	opened := Happening{Kind: saysGiftOpened, OtherID: from.ID, Ref: gift.ID, Result: gift.Kind}
	switch gift.Kind {
	case giftWeekend:
		if !g.settled() {
			p.kindness.weekends++
			p.stamp(placeStamp(gift.Place))
		}
	case giftBuilder:
		p.Builder = true
	case giftGarden:
		if h := p.bestThing(); h != nil && p.ornaments() < mostOrnaments {
			h.Garden = append(h.Garden, gift.Ornament)
		}
	}
	g.log(p.ID, fmt.Sprintf("%s kept what %s sent: %s. %s", p.Name, from.Name, gift.what(), pick(g, content().gifts.Opened)))
	if h := p.bestThing(); h != nil {
		g.tellOf(p, *h, opened)
	} else {
		opened.PlayerID = p.ID
		g.tell(opened)
	}
	g.peace(from, p)
	g.thank(p, from)
}

// thank has a giver thought better of, once for each person they have given to.
func (g *Game) thank(p, from *Player) {
	if from.kindness.thanked[p.ID] || g.settled() {
		return
	}
	if from.kindness.thanked == nil {
		from.kindness.thanked = map[string]bool{}
	}
	from.kindness.thanked[p.ID] = true
	g.regard(from, 1)
}

func (g *Game) sendBack(p *Player, gift *Gift) {
	gift.Answered = giftReturned
	from := g.player(gift.FromID)
	g.log(p.ID, fmt.Sprintf("%s sent back what %s had sent: %s. %s", p.Name, from.Name, gift.what(), pick(g, content().gifts.Returned)))
	g.tell(Happening{Kind: saysGiftReturned, PlayerID: p.ID, OtherID: from.ID, Ref: gift.ID, Result: gift.Kind})
}

// returnUnopened sends back whatever a player rolled without answering.
func (g *Game) returnUnopened(p *Player) {
	for i := range p.Gifts {
		if p.Gifts[i].Answered == "" {
			g.sendBack(p, &p.Gifts[i])
		}
	}
}

// forgetGiver takes away what was sent by somebody who has left the game. Anything already kept stays kept.
func (g *Game) forgetGiver(id string) {
	for _, p := range g.state.Players {
		p.Gifts = slices.DeleteFunc(p.Gifts, func(gift Gift) bool { return gift.FromID == id })
	}
}

// peace closes whatever one player could hold against another, once they have kept a gift from them.
func (g *Game) peace(from, to *Player) {
	for _, ground := range to.Grounds {
		if ground.ByID == from.ID {
			g.Confide(from.ID, ground.ID, "")
			g.Confide(to.ID, ground.ID, "")
		}
	}
	to.Grounds = slices.DeleteFunc(to.Grounds, func(ground Ground) bool { return ground.ByID == from.ID })
	if to.kindness.truces == nil {
		to.kindness.truces = map[string]int{}
	}
	to.kindness.truces[from.ID] = g.round + truceRounds
}

// atPeace reports whether a player has kept a gift too lately to take whoever sent it to court.
func (g *Game) atPeace(p, giver *Player) bool { return g.round < p.kindness.truces[giver.ID] }
