package game

import (
	"fmt"
	"math"
	"slices"
)

const (
	coverMonths = 6 // two laps, so nobody gains by buying just before a space they fear
	quotePos    = 8 // the payday where a broker is waiting, once a lap
	maxPast     = 3

	// customers is how many earlier buyers a quote reports on: enough to be a fair guide, too few to be exact.
	customers = 100

	planIncome   = "income"
	planBusiness = "business"
	planHome     = "home"

	// landingChance is how often one die, thrown again and again, stops on any one space each time round.
	landingChance = 1 / 3.5
)

// plan is a kind of cover an insurer sells. Covers holds the titles of the bills or company events it pays for, or "redundancy".
type plan struct {
	ID            string   `json:"id"`
	Kind          string   `json:"kind"`
	Name          string   `json:"name"`
	About         string   `json:"about"`
	Print         string   `json:"print"`
	For           string   `json:"for"` // fits before "could cost you"
	Covers        []string `json:"covers"`
	Excess        int      `json:"excess"`        // in pounds
	ExcessPercent int      `json:"excessPercent"` // of the biggest loss it covers
	Share         int      `json:"share"`         // the most it pays, as a percentage of that loss
	Low           int      `json:"low"`           // what it charges, as a percentage of what it expects to pay out
	High          int      `json:"high"`
}

func (l *library) plan(id string) plan {
	i := slices.IndexFunc(l.insurance, func(pl plan) bool { return pl.ID == id })
	return l.insurance[i]
}

// hazard is one way a landing could cost this player money.
type hazard struct {
	chance float64
	loss   int
}

func (p *Player) businesses() []Holding {
	return slices.DeleteFunc(slices.Clone(p.Holdings), func(h Holding) bool { return h.Kind != kindBusiness })
}

// hazards lists what a plan would cover this player for, and how many spaces on the board can cause it.
func (g *Game) hazards(p *Player, pl plan) (found []hazard, spaces int) {
	c := content()
	switch pl.Kind {
	case planIncome:
		return p.jobHazards(), 1
	case planBusiness:
		due, rising := p.nextInBusiness()
		for _, h := range due {
			events := slices.DeleteFunc(slices.Clone(c.company), func(e companyEvent) bool { return e.Stage != h.Stage })
			chance := chanceOfNews(events, rising) / float64(len(due))
			for _, e := range events {
				if e.Effect == effectCost && slices.Contains(pl.Covers, e.Title) {
					found = append(found, hazard{chance, tens(h.Price * e.Percent / 100)})
				}
			}
		}
		return found, 3
	}
	bills := billsFor(p)
	for _, b := range bills {
		if slices.Contains(pl.Covers, b.Title) {
			due, _ := g.billCost(b.Cost)
			found = append(found, hazard{1 / float64(len(bills)), due})
		}
	}
	return found, 3
}

// jobHazards is what losing a job would cost on each of the two laps that cover lasts, and how likely each cost is. Soon after the last
// time it is only half. A quote comes at one payday and its cover begins at the next, and losing a job on the first lap halves the second.
func (p *Player) jobHazards() []hazard {
	half := landingChance
	if p.shaken > shakenPaydays-3 {
		half = 1
	}
	if p.shaken > 1 {
		half++
	}
	half /= 2
	cost := p.redundancyCost()
	return slices.DeleteFunc([]hazard{{1 - half, cost}, {half, cost / 2}}, func(h hazard) bool { return h.chance == 0 })
}

func payout(loss, excess, limit int) int { return min(limit, max(0, loss-excess)) }

