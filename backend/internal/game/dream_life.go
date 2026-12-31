package game

import (
	"slices"
	"strconv"
	"strings"
)

// What a dream does for whoever has it, from the day they buy it. This file runs the days, and never names a dream: which one does what is
// in content/dream_life.json. None of it adds to OuterIncome or Scale, or a hotel would count as something they had built.
const (
	postcardDay = 2 // the payday on which something reaches every owner that is worth nothing
	mostDeeds   = 6 // that are kept to be read

	// What an effect is. Those that come on a payday are here, those that wait for a card are in dream_calls.go, and those that wait until
	// they are needed are in dream_shelter.go and dream_help.go.
	dreamEarns  = "earns"  // or costs, at every payday
	dreamBrings = "brings" // money or a better name
	dreamBoosts = "boost"  // a choice of dice
	dreamTakes  = "taken"  // a stamp, from friends
	dreamStamps = "stamped"
)

// dreamLife is what one dream does, as it is written.
type dreamLife struct {
	ID       string        `json:"id"`
	Postcard string        `json:"postcard"`
	Effects  []dreamEffect `json:"effects"`
}

type dreamEffect struct {
	Kind    string     `json:"kind"`
	On      []int      `json:"on"`      // the paydays it comes on, from the day they bought it. None is every one
	Percent float64    `json:"percent"` // of a best payday, or off or on to a price
	Chance  int        `json:"chance"`  // percent. None is always
	Points  int        `json:"points"`
	Times   int        `json:"times"`   // that it helps
	Strikes int        `json:"strikes"` // wrong answers it will cross out
	Most    int        `json:"most"`    // price, for a deal
	Shut    bool       `json:"shut"`    // it earns nothing while the world event is on
	Why     string     `json:"why"`     // beside the money
	Soon    string     `json:"soon"`    // before it comes
	Lines   []string   `json:"lines"`   // one for each time
	Else    dreamTwist `json:"else"`
	Last    dreamTwist `json:"lastRound"` // for somebody who has yet to see it when the game ends

	dreamQuestion
}

// dreamTwist is the other way that something may turn out.
type dreamTwist struct {
	Percent float64 `json:"percent"`
	Points  int     `json:"points"`
	Halves  bool    `json:"halves"` // what it earns
	Line    string  `json:"line"`
}

func (l *library) dreamLife(id string) dreamLife {
	i := slices.IndexFunc(l.dreamLives, func(d dreamLife) bool { return d.ID == id })
	return l.dreamLives[i]
}

// beginDream starts the life that goes with a dream, on the day it is bought.
func (g *Game) beginDream(p *Player) {
	effects := content().dreamLife(p.DreamID).Effects
	p.DreamLife = &DreamLife{
		Did: []DreamDeed{}, Soon: []DreamSoon{},
		effects: effects, left: make([]int, len(effects)), told: make([]int, len(effects)), floor: p.Fame.Reputation, been: len(p.Stamps),
	}
	for i, e := range effects {
		p.DreamLife.left[i] = e.Times
		if slices.Contains(e.On, 0) {
			p.DreamLife.left[i]++
		}
		if e.Kind == dreamEarns {
			p.DreamLife.PaysFor = e.Why
		}
	}
	g.tendDream(p)
}

// life is what a player's dream does for them today. It sleeps while they are back in The Grind.
func (p *Player) life() *DreamLife {
	if p.Ring != ringOuter {
		return nil
	}
	return p.DreamLife
}

// perk finds something that a player's dream does, or -1.
func (p *Player) perk(kind string) (dreamEffect, int) {
	l := p.life()
	if l == nil {
		return dreamEffect{}, -1
	}
	i := slices.IndexFunc(l.effects, func(e dreamEffect) bool { return e.Kind == kind })
	if i < 0 {
		return dreamEffect{}, -1
	}
	return l.effects[i], i
}

func (p *Player) dreamHas(kind string) bool { _, i := p.perk(kind); return i >= 0 }

// spare finds something a dream still has to use, or -1.
func (p *Player) spare(kind string) (dreamEffect, int) {
	e, i := p.perk(kind)
	if i < 0 || p.DreamLife.left[i] <= 0 {
		return e, -1
	}
	return e, i
}

// ofBest is a share of a player's best payday.
func (p *Player) ofBest(percent float64) int {
	const step = 500
	return int(float64(p.Scale)*percent/100) / step * step
}

// dreamPays is what their dream adds to each payday or, below zero, takes from it.
func (p *Player) dreamPays() int {
	e, i := p.perk(dreamEarns)
	if i < 0 || e.Shut && p.DreamLife.shut {
		return 0
	}
	if p.DreamLife.halved {
		e.Percent /= 2
	}
	return p.ofBest(e.Percent)
}

// tendDream keeps what is said about a dream true, and has one that is shut by the event earn nothing for as long as that lasts.
func (g *Game) tendDream(p *Player) {
	l := p.DreamLife
	if l == nil {
		return
	}
	g.sawPlaces(p)
	l.shut = g.eventOnIn(0)
	p.refresh()
	l.Soon = l.toCome()
}

