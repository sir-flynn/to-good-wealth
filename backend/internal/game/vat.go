package game

import (
	"fmt"
	"slices"
	"strings"
)

// VAT is about what a business takes in, not what it keeps. The person registers, so everything one player trades in counts together. All
// of this is in The Grind: out in The Good Life every business is big enough to have registered long ago.
//
// Every figure from the real rules is in content/tax_facts.json. What VAT does to a business here is simplified: a business that sells to
// the public pays its owner about a sixth less, which is what 20% added on comes to once customers will pay no more than before.

const (
	vatEarly = 60_000 // a year taken in, from which there is something to decide
	vatNear  = 80_000

	leastTakings = 30 // percent of what a business is worth, for one that keeps hardly anything of what it takes in

	// What VAT takes of what a business pays its owner, in percent.
	vatFromPublic  = 17
	vatIfPricesUp  = 8 // where prices went up a little beforehand
	vatIfWon       = 5 // where half the customers are businesses by then
	vatFromTrade   = 2 // the paperwork, since other businesses claim the VAT back
	vatChosenEarly = 7 // points less for whoever picked their own day, and warned everybody

	pricesUpCosts = 4  // percent of what a business pays, in customers who leave
	winningCosts  = 50 // percent of a month of what those that sell to the public pay
	slowPercent   = 10
	slowPaydays   = 2
	smallPaydays  = 6
	squeezeChance = 25 // percent of the news about something they own, until it has come
	reclaimed     = 1  // percent of what the businesses cost, for the VAT on what was bought and is still there

	splitCost     = 400
	splitFound    = 75 // percent
	splitFoundMin = 2  // paydays
	splitFoundMax = 5

	customersPublic   = "public"
	customersBusiness = "business"
	customersZero     = "zero"

	askEarly = "early"
	askNear  = "near"
	askDue   = "due"
	squeeze  = "squeeze"

	vatLeave    = 2 // the last answer to the first two questions
	vatRegister = 0
	vatDrawer   = 1
	vatSplit    = 2
)

type vatQuestion struct {
	Title   string   `json:"title"`
	Body    string   `json:"body"`
	Aside   string   `json:"aside"` // what somebody else says about it, which is no part of the letter
	Answers []string `json:"answers"`
	Notes   []string `json:"notes"` // what each would mean, in a few words
	Results []string `json:"results"`
}

type vatContent struct {
	Trades map[string]struct { // by class
		Keeps     int    `json:"keeps"` // percent of what it takes in
		Customers string `json:"customers"`
	} `json:"trades"`
	Named     map[string]string      `json:"named"` // customers of one business that are not those of its class
	Questions map[string]vatQuestion `json:"questions"`
	Zero      moment                 `json:"zero"`
	Collected moment                 `json:"collected"`
	Found     moment                 `json:"found"`
	Righted   moment                 `json:"righted"`
	InTime    string                 `json:"rightedInTime"`
	Leaving   map[string]string      `json:"leaving"`
	Hidden    string                 `json:"hidden"` // what a split is called among the things nobody has told the Ministry
	Squeeze   repair                 `json:"squeeze"`
}

// till is what the engine remembers about a player's VAT. Nothing they can see says whether a business split on paper will be found out.
type till struct {
	registered bool
	asked      []string
	prices     bool
	won        bool // business customers
	early      bool
	slow       int // paydays of the slow spell to go
	small      int // paydays of staying small to go
	late       *LateVAT
	split      bool
	foundIn    int // paydays, or 0 for never
	owed       int // since the split
	news       *TaxNews
	squeezed   bool // has had the one cash squeeze there is, in The Good Life
}

// trades is whether what a business takes in is its owner's. One on the stock market is a company of its own, and registers for itself.
func (h *Holding) trades() bool { return h.Kind == kindBusiness && h.Stage != stageListed }

func customersOf(class, name string) string {
	if special := content().vat.Named[name]; special != "" {
		return special
	}
	if t, ok := content().vat.Trades[class]; ok {
		return t.Customers
	}
	return customersPublic
}

// takings is what a business takes in a year, from what it pays its owner a month. A cafe takes a lot and keeps little of it.
func takings(class string, monthly, worth int) int {
	keeps := content().vat.Trades[class].Keeps
	if keeps == 0 {
		keeps = 50
	}
	return max(monthly*12*100/keeps, worth*leastTakings/100) / 100 * 100
}