// price works out a quote for this player, or none if the plan could never pay them anything.
func (g *Game) price(p *Player, pl plan) *Quote {
	hazards, spaces := g.hazards(p, pl)
	worst := 0
	for _, h := range hazards {
		worst = max(worst, h.loss)
	}
	q := &Quote{Plan: pl.ID, Name: pl.Name, About: pl.About, Print: pl.Print, For: pl.For, Months: coverMonths, Loss: worst, Customers: customers}
	q.Excess = pl.Excess + tens(worst*pl.ExcessPercent/100)
	q.Limit = min(worst-q.Excess, tens(worst*pl.Share/100))
	if q.Limit <= 0 {
		return nil
	}
	chance, average := 0.0, 0.0
	for _, h := range hazards {
		if paid := payout(h.loss, q.Excess, q.Limit); paid > 0 {
			chance += h.chance
			average += h.chance * float64(paid)
		}
	}
	passes := spaces * coverMonths / 3 // three paydays to a lap
	due := float64(passes) * landingChance * average * float64(g.between(pl.Low, pl.High)) / 100
	q.Premium = max(5, int(math.Ceil(due/coverMonths/5))*5)
	q.Typical = max(10, tens(int(average/chance)))
	for range customers * passes {
		if g.rng.Float64() < landingChance*chance {
			q.Claims++
		}
	}
	return q
}

// offerCover has a broker quote for something the player is not already covered for.
func (g *Game) offerCover(p *Player) {
	p.Insurance.Quote = nil
	for range g.decks.plans.items {
		pl := g.decks.plans.draw()
		if slices.ContainsFunc(p.Insurance.Policies, func(c Policy) bool { return content().plan(c.Plan).Kind == pl.Kind }) {
			continue
		}
		if q := g.price(p, pl); q != nil {
			p.Insurance.Quote = q
			return
		}
	}
}

func (g *Game) policyFrom(p *Player, q *Quote) Policy {
	return Policy{
		ID: g.ownID(p, "policy"), Plan: q.Plan, Name: q.Name, Print: q.Print,
		Premium: q.Premium, Excess: q.Excess, Limit: q.Limit, Months: coverMonths, Left: coverMonths,
	}
}

func (g *Game) insure(p *Player) error {
	q := p.Insurance.Quote
	switch {
	case g.state.Phase != phaseRoll:
		return refuse("you can only take out cover on your own turn, before rolling")
	case p.Ring != ringInner || q == nil:
		return refuse("nobody is offering you cover")
	case p.Finances.Cashflow < q.Premium:
		return refuse("that premium would leave you losing money every month")
	}
	p.Insurance.Policies = append(p.Insurance.Policies, g.policyFrom(p, q))
	p.Insurance.Quote = nil
	p.refresh()
	g.logPrivately(p, fmt.Sprintf("%s took out %s for %s a month.", p.Name, q.Name, pounds(q.Premium)), "")
	return nil
}

// settle pays every premium still to come in one go. The cover carries on, and the monthly cost stops.
func (g *Game) settle(p *Player, policyID string) error {
	if p.ID != g.state.TurnID || g.state.Phase == phaseChoose {
		return refuse("you can only pay your premiums early on your own turn, before rolling or with a card in front of you")
	}
	i := slices.IndexFunc(p.Insurance.Policies, func(c Policy) bool { return c.ID == policyID })
	if i < 0 {
		return refuse("you do not have that cover")
	}
	c := &p.Insurance.Policies[i]
	due := c.Premium * c.Left
	switch {
	case due == 0:
		return refuse("there is nothing left to pay on that cover")
	case due > p.Cash:
		return refuse("you do not have enough cash")
	}
	p.pay(-due, "Premiums on "+c.Name)
	c.Paid += due
	c.Left = 0
	p.refresh()
	g.logPrivately(p, fmt.Sprintf("%s paid %s to finish the premiums on %s.", p.Name, pounds(due), c.Name), "")
	return nil
}

// passOnQuote follows a quote the player rolled away from as if they had taken it, so they can hear how that turned out.
func (g *Game) passOnQuote(p *Player) {
	if q := p.Insurance.Quote; q != nil {
		g.declined[p.ID] = append(g.declined[p.ID], g.policyFrom(p, q))
		p.Insurance.Quote = nil
	}
}