// toCome is what a dream has still to bring. In is how many paydays away it is, or 0 for something that waits until it is needed.
func (l *DreamLife) toCome() []DreamSoon {
	soon := []DreamSoon{}
	for i, e := range l.effects {
		for _, day := range e.On {
			if day > l.Paydays && e.Times == 0 {
				soon = append(soon, DreamSoon{In: day - l.Paydays, Text: e.Soon})
			}
		}
		switch {
		case e.Soon == "" || e.On != nil && l.left[i] == 0:
		case e.uses() && l.left[i] == 0:
		default:
			soon = append(soon, DreamSoon{Left: l.left[i], Text: strings.ReplaceAll(e.Soon, "{floor}", strconv.Itoa(l.floor))})
		}
	}
	slices.SortStableFunc(soon, func(a, b DreamSoon) int { return a.In - b.In })
	return soon
}

// uses tells whether an effect runs out, instead of lasting as long as the dream does.
func (e dreamEffect) uses() bool { return e.Times > 0 || e.Kind == dreamStrikes }

// dayOfDream is a payday in the life of somebody who has their dream. What is left to chance is drawn on the day, so there is nothing to
// find out beforehand.
func (g *Game) dayOfDream(p *Player) {
	l := p.life()
	if l == nil {
		return
	}
	l.Paydays++
	if pays := p.dreamPays(); pays != 0 {
		l.Money += pays
		l.acts++
	}
	if l.Paydays == postcardDay {
		l.News = andThen(l.News, content().dreamLife(p.DreamID).Postcard)
	}
	for i, e := range l.effects {
		if e.On != nil && !slices.Contains(e.On, l.Paydays) {
			continue
		}
		switch e.Kind {
		case dreamBrings:
			g.dreamBrings(p, i)
		case dreamBoosts:
			p.BoostTurns++
			g.dreamActs(p, i, dreamDeed{})
		case dreamTakes:
			g.dreamTakes(p, i)
		case dreamRoofers:
			g.roofersCome(p, i)
		case dreamSoftens:
			l.left[i]++
		case dreamBuyer, dreamDeal, dreamAsks, dreamTrip:
			l.calls = append(l.calls, i)
		}
	}
	p.refresh()
}

// dreamBrings is money, a better name or, where that is left to chance, whatever comes instead.
func (g *Game) dreamBrings(p *Player, i int) {
	e := p.DreamLife.effects[i]
	if e.Chance == 0 || g.chance(e.Chance) {
		g.dreamActs(p, i, dreamDeed{money: p.ofBest(e.Percent), points: e.Points})
		return
	}
	g.dreamTurns(p, i, e.Else)
}

// dreamTurns is something coming out the other way. Where there is nothing to say about that, nothing is said.
func (g *Game) dreamTurns(p *Player, i int, t dreamTwist) {
	if t.Line != "" {
		g.dreamActs(p, i, dreamDeed{money: p.ofBest(t.Percent), points: t.Points, line: t.Line})
	}
}

// dreamTakes is a day out that somebody else has planned, at a place that is not on the board.
func (g *Game) dreamTakes(p *Player, i int) {
	place, ok := g.somewhereNew(p)
	if !ok {
		return
	}
	p.stamp(placeStamp(&place))
	p.DreamLife.been = len(p.Stamps)
	g.dreamActs(p, i, dreamDeed{points: p.DreamLife.effects[i].Points, fill: []string{"{place}", place.Name}})
	g.tellPlace(saysWentOut, p, place)
}

func (g *Game) somewhereNew(p *Player) (Place, bool) {
	fresh := slices.DeleteFunc(g.placesOffBoard(), func(pl Place) bool { return p.hasStamp(pl.Name) || p.expects(pl.Name) })
	if len(fresh) == 0 {
		return Place{}, false
	}
	return pick(g, fresh), true
}

// sawPlaces lets a dream make something of any new places since it last looked, the first few times. A stamp for something done is no place.
func (g *Game) sawPlaces(p *Player) {
	l := p.life()
	if l == nil {
		return
	}
	for ; l.been < len(p.Stamps); l.been++ {
		e, i := p.spare(dreamStamps)
		if i < 0 || p.Stamps[l.been].PlaceID == "" {
			continue
		}
		l.left[i]--
		if _, j := p.perk(dreamStrikes); e.Strikes > 0 && j >= 0 {
			l.left[j] += e.Strikes
		}
		g.dreamActs(p, i, dreamDeed{money: p.ofBest(e.Percent), points: e.Points, fill: []string{"{place}", p.Stamps[l.been].Name}})
	}
}

// lastPost comes as the game ends, however it does, when every payday has been. Something that takes a long time gives what it can by then.
func (g *Game) lastPost() {
	for _, p := range g.state.Players {
		l := p.life()
		if l == nil {
			continue
		}
		for i, e := range l.effects {
			if e.Last.Line != "" && l.told[i] == 0 {
				g.dreamTurns(p, i, e.Last)
			}
		}
	}
}
