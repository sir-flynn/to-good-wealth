package game

import (
	"fmt"
	"slices"
)

const (
	listingsOpen = 3
	maxEndings   = 3
	minReports   = 4 // a company publishes this many, or up to maxExtraReports more, before its story ends
	extraReports = 4

	endingBoom   = "boom"
	endingBuyout = "buyout"
	endingBust   = "bust"

	bossesSelling = -1
	bossesBuying  = 1
)

// outlook is what nobody at the table may see: the wire only ever carries reports, which hint at it.
type outlook struct {
	sound bool
	left  int // reports still to come
	sales map[string]*Stake
}

type listed struct {
	ID    string `json:"id"`
	Name  string `json:"name"`
	About string `json:"about"`
}

func (c listed) name() string { return c.Name }

type ending struct {
	Kind  string `json:"kind"`
	Title string `json:"title"`
	Body  string `json:"body"`
}

type investorContent struct {
	Companies []listed `json:"companies"`
	Cheerful  []moment `json:"cheerful"`
	Gloomy    []moment `json:"gloomy"`
	Endings   []ending `json:"endings"`
}

type investorDecks struct {
	companies *deck[listed]
	cheerful  *deck[moment]
	gloomy    *deck[moment]
	endings   map[string]*deck[ending]
}

func (g *Game) openMarket() {
	c := content().investor
	g.investor = investorDecks{
		companies: freshDeck(g, c.Companies, listed.name), cheerful: newDeck(c.Cheerful, g.rng), gloomy: newDeck(c.Gloomy, g.rng),
		endings: map[string]*deck[ending]{},
	}
	for _, kind := range []string{endingBoom, endingBuyout, endingBust} {
		only := slices.DeleteFunc(slices.Clone(c.Endings), func(e ending) bool { return e.Kind != kind })
		g.investor.endings[kind] = newDeck(only, g.rng)
	}
	g.state.Companies, g.outlooks, g.round = []Listing{}, nil, 0
	for i := range listingsOpen {
		l, o := g.newListing()
		o.left -= i // so the first ending comes early, and they do not all come at once
		g.state.Companies, g.outlooks = append(g.state.Companies, l), append(g.outlooks, o)
	}
}

func (g *Game) newListing() (Listing, outlook) {
	c := g.investor.companies.draw()
	for slices.ContainsFunc(g.state.Companies, func(l Listing) bool { return l.ID == c.ID }) {
		c = g.investor.companies.draw()
	}
	g.lately.note(c.name())
	l := Listing{ID: c.ID, Name: c.Name, About: c.About, Price: 12 + g.rng.IntN(29), Reports: []Report{}}
	o := outlook{sound: g.chance(50), left: minReports + g.rng.IntN(extraReports), sales: map[string]*Stake{}}
	g.report(&l, &o)
	return l, o
}

func (g *Game) chance(percent int) bool { return g.rng.IntN(100) < percent }

func (g *Game) between(low, high int) int { return low + g.rng.IntN(high-low+1) }

// report publishes the next one. The headline moves the price and says little about the company. The figures say more, but each
// is wrong about a third of the time, so they are worth weighing up over several reports.
func (g *Game) report(l *Listing, o *outlook) {
	telling := func() bool { return o.sound == g.chance(68) }
	r := Report{Sales: g.between(-15, 3), Runway: g.between(2, 7), Bosses: bossesSelling}
	if telling() {
		r.Sales = g.between(6, 30)
	}
	if telling() {
		r.Runway = g.between(10, 24)
	}
	switch {
	case g.chance(35):
		r.Bosses = 0
	case telling():
		r.Bosses = bossesBuying
	}
	cheerful := g.chance(40)
	if o.sound {
		cheerful = g.chance(60)
	}
	news, move := g.investor.gloomy, g.between(-25, -5)
	if cheerful {
		news, move = g.investor.cheerful, g.between(8, 30)
	}
	m := news.draw()
	r.Title, r.Body = m.Title, m.Body
	if len(l.Reports) > 0 {
		l.Price = max(1, l.Price*(100+move)/100)
	}
	r.Price = l.Price
	l.Reports = append(l.Reports, r)
	o.left--
}

// outcome decides how the story ends. A sound company can still fail and a shaky one can still fly.
func (g *Game) outcome(l *Listing, o *outlook) (kind string, price int) {
	boom, bust := 15, 60
	if o.sound {
		boom, bust = 55, 15
	}
	switch n := g.rng.IntN(100); {
	case n < boom:
		return endingBoom, l.Price * g.between(200, 300) / 100
	case n < boom+bust:
		return endingBust, 0
	}
	return endingBuyout, l.Price * g.between(105, 140) / 100
}

// publish brings news of one company each time round the table.
func (g *Game) publish() {
	i := g.round % len(g.state.Companies)
	g.round++
	l, o := &g.state.Companies[i], &g.outlooks[i]
	if o.left <= 0 {
		g.endListing(i)
		return
	}
	g.report(l, o)
	for _, p := range g.state.Players {
		if h := p.stakeIn(l.ID); h != nil {
			h.Worth = l.Price
			p.refresh()
		}
	}
	g.log("", fmt.Sprintf("Investor report from %s: %s. Shares are now %s.", l.Name, l.Reports[len(l.Reports)-1].Title, pounds(l.Price)))
}