// premiums is what a player's cover adds to their monthly expenses.
func (p *Player) premiums() int {
	total := 0
	for _, c := range p.Insurance.Policies {
		if c.Left > 0 {
			total += c.Premium
		}
	}
	return total
}

// monthOfCover starts or ends cover as a payday comes round, and returns that payday's figures with the premiums taken out.
func (g *Game) monthOfCover(p *Player) Finances {
	working := len(p.businesses()) > 0
	turn := func(list []Policy, taken bool) []Policy {
		for i := range list {
			if list[i].Live {
				list[i].Months--
			}
		}
		return slices.DeleteFunc(list, func(c Policy) bool {
			over := c.Months == 0 || (content().plan(c.Plan).Kind == planBusiness && !working)
			if over {
				g.remember(p, c, taken)
			}
			return over
		})
	}
	p.Insurance.Policies = turn(p.Insurance.Policies, true)
	g.declined[p.ID] = turn(g.declined[p.ID], false)
	p.refresh()
	month := p.Finances
	for _, c := range p.Insurance.Policies {
		p.deeds.covered(content().plan(c.Plan).Kind)
	}
	for _, list := range [][]Policy{p.Insurance.Policies, g.declined[p.ID]} {
		for i := range list {
			c := &list[i]
			c.Live = true
			if c.Left > 0 {
				c.Left--
				c.Paid += c.Premium
			}
		}
	}
	p.refresh()
	if p.Pos == quotePos {
		g.offerCover(p)
	}
	return month
}

// remember keeps the sums on cover that has ended, for hindsight.
func (g *Game) remember(p *Player, c Policy, taken bool) {
	if c.Paid == 0 {
		return
	}
	past := &p.Insurance.Past
	*past = append(*past, PastCover{ID: c.ID, Name: c.Name, For: content().plan(c.Plan).For, Taken: taken, Paid: c.Paid, Claimed: c.Claimed, Turn: g.state.TurnNo})
	if extra := len(*past) - maxPast; extra > 0 {
		*past = slices.Delete(*past, 0, extra)
	}
	if taken {
		g.logPrivately(p, fmt.Sprintf("%s's cover from %s has ended: %s in premiums, %s in claims.", p.Name, c.Name, pounds(c.Paid), pounds(c.Claimed)), "")
	}
}

// claim pays out on any cover for this loss before the player has to find the money, and returns what was paid.
func (g *Game) claim(p *Player, cause string, loss int) int {
	total := 0
	for i, list := range [][]Policy{p.Insurance.Policies, g.declined[p.ID]} {
		for j := range list {
			c := &list[j]
			paid := payout(loss, c.Excess, c.Limit)
			if !c.Live || paid == 0 || !slices.Contains(content().plan(c.Plan).Covers, cause) {
				continue
			}
			c.Claimed += paid
			if i == 0 {
				total += paid
				p.payToward(paid, "Claim on "+c.Name, moneyCover)
				g.logPrivately(p, fmt.Sprintf("%s paid %s %s.", c.Name, p.Name, pounds(paid)), "")
			}
		}
	}
	return total
}

// paidUpCover is whether a player has live cover on a home or a business, which goes on protecting them in The Good Life.
func (p *Player) paidUpCover() bool {
	return slices.ContainsFunc(p.Insurance.Policies, func(c Policy) bool {
		kind := content().plan(c.Plan).Kind
		return c.Live && (kind == planHome || kind == planBusiness)
	})
}

// endCover stops all of a player's cover at once, on a fresh start or on leaving The Grind. Nothing more is owed.
func (g *Game) endCover(p *Player) {
	for _, c := range p.Insurance.Policies {
		g.remember(p, c, true)
	}
	p.Insurance.Policies, p.Insurance.Quote = []Policy{}, nil
	delete(g.declined, p.ID)
}
