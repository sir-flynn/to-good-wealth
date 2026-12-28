package game

import (
	"fmt"
	"slices"
	"strconv"
)

// Rates are in tenths of a percent, so that a fixed deal can cost half a point more and payments stay in whole pounds.
const (
	startRate  = 40
	lowestRate = 20
	topRate    = 60
	rateStep   = 10
	fixExtra   = 5 // what certainty costs

	homeMargin = 20 // a mortgage costs this much more than the central bank's rate, over a year
	bankMargin = 60 // and a bank loan this much more, every month

	decisionRounds = 4 // rounds of the table between decisions
	dealRounds     = 12
	offerRounds    = 2 // how long fixed deals stay open, up to the next decision
	quietRounds    = 3 // before the first deals

	toneRelaxed = -1
	toneTough   = 1
)

type ratesContent struct {
	Heating []moment `json:"heating"`
	Cooling []moment `json:"cooling"`
	Raised  []moment `json:"raised"`
	Held    []moment `json:"held"`
	Cut     []moment `json:"cut"`
}

type ratesDecks struct{ heating, cooling, raised, held, cut *deck[moment] }

// bankPayment is the only place that prices a bank loan. The rate is passed in so that the bank can also ask what the same loan
// would cost at another one. Anything personal to the borrower belongs in the margin.
func bankPayment(p *Player, balance, rate int) int {
	margin := bankMargin + p.creditMargin()
	return balance * (margin + rate) / 1_000
}

func homePayment(balance, rate int) int { return balance * (homeMargin + rate) / 12_000 }

// repriced reports what a loan costs a month at a rate, and whether the rate matters to it at all.
func (p *Player) repriced(l Loan, rate int) (payment int, moves bool) {
	switch l.ID {
	case bankLoanID:
		return bankPayment(p, l.Balance, rate), true
	case homeLoanID:
		return homePayment(l.Balance, rate), true
	case dearLoanID:
		return dearPayment(l.Balance), false
	}
	return l.Payment, false
}

// ratedPayments is what the player's mortgage and bank loan would cost together at a rate.
func (p *Player) ratedPayments(rate int) int {
	total := 0
	for _, l := range p.Loans {
		if payment, moves := p.repriced(l, rate); moves {
			total += payment
		}
	}
	return total
}

// worstCashflow is what the player would have left each month, on what they owe now, with rates at their highest and a score one
// band lower, because asking for a loan marks the score down.
func (p *Player) worstCashflow() int {
	return p.Finances.Cashflow + p.ratedPayments(p.Rate) - p.markedDown().ratedPayments(max(p.Rate, topRate))
}

func (p *Player) markedDown() *Player {
	marked := *p
	marked.Credit.Score = bandBelow(p.Credit.Score).from
	return &marked
}

// bankLimit is the most the bank would add to what a player owes. Its check is that they could still pay everything each month even at
// the worst, so a dearer price alone rarely sinks anybody. frontend/src/ui/logic/loans.ts mirrors it.
func (p *Player) bankLimit() int {
	step := bankPayment(p.markedDown(), loanStep, max(p.Rate, topRate))
	return min(maxLoan, max(0, p.worstCashflow()/step*loanStep))
}

func (p *Player) canCarry(loan int) bool { return loan <= p.bankLimit() }

func (g *Game) openBank() {
	c := content().rates
	g.rates = ratesDecks{
		heating: newDeck(c.Heating, g.rng), cooling: newDeck(c.Cooling, g.rng),
		raised: newDeck(c.Raised, g.rng), held: newDeck(c.Held, g.rng), cut: newDeck(c.Cut, g.rng),
	}
	g.heating = false
	g.state.Rates = &Rates{Base: startRate, DealsIn: quietRounds, DecisionIn: quietRounds + offerRounds}
}

// bankRound moves the central bank on by one round of the table, while anybody can still owe money.
func (g *Game) bankRound() {
	if !slices.ContainsFunc(g.state.Players, func(p *Player) bool { return p.Ring == ringInner }) {
		return
	}
	r := g.state.Rates
	r.DealsIn--
	r.DecisionIn--
	if r.DealsIn == 0 {
		g.settleDeals()
		g.offerDeals()
	}
	if r.DecisionIn == 0 {
		g.decideRate()
	}
}

// offerDeals settles which way the economy is leaning until the next deals, and publishes a forecast that hints at it.
func (g *Game) offerDeals() {
	r := g.state.Rates
	// The further the rate has wandered, the likelier it is to come back.
	g.heating = g.chance(50 + (startRate-r.Base)*5/4)
	r.Offer, r.Fix, r.DealsIn = true, r.Base+fixExtra, dealRounds
	r.Forecast = g.forecast()
	g.log("", fmt.Sprintf("Fixed deals are open at %s. The Bank of Middling decides its rate in %d rounds.", percent(r.Fix), r.DecisionIn))
}