func (h *Holding) takings() int { return takings(h.Class, h.beforeVAT(), h.value()) }

// beforeVAT is what a business would pay its owner if there were no VAT.
func (h *Holding) beforeVAT() int { return h.Cashflow * 100 / (100 - h.vat) }

// vatOn is the percentage that VAT takes of what a business pays, for one with these customers.
func (t *till) vatOn(customers string) int {
	takes := map[string]int{customersPublic: vatFromPublic, customersBusiness: vatFromTrade}[customers]
	if customers != customersPublic {
		return takes
	}
	if t.prices {
		takes = vatIfPricesUp
	}
	if t.won {
		takes = vatIfWon
	}
	if t.early {
		takes -= vatChosenEarly
	}
	return max(takes, vatFromTrade)
}

// vatTakes is what VAT takes of everything a player trades in, each month, by the ways they have prepared.
func (p *Player) vatTakes(t till) int {
	total := 0
	for i := range p.Holdings {
		if h := &p.Holdings[i]; h.trades() {
			total += max(0, h.beforeVAT()) * t.vatOn(customersOf(h.Class, h.Name)) / 100
		}
	}
	return total
}

// vatMissed is a month of VAT that nobody charged. Yesterday's customers cannot be asked for it, so no preparing helps.
func (p *Player) vatMissed() int { return p.vatTakes(till{}) }

// vatInTill is what comes in each payday that was never theirs. It is real money until somebody asks for it, so it can cover a short
// payday, but it is no income: it gets nobody out of The Grind, and no income tax is due on it.
func (p *Player) vatInTill() int {
	if !p.till.unpaid() {
		return 0
	}
	return p.vatMissed()
}

// paidByPublic is what those of a player's businesses pay that sell to the public.
func (p *Player) paidByPublic() int {
	total := 0
	for i := range p.Holdings {
		if h := &p.Holdings[i]; h.trades() && customersOf(h.Class, h.Name) == customersPublic {
			total += max(0, h.beforeVAT())
		}
	}
	return total
}

// refreshVAT works out what its player may see of it. A business that joins the others of somebody registered charges VAT from the start.
func (p *Player) refreshVAT() {
	v := &VAT{Line: content().taxFacts.VATLine.Value, Trades: []Trade{}, Registered: p.till.registered, Small: p.till.small, Split: p.till.split, Late: p.till.late, InTill: p.vatInTill(), News: p.till.news}
	for i := range p.Holdings {
		h := &p.Holdings[i]
		if !h.trades() {
			continue
		}
		customers := customersOf(h.Class, h.Name)
		if p.till.registered && h.vat == 0 && h.Cashflow > 0 {
			h.vat = p.till.vatOn(customers)
			h.Cashflow -= h.Cashflow * h.vat / 100
		}
		v.Turnover += h.takings()
		v.Trades = append(v.Trades, Trade{HoldingID: h.ID, Turnover: h.takings(), Customers: customers})
	}
	p.VAT = v
	if len(v.Trades) == 0 && !v.Registered && v.Late == nil && !v.Split && v.News == nil {
		p.VAT = nil
	}
}

// tradeOn says what a card would do to a player's turnover: a business to buy, or one of theirs that could grow.
func (p *Player) tradeOn(card *Card) *Trade {
	if p.Ring != ringInner || p.VAT == nil && card.Kind != kindBusiness {
		return nil
	}
	total := 0
	if p.VAT != nil {
		total = p.VAT.Turnover
	}
	switch {
	case card.Kind == kindBusiness:
		t := &Trade{Turnover: takings(card.Class, card.Cashflow, card.Worth), Customers: customersOf(card.Class, card.Title)}
		t.Total = total + t.Turnover
		switch pays := max(0, card.Cashflow); {
		case p.till.registered:
			t.Takes = pays * p.till.vatOn(t.Customers) / 100
		case p.till.unpaid():
			t.Takes = pays * (&till{}).vatOn(t.Customers) / 100 // as in vatMissed
		}
		return t
	case card.Kind == kindCompany && card.Effect == effectGrow:
		h := p.holding(card.HoldingID)
		more := h.takings() * growIncomeExtra / 100
		t := &Trade{Turnover: h.takings() + more, Total: total + more, Customers: customersOf(h.Class, h.Name)}
		if p.till.unpaid() { // for somebody registered, what the card adds is already after VAT
			t.Takes = card.Cashflow * (&till{}).vatOn(t.Customers) / 100
		}
		return t
	}
	return nil
}

