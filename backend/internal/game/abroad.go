package game

import (
	"fmt"
	"slices"
	"strings"
)

// Living somewhere else, where nobody taxes a business or shares that are sold. It is offered once. What stands in Britain is taxed as
// before, the days spent there are counted, and whoever comes home too soon pays after all.

const (
	adviceAbroad = "abroad"

	abroadAfter  = taxYear // paydays in The Good Life, before anybody suggests it
	abroadMove   = 30      // percent of a best payday, once: moving, advice and a house there
	abroadCosts  = 5       // the same, at each payday
	abroadSaves  = 10      // percent more from businesses and shares
	visitDays    = 45      // for each time that they say yes to Britain
	abroadPoints = -4      // for a player's name

	staysHome = 50 // percent chance that a partner, or else a grown child, does not come
)

// Britain, as near as a box can be drawn round every place in the game that is there.
const (
	britainSouth, britainNorth = 49.8, 61.0
	britainWest, britainEast   = -8.7, 1.9
)

func (p Place) inBritain() bool {
	return p.Lat > britainSouth && p.Lat < britainNorth && p.Lng > britainWest && p.Lng < britainEast
}

type abroadContent struct {
	offer
	Place string `json:"place"`
	// A quiet line about whoever did not come, and never a reproach.
	PartnerStays string    `json:"partnerStays"`
	ChildStays   string    `json:"childStays"`
	Counted      moment    `json:"counted"` // too many days
	Home         moment    `json:"home"`
	HomeDue      string    `json:"homeDue"`
	Press        situation `json:"press"`
}

// livesAbroad reports whether a player is away from Britain for tax.
func (p *Player) livesAbroad() bool { return p.Taxes != nil && p.Taxes.Abroad != nil }

// abroadFor is the offer, once somebody has been out here for a while.
func (g *Game) abroadFor(p *Player) []offer {
	t, c := p.taxes(), content().advice.Abroad
	if t.paydays < abroadAfter || t.had(c.ID) {
		return nil
	}
	return []offer{c.offer}
}

func abroadPrice(p *Player) (move, each int) {
	return tens(p.Scale * abroadMove / 100), tens(p.Scale * abroadCosts / 100)
}

// moveAbroad is saying yes. It returns the line about whoever stayed behind, if anybody did.
func (g *Game) moveAbroad(p *Player) string {
	c, f := content().advice.Abroad, content().taxFacts
	_, each := abroadPrice(p)
	a := &Abroad{Place: c.Place, Costs: each, Limit: f.AbroadDays.Value, Left: f.AbroadYears.Value}
	line := ""
	if stays := g.chance(staysHome); stays && p.spouse() != nil {
		line = p.named(c.PartnerStays)
	} else if stays && p.Children > 0 {
		line = c.ChildStays
	}
	if line != "" { // somebody to come home to is one more tie
		a.Limit = f.AbroadDaysFamily.Value
	}
	p.Taxes.Abroad, p.Taxes.press = a, true
	for i := range p.Holdings {
		p.Holdings[i].left = true
	}
	p.stamp(Stamp{Name: c.Place})
	change := g.changeName(p, abroadPoints)
	g.log(p.ID, fmt.Sprintf("%s has moved to %s. Reputation %+d.", p.Name, c.Place, change))
	g.tell(Happening{Kind: saysMovedAbroad, PlayerID: p.ID})
	return line
}

// sellsAbroad reports whether what somebody sells is out of the Ministry's reach. Property never is, and nor is a hotel in Britain.
func (p *Player) sellsAbroad(h *Holding) bool {
	if !p.livesAbroad() {
		return false
	}
	if h.Kind == kindHotel {
		return !placeByID(h.PlaceID).inBritain()
	}
	return h.Kind == kindBusiness || h.Kind == kindShares
}

// boughtAbroad reports whether somebody bought this since they moved away, and may sell it free of tax for good. More shares in a company
// they had before count as those they had.
func (p *Player) boughtAbroad(h *Holding) bool { return !h.left && p.sellsAbroad(h) }

func placeByID(id string) Place {
	all := content().places
	if i := slices.IndexFunc(all, func(p Place) bool { return p.ID == id }); i >= 0 {
		return all[i]
	}
	return Place{}
}