// endListing settles up with everyone who held on, records what those who sold missed or dodged, and lists a new company.
func (g *Game) endListing(i int) {
	l, o := g.state.Companies[i], g.outlooks[i]
	kind, price := g.outcome(&l, &o)
	e := g.investor.endings[kind].draw()
	if kind == endingBust {
		g.log("", fmt.Sprintf("%s has gone bust. Its shares are worth nothing.", l.Name))
	} else {
		g.log("", fmt.Sprintf("%s has been bought for %s a share.", l.Name, pounds(price)))
	}
	end := Ending{ID: fmt.Sprintf("ending-%d", g.nextID()), Name: l.Name, Kind: kind, Title: e.Title, Body: e.Body, Price: price, Turn: g.state.TurnNo, Stakes: []Stake{}}
	for _, p := range g.state.Players {
		stake := Stake{PlayerID: p.ID}
		if sold := o.sales[p.ID]; sold != nil {
			stake = *sold
		}
		if h := p.stakeIn(l.ID); h != nil {
			held := h.ID
			stake.Kept, stake.Paid = h.Qty, h.cost()
			p.pay(price*h.Qty, l.Name+" was bought")
			tax := g.takeGains(p, h, price*h.Qty, h.counted(), price*h.Qty)
			p.dropStake(l.ID)
			g.tell(Happening{Kind: saysSharesEnded, PlayerID: p.ID, HoldingID: held, Amount: price * stake.Kept, Result: kind})
			if price > 0 {
				g.log(p.ID, fmt.Sprintf("%s held on to %s and received %s%s.", p.Name, l.Name, pounds(price*stake.Kept), lessTax(tax)))
			} else {
				g.log(p.ID, fmt.Sprintf("%s held on to %s and lost %s.", p.Name, l.Name, pounds(stake.Paid)))
			}
		}
		if stake.Kept > 0 || stake.Sold > 0 {
			end.Stakes = append(end.Stakes, stake)
		}
	}
	g.state.Endings = append(g.state.Endings, end)
	if extra := len(g.state.Endings) - maxEndings; extra > 0 {
		g.state.Endings = slices.Delete(g.state.Endings, 0, extra)
	}
	g.state.Companies[i], g.outlooks[i] = g.newListing()
	g.log("", fmt.Sprintf("%s is now open to investors at %s a share.", g.state.Companies[i].Name, pounds(g.state.Companies[i].Price)))
}

func (p *Player) stakeIn(companyID string) *Holding {
	i := slices.IndexFunc(p.Holdings, func(h Holding) bool { return h.Kind == kindShares && h.Class == companyID })
	if i < 0 {
		return nil
	}
	return &p.Holdings[i]
}

func (p *Player) dropStake(companyID string) {
	p.Holdings = slices.DeleteFunc(p.Holdings, func(h Holding) bool { return h.Kind == kindShares && h.Class == companyID })
	p.refresh()
}

// tradable finds a company the player may deal in now: on their own turn, before rolling.
func (g *Game) tradable(p *Player, companyID string) (int, error) {
	i := slices.IndexFunc(g.state.Companies, func(l Listing) bool { return l.ID == companyID })
	switch {
	case g.state.Phase != phaseRoll:
		return 0, refuse("you can only trade on your own turn, before rolling")
	case i < 0:
		return 0, refuse("that company is no longer listed")
	}
	return i, nil
}

func (g *Game) invest(p *Player, companyID string, qty int) error {
	i, err := g.tradable(p, companyID)
	if err != nil {
		return err
	}
	l := g.state.Companies[i]
	if p.Ring == ringOuter && qty > p.shareRoom(&l) {
		return refuse("in The Good Life you can hold up to one payday's worth of each company: %s", pounds(p.OuterIncome))
	}
	if err := g.buyShares(p, &Card{Class: l.ID, Title: l.Name, Price: l.Price}, qty); err != nil {
		return err
	}
	p.stakeIn(l.ID).Worth = l.Price
	p.refresh()
	p.deeds.risks++
	if !slices.Contains(p.deeds.backed, l.ID) {
		p.deeds.backed = append(p.deeds.backed, l.ID)
	}
	return nil
}

// shareRoom is how many more shares in a company somebody in The Good Life may buy. Without a limit, a player with millions could do nothing
// better than read reports.
func (p *Player) shareRoom(l *Listing) int {
	held := 0
	if h := p.stakeIn(l.ID); h != nil {
		held = h.Qty
	}
	return max(0, p.OuterIncome/l.Price-held)
}

func (g *Game) divest(p *Player, companyID string, qty int) error {
	i, err := g.tradable(p, companyID)
	if err != nil {
		return err
	}
	h := p.stakeIn(companyID)
	if h == nil {
		return refuse("you do not own any of those shares")
	}
	if qty <= 0 || qty > h.Qty {
		return refuse("you can sell between 1 and %d", h.Qty)
	}
	g.sellStake(p, i, qty)
	return nil
}

func (g *Game) sellStake(p *Player, i, qty int) {
	l, h := g.state.Companies[i], p.stakeIn(g.state.Companies[i].ID)
	paid := l.Price * qty
	sold := g.outlooks[i].sales[p.ID]
	if sold == nil {
		sold = &Stake{PlayerID: p.ID}
		g.outlooks[i].sales[p.ID] = sold
	}
	sold.Sold += qty
	sold.Takings += paid
	p.pay(paid, "Sold shares in "+l.Name)
	tax := g.takeGains(p, h, paid, h.countedFor(qty), paid)
	if h.letGo(qty); h.Qty == 0 {
		p.dropStake(l.ID)
	}
	p.refresh()
	g.log(p.ID, fmt.Sprintf("%s sold %d shares in %s for %s%s.", p.Name, qty, l.Name, pounds(paid), lessTax(tax)))
}