// quietPost is whether somebody can be asked something new: not soon after anything else from the Ministry, nor just before a return.
func (g *Game) quietPost(p *Player) bool {
	m := p.Ministry
	return m != nil && m.Late == nil && m.Due == 0 && m.DueIn > 2 && g.turnsSince(p.post.last) >= letterRests
}

// askAboutVAT puts a question about VAT on the table once the card a player landed on is done, so that it never costs them an opportunity.
// It reports false if there is nothing to ask.
func (g *Game) askAboutVAT(p *Player) bool {
	if p == nil || p.Ring != ringInner || p.VAT == nil || !g.quietPost(p) {
		return false
	}
	v, t := p.VAT, &p.till
	if v.Registered || v.Split || v.Late != nil {
		return false
	}
	switch near := slices.Contains(t.asked, askNear); {
	case v.Turnover > v.Line && p.vatMissed() == 0: // nothing they sell has any VAT on it
		p.post.last = g.turnsTaken()
		back := g.registerVAT(p)
		g.vatNews(p, content().vat.Zero, marks{}, "{back}", pounds(back))
		p.refresh()
		return false
	case v.Turnover > v.Line:
		g.showVAT(p, askDue)
	case t.small > 0 || near:
		return false
	case v.Turnover >= vatNear:
		g.showVAT(p, askNear)
	case v.Turnover >= vatEarly && p.paidByPublic() > 0 && !slices.Contains(t.asked, askEarly):
		g.showVAT(p, askEarly)
	default:
		return false
	}
	return true
}

func (g *Game) showVAT(p *Player, ask string) {
	q, t := content().vat.Questions[ask], &p.till
	t.asked = append(slices.DeleteFunc(t.asked, func(a string) bool { return a == ask }), ask)
	p.post.last = g.turnsTaken()
	prices, won, early := *t, *t, *t
	prices.prices, won.won, early.early = true, true, true
	costs := []int{0, 0, 0}
	then := *t
	switch ask {
	case askEarly:
		costs[1] = tens(p.paidByPublic() * winningCosts / 100)
	case askNear:
		then = early
	case askDue:
		costs[vatSplit] = splitCost
	}
	fill := strings.NewReplacer(
		"{turnover}", pounds(p.VAT.Turnover), "{line}", pounds(p.VAT.Line),
		"{takes}", pounds(p.vatTakes(then)), "{raised}", pounds(p.vatTakes(prices)), "{won}", pounds(p.vatTakes(won)),
		"{leave}", pounds(p.paidByPublic()*pricesUpCosts/100), "{win}", pounds(costs[1]), "{split}", pounds(splitCost),
		"{back}", pounds(p.reclaim()), "{missed}", pounds(p.vatMissed()), "{paydays}", fmt.Sprint(smallPaydays),
	)
	notes := []string{}
	for _, n := range q.Notes {
		notes = append(notes, fill.Replace(n))
	}
	g.show(p, Card{Kind: kindTax, From: fromMinistry, Title: q.Title, Body: fill.Replace(q.Body), Aside: q.Aside, VAT: ask, Tax: &Mending{Answers: q.Answers, Costs: costs, Notes: notes}})
}

// settleVAT carries out an answer about VAT. Chosen is what the player pressed, or -1.
func (g *Game) settleVAT(p *Player, chosen, does int) {
	card, t := g.state.Card, &p.till
	paid := card.Tax.Costs[does]
	text := content().vat.Questions[card.VAT].Results[does]
	card.Taken = true
	p.pay(-paid, card.Title)
	switch {
	case card.VAT == askDue && does == vatRegister, card.VAT == askNear && does == 0:
		t.early = card.VAT == askNear
		text = strings.ReplaceAll(text, "{back}", pounds(g.registerVAT(p)))
	case card.VAT == askDue && does == vatDrawer:
		card.Stamp = stampLate
		t.late = &LateVAT{Left: latePaydays}
		g.missVAT(p)
		g.tell(Happening{Kind: saysTaxLate, PlayerID: p.ID})
	case card.VAT == askDue:
		t.split, t.owed, t.foundIn = true, 0, 0
		if g.chance(splitFound) {
			t.foundIn = g.between(splitFoundMin, splitFoundMax)
		}
	case does == vatLeave:
	case card.VAT == askNear:
		t.small = smallPaydays
	case does == 0:
		t.prices = true
		for i := range p.Holdings {
			if h := &p.Holdings[i]; h.trades() && h.Cashflow > 0 && customersOf(h.Class, h.Name) == customersPublic {
				h.Cashflow -= h.Cashflow * pricesUpCosts / 100
			}
		}
	default:
		t.won, t.slow = true, slowPaydays
	}
	card.Tax.Outcome = &MendingOutcome{Chosen: chosen, Result: "kept", Text: text, Paid: paid}
	p.refresh()
	g.freshStartIfSunk(p)
}