// lighter is what less tax on some income brings each payday.
func (p *Player) lighter() int {
	sum := 0
	for _, h := range p.Holdings {
		if h.Kind == kindBusiness || h.Kind == kindShares {
			sum += max(0, h.Cashflow)
		}
	}
	return sum * abroadSaves / 100
}

// daysFor is what saying yes to a card would use up of the days that somebody abroad may spend in Britain.
func (p *Player) daysFor(card *Card) int {
	if p.livesAbroad() && (card.Kind == kindVisit || card.Kind == kindResidency) && card.Place != nil && card.Place.inBritain() {
		return visitDays
	}
	return 0
}

// suiteDays is what each payday in a hotel in Britain uses up, for somebody who lives abroad.
func (p *Player) suiteDays() int {
	if r := p.Residency; r != nil && p.livesAbroad() && r.Place.inBritain() {
		return visitDays
	}
	return 0
}

// overstays reports whether a payday in a hotel in Britain, after this many days there, would be too many. A new year starts from none.
func (a *Abroad) overstays(days int) bool {
	if a.Year == 1 {
		days = 0
	}
	return days+visitDays > a.Limit
}

// mustCheckOut reports whether staying on until the next payday would have somebody live in Britain again.
func (p *Player) mustCheckOut() bool {
	return p.suiteDays() > 0 && p.Taxes.Abroad.overstays(p.Taxes.Abroad.Days)
}

// spendDays counts a visit. Too many, and they lived in Britain after all.
func (g *Game) spendDays(p *Player, days int) {
	if days == 0 || !p.livesAbroad() {
		return
	}
	a := p.Taxes.Abroad
	if a.Days += days; a.Days > a.Limit {
		due := max(a.Due, a.ThisYear)
		g.endAbroad(p, due, content().advice.Abroad.Counted)
	}
	p.refresh()
}

// comeHome may cost what living there had saved. It waits for the start of a turn, so that no card on the table has a stale price.
func (g *Game) comeHome(p *Player) error {
	switch {
	case p.ID != g.state.TurnID || g.state.Phase != phaseRoll:
		return refuse("you can only do this on your own turn, before rolling")
	case !p.livesAbroad():
		return refuse("you live here already")
	}
	due, c := p.Taxes.Abroad.Due, content().advice.Abroad
	w := c.Home
	if due > 0 {
		w.Body = c.HomeDue
	}
	g.endAbroad(p, due, w)
	p.refresh()
	return nil
}

func taxDue(due int) *Figures {
	if due == 0 {
		return nil
	}
	return &Figures{Tax: due}
}

// endAbroad has somebody count as living in Britain again, and pay what they owe for it.
func (g *Game) endAbroad(p *Player, due int, w moment) {
	p.Taxes.Abroad = nil
	g.outerNews(p, w, marks{"", taxDue(due)}, "{tax}", pounds(due))
	g.log(p.ID, fmt.Sprintf("%s lives in Britain again, as far as the Ministry is concerned.", p.Name))
	if due > 0 {
		g.payMinistry(p, due)
	}
	g.tell(Happening{Kind: saysCameHome, PlayerID: p.ID, Amount: due})
}

// monthAbroad is another payday there. Gains made in the first few are owed by anybody who comes home before those are up.
func (g *Game) monthAbroad(p *Player) {
	t := p.taxes()
	if t.Abroad == nil {
		return
	}
	a := t.Abroad
	if a.Left = max(0, a.Left-1); a.Left == 0 {
		a.Due = 0
	}
	if t.paydays%taxYear == 0 {
		a.Days, a.ThisYear = 0, 0
	}
	g.spendDays(p, p.suiteDays())
}

// movingAsked tells whether the press have yet to ask about a move abroad.
func (p *Player) movingAsked() bool { return p.Taxes != nil && p.Taxes.press && p.Fame != nil }

// askAboutMoving is the one question from the press, the next time that nothing else is asked.
func (g *Game) askAboutMoving(p *Player) bool {
	if !p.movingAsked() {
		return false
	}
	p.Taxes.press = false
	s := content().advice.Abroad.Press
	g.question(p, s, pick(g, s.Versions), nil)
	return true
}

// abroadBody fills the gaps in the offer.
func abroadBody(p *Player, text string) string {
	move, each := abroadPrice(p)
	return strings.NewReplacer("{fee}", pounds(move), "{costs}", pounds(each), "{points}", fmt.Sprint(-abroadPoints)).Replace(text)
}