// forecast gives three clues. Each is wrong about a quarter of the time, so three that agree mean more than one that shouts.
func (g *Game) forecast() *Forecast {
	telling := func() bool { return g.heating == g.chance(74) }
	f := Forecast{Prices: g.between(0, 2), Jobs: g.between(-18, -3), Tone: toneRelaxed}
	news := g.rates.cooling
	if telling() {
		f.Prices, news = g.between(4, 8), g.rates.heating
	}
	if telling() {
		f.Jobs = g.between(3, 18)
	}
	if telling() {
		f.Tone = toneTough
	}
	m := news.draw()
	f.Title, f.Body = m.Title, m.Body
	return &f
}

func (g *Game) decideRate() {
	r := g.state.Rates
	r.Offer, r.DecisionIn = false, decisionRounds
	from, raise, n := r.Base, 10, g.rng.IntN(100)
	if g.heating {
		raise = 70
	}
	const hold = 20
	news := g.rates.held
	switch {
	case n < raise && from < topRate:
		r.Base, news = from+rateStep, g.rates.raised
	case n >= raise+hold && from > lowestRate:
		r.Base, news = from-rateStep, g.rates.cut
	}
	m := news.draw()
	r.Last = &Decision{ID: fmt.Sprintf("decision-%d", g.nextID()), From: from, To: r.Base, Title: m.Title, Body: m.Body}
	switch {
	case r.Base > from:
		g.log("", fmt.Sprintf("The Bank of Middling raised its rate to %s. Variable loans cost more.", percent(r.Base)))
	case r.Base < from:
		g.log("", fmt.Sprintf("The Bank of Middling cut its rate to %s. Variable loans cost less.", percent(r.Base)))
	default:
		g.log("", fmt.Sprintf("The Bank of Middling kept its rate at %s.", percent(r.Base)))
	}
	g.passOnRate()
}

// passOnRate changes what everybody without a fixed deal pays. It never takes cash: that waits for their next payday.
func (g *Game) passOnRate() {
	for _, p := range g.state.Players {
		if !p.Fixed {
			p.Rate = g.state.Rates.Base
			p.refresh()
		}
	}
}

// settleDeals ends every fixed deal and tells each borrower what their choice was worth, whichever it was.
func (g *Game) settleDeals() {
	for _, p := range g.state.Players {
		p.LastDeal = nil
		if p.tally.Paydays > 0 {
			result := p.tally
			result.Fixed, result.Rate = p.Fixed, g.state.Rates.Fix
			p.LastDeal = &result
		}
		p.tally, p.Fixed = DealResult{}, false
	}
	g.passOnRate()
}

// tallyDeal notes at each payday what a fixed rate saved, or would have. Those who did not fix are counted from when it was too late.
func (g *Game) tallyDeal(p *Player) {
	r := g.state.Rates
	if r.Fix == 0 || (r.Offer && !p.Fixed) {
		return
	}
	if variable := p.ratedPayments(r.Base); variable > 0 {
		p.tally.Paydays++
		p.tally.Saved += variable - p.ratedPayments(r.Fix)
	}
}

func (g *Game) fix(p *Player) error {
	r := g.state.Rates
	switch {
	case p.ID != g.state.TurnID || g.state.Phase == phaseChoose:
		return refuse("you can only fix your rate on your own turn, before rolling or with a card in front of you")
	case p.Ring != ringInner:
		return refuse("there are no loans in The Good Life")
	case p.Fixed:
		return refuse("your rate is already fixed")
	case !r.Offer:
		return refuse("there are no fixed deals at the moment")
	case p.ratedPayments(p.Rate) == 0:
		return refuse("you have no mortgage or bank loan to fix")
	}
	p.Fixed, p.Rate = true, r.Fix
	p.refresh()
	g.log(p.ID, fmt.Sprintf("%s fixed their rate at %s.", p.Name, percent(r.Fix)))
	return nil
}

// score adds up which way a forecast points: above zero for a rise. It ignores the headline.
func (f *Forecast) score() int {
	total := f.Tone
	if f.Prices > 3 {
		total++
	} else {
		total--
	}
	if f.Jobs > 0 {
		total++
	} else {
		total--
	}
	return total
}

// worthFixing is a bot's judgement: only when every clue points up, or most do and the rate has fallen already.
func (r *Rates) worthFixing() bool {
	if r.Base >= topRate {
		return false
	}
	score := r.Forecast.score()
	return score == 3 || (score == 1 && r.Base < startRate)
}

func (g *Game) botFix(p *Player) (Action, bool) {
	r := g.state.Rates
	if !r.Offer || p.Fixed || p.Ring != ringInner || p.ratedPayments(p.Rate) == 0 || !r.worthFixing() {
		return Action{}, false
	}
	return Action{Type: "fix"}, true
}

// percent formats a rate the way the interface does: 4% or 4.5%.
func percent(tenths int) string {
	if tenths%10 == 0 {
		return strconv.Itoa(tenths/10) + "%"
	}
	return fmt.Sprintf("%d.%d%%", tenths/10, tenths%10)
}