// reclaim is the VAT on what the businesses bought before, and still have.
func (p *Player) reclaim() int {
	cost := 0
	for i := range p.Holdings {
		if h := &p.Holdings[i]; h.trades() {
			cost += h.Price
		}
	}
	return tens(cost * reclaimed / 100)
}

// registerVAT puts a player on the register, and returns what the Ministry sends back.
func (g *Game) registerVAT(p *Player) int {
	back := p.reclaim()
	p.till.registered, p.till.small, p.till.late, p.till.split = true, 0, nil, false
	p.pay(back, "VAT claimed back")
	p.refresh()
	g.logLetter(p, fmt.Sprintf("%s registered for VAT.", p.Name), "")
	g.tell(Happening{Kind: saysVATRegistered, PlayerID: p.ID})
	return back
}

// missVAT adds a month to what somebody owes who should have registered by now. While the Ministry has
// not asked, the penalty is the least there is for knowing and saying nothing.
func (g *Game) missVAT(p *Player) {
	l, month, facts := p.till.late, p.vatMissed(), content().taxFacts
	l.Owed += month
	l.Penalty = l.Owed * facts.VATTold.Value / 100
	l.Monthly = g.instalment(p.spread(max(0, l.Owed+l.Penalty-p.Ministry.Pot)))
	percent := facts.VATTold.Value
	if l.Left == 1 { // the next payday is the one when the Ministry asks
		percent = facts.VATKnew.Value
	}
	l.Next = month + (l.Owed+month)*percent/100 - l.Penalty
}

// monthOfVAT moves a player's VAT on by a payday, which has already brought in what is not theirs. See innerPayday.
func (g *Game) monthOfVAT(p *Player) {
	t, words := &p.till, content().vat
	if p.Ring != ringInner {
		return
	}
	if t.slow > 0 {
		t.slow--
		p.pay(-min(p.Cash, p.paidByPublic()*slowPercent/100), "A slow spell")
	}
	t.small = max(0, t.small-1)
	switch {
	case t.late != nil:
		if t.late.Left--; t.late.Left > 0 {
			g.missVAT(p)
			break
		}
		g.collectVAT(p, t.late.Owed+p.vatMissed(), content().taxFacts.VATKnew.Value, words.Collected)
	case t.split:
		t.owed += p.vatMissed()
		if t.foundIn == 1 {
			g.collectVAT(p, t.owed, content().taxFacts.VATHidden.Value, words.Found)
		}
		t.foundIn = max(0, t.foundIn-1)
	}
	p.refresh()
}

// collectVAT is the end of saying nothing: the VAT, a penalty, and a place on the register all the same.
func (g *Game) collectVAT(p *Player, owed, percent int, words moment) {
	penalty := owed * percent / 100
	p.till.registered, p.till.late, p.till.split, p.till.owed = true, nil, false, 0
	p.refresh()
	g.vatNews(p, words, marks{"", vatFigures(owed, penalty)}, "{owed}", pounds(owed), "{penalty}", pounds(penalty))
	g.payLateVAT(p, owed+penalty)
	g.logLetter(p, fmt.Sprintf("The Ministry of Brown Envelopes registered %s for VAT, and asked for %s.", p.Name, pounds(owed+penalty)), "")
	g.tell(Happening{Kind: saysVATRegistered, PlayerID: p.ID, Amount: owed + penalty})
}

func vatFigures(owed, penalty int) *Figures {
	return &Figures{VAT: owed, Penalty: penalty, Total: owed + penalty}
}

// payLateVAT takes all of it today or, from somebody who cannot, over time with the rest of their tax. It never pushes anybody under.
func (g *Game) payLateVAT(p *Player, owed int) {
	if p.canPay(owed) {
		p.payTax(owed)
		return
	}
	g.payOff(p, owed)
}

// registerLate puts it right before the Ministry asks, before any roll.
func (g *Game) registerLate(p *Player, how int) error {
	l := p.till.late
	switch {
	case g.state.Phase != phaseRoll:
		return refuse("you can register on your own turn, before rolling")
	case l == nil || p.Ministry == nil:
		return refuse("you have no VAT to put right")
	case how != returnPay && how != returnTime:
		return refuse("choose to pay it or to ask for time")
	}
	owed := l.owed()
	switch can := p.canPay(owed); {
	case how == returnPay && !can:
		return refuse("you do not have enough cash")
	case how == returnTime && can:
		return refuse("you can pay it all today, and the Ministry has noticed")
	}
	words, stamp := content().vat.Righted, stampPaid
	if how == returnTime {
		stamp = ""
		words.Body = content().vat.InTime
	}
	p.till.registered, p.till.late = true, nil
	p.post.last = g.turnsTaken()
	g.payLateVAT(p, owed)
	monthly := 0
	if plan := p.loan(taxLoanID); plan != nil {
		monthly = plan.Payment
	}
	g.vatNews(p, words, marks{stamp, vatFigures(l.Owed, l.Penalty)}, "{owed}", pounds(l.Owed), "{penalty}", pounds(l.Penalty), "{monthly}", pounds(monthly))
	p.refresh()
	g.logLetter(p, fmt.Sprintf("%s registered for VAT, a little late.", p.Name), "")
	g.tell(Happening{Kind: saysVATRegistered, PlayerID: p.ID, Amount: owed})
	return nil
}

// owed is what somebody owes who has said nothing. It is not told of a split, which nobody has asked about yet.
func (l *LateVAT) owed() int {
	if l == nil {
		return 0
	}
	return l.Owed + l.Penalty
}

// leaving is what becomes of a player's VAT as they leave The Grind.
type leaving struct {
	owed   int    // today
	hidden int    // which goes with them until they own up or it is found
	line   string // about it
}

// leaveVAT ends the story as a player leaves The Grind, before anything they own changes its scale. A business that should have been
// registered now is. What was only late is paid at the gate, and what was hidden by splitting stays hidden, like anything else out there.
func (p *Player) leaveVAT() (l leaving) {
	t := &p.till
	if t.unpaid() {
		// It went on for all the years at the gate.
		if t.split {
			l.hidden = max(t.owed, p.vatMissed()) * outerIncomeMultiple // or they could leave before a single payday
			if l.hidden > 0 {
				l.line = strings.ReplaceAll(content().vat.Leaving["split"], "{owed}", pounds(l.hidden))
			}
		} else {
			l.owed = t.late.owed() * outerIncomeMultiple
			l.line = strings.ReplaceAll(content().vat.Leaving["late"], "{owed}", pounds(l.owed))
		}
		t.registered = true
		p.refreshVAT()
	}
	p.till, p.VAT = till{}, nil
	return l
}

// unpaid is whether there is VAT in what comes in that nobody has sent on.
func (t *till) unpaid() bool { return t.late != nil || t.split }

// startAgain wipes the slate on a fresh start, which takes the businesses too. Nobody is asked the early questions twice.
func (t *till) startAgain() { *t = till{asked: t.asked} }

// squeezeTill is VAT in The Good Life: a business that has spent what was never its own. It comes once, and is answered like a repair.
func (g *Game) squeezeTill(p *Player) bool {
	var own []*Holding
	for i := range p.Holdings {
		if h := &p.Holdings[i]; h.Kind == kindBusiness && h.Works == nil && h.Snag == "" && !h.RunDown && tens(h.Cashflow*runDownPercent/100) > 0 {
			own = append(own, h)
		}
	}
	if p.till.squeezed || len(own) == 0 || !g.chance(squeezeChance) {
		return false
	}
	p.till.squeezed = true
	h, r := pick(g, own), content().vat.Squeeze
	v := pick(g, r.Versions)
	g.mending = mendingTruth{deep: v.Deep, results: v.Results}
	g.show(p, Card{
		Kind: kindRepair, Title: r.Title, Body: v.Body, About: h.Name, HoldingID: h.ID, VAT: squeeze,
		Repair: &Mending{Answers: r.Answers, Costs: []int{tens(h.fullPay() * mendCausePercent / 100), tens(h.fullPay() * mendShowsPercent / 100), 0}},
	})
	return true
}
