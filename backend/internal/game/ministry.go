package game

import (
	"fmt"
	"strings"
)

// The Ministry of Brown Envelopes taxes what comes in besides wages. For now that is what properties and businesses in The Grind pay.
// Every figure that comes from the real rules is in content/tax_facts.json, with its page and the day it was checked.

const (
	returnEvery = 6 // paydays
	instalments = 6
)

// taxFact is a figure from the real rules.
type taxFact struct {
	Value   int    `json:"value"`
	What    string `json:"what"`
	Page    string `json:"page"`
	Checked string `json:"checked"`
}

type taxFacts struct {
	Year             string  `json:"year"`
	Allowance        taxFact `json:"allowance"`
	BasicRate        taxFact `json:"basicRate"`
	HigherRate       taxFact `json:"higherRate"`
	LateReturn       taxFact `json:"lateReturn"`
	DailyMost        taxFact `json:"dailyMost"`
	LaterLeast       taxFact `json:"laterLeast"`
	LaterPercent     taxFact `json:"laterPercent"`
	UnpaidPercent    taxFact `json:"unpaidPercent"`
	InterestOverBank taxFact `json:"interestOverBank"`
	TellBy           taxFact `json:"tellBy"`
	SendBy           taxFact `json:"sendBy"`
	RecordYears      taxFact `json:"recordYears"`
	EstimateYears    taxFact `json:"estimateYears"`

	VATLine          taxFact `json:"vatLine"`
	VATLeave         taxFact `json:"vatLeave"`
	VATRate          taxFact `json:"vatRate"`
	VATTell          taxFact `json:"vatTell"`
	VATTold          taxFact `json:"vatTold"`
	VATKnew          taxFact `json:"vatKnew"`
	VATHidden        taxFact `json:"vatHidden"`
	VATGoods         taxFact `json:"vatGoods"`
	VATServices      taxFact `json:"vatServices"`
	GainsFree        taxFact `json:"gainsFree"`
	Gains            taxFact `json:"gains"`
	LowerGains       taxFact `json:"lowerGains"`
	LowerGainsMost   taxFact `json:"lowerGainsMost"`
	SchemePenalty    taxFact `json:"schemePenalty"`
	Careless         taxFact `json:"careless"`
	Deliberate       taxFact `json:"deliberate"`
	DeliberateAsked  taxFact `json:"deliberateAsked"`
	DeliberateTold   taxFact `json:"deliberateTold"`
	Concealed        taxFact `json:"concealed"`
	ConcealedAsked   taxFact `json:"concealedAsked"`
	ConcealedTold    taxFact `json:"concealedTold"`
	NamedOver        taxFact `json:"namedOver"`
	AbroadYears      taxFact `json:"abroadYears"`
	AbroadDays       taxFact `json:"abroadDays"`
	AbroadDaysFamily taxFact `json:"abroadDaysFamily"`
	ResidentDays     taxFact `json:"residentDays"`
}

type taxContent struct {
	First     moment      `json:"first"`
	Soon      moment      `json:"soon"`
	Nothing   moment      `json:"nothing"`
	Itself    moment      `json:"itself"`
	Return    moment      `json:"return"`
	Sent      []string    `json:"sent"`
	Time      []string    `json:"time"`
	Late      []string    `json:"late"`
	Chased    []moment    `json:"chased"`
	Collected moment      `json:"collected"`
	Righted   string      `json:"righted"`
	InTime    string      `json:"rightedInTime"`
	Letters   []taxLetter `json:"letters"`
	Receipts  struct {
		Title   string   `json:"title"`
		Body    string   `json:"body"`
		Cost    int      `json:"cost"`
		Answers []string `json:"answers"`
		Results []string `json:"results"`
	} `json:"receipts"`
	Question struct {
		Title string `json:"title"`
		Kept  int    `json:"kept"`
		Lost  int    `json:"lost"`
		Good  string `json:"good"`
		Bad   string `json:"bad"`
	} `json:"question"`
}

// letter is one with its gaps filled by the pairs.
func (w moment) letter(pairs ...string) *TaxNews {
	return &TaxNews{Title: w.Title, Body: strings.NewReplacer(pairs...).Replace(w.Body)}
}

// untaxedProfit is what a player's properties and businesses bring in each payday, losses and all. Any VAT in it is not profit.
func (p *Player) untaxedProfit() int {
	total := 0
	for _, h := range p.Holdings {
		if h.stands() {
			total += h.Cashflow
		}
	}
	return total - p.vatInTill()
}

// firstLetter comes at the start of a turn, once something the player owns pays them. It costs nothing.
func (g *Game) firstLetter(p *Player) {
	if p.Ring != ringInner || p.Ministry != nil || p.untaxedProfit() <= 0 {
		return
	}
	facts := content().taxFacts
	rate := facts.BasicRate.Value
	if content().profession(p.Profession).Higher {
		rate = facts.HigherRate.Value
	}
	p.Ministry = &Ministry{Free: facts.Allowance.Value, Rate: rate, DueIn: returnEvery}
	g.taxNews(p, content().tax.First, marks{})
	p.post.last = g.turnsTaken()
	g.tell(Happening{Kind: saysTaxLetter, PlayerID: p.ID, Result: letterReal})
}

// startAgain wipes the file on a fresh start. What was set aside went with everything else.
func (m *Ministry) startAgain() {
	if m != nil {
		*m = Ministry{Free: m.Free, Rate: m.Rate, Saving: m.Saving, DueIn: returnEvery}
	}
}

// owed is everything a player owes the Ministry, or will at the next return, besides what they are paying off in instalments.
func (m *Ministry) owed() int {
	owed := m.ToCome + m.Due
	if m.Late != nil {
		owed += m.Late.owed()
	}
	return owed
}

func (m *Ministry) taxOn(untaxed int) int { return max(0, untaxed-m.Free) * m.Rate / 100 }

// readPost clears away, as a player rolls, what they have had a whole turn to read.
func (p *Player) readPost() {
	p.HobbyNews, p.tight.news = "", ""
	if p.DreamLife != nil {
		p.DreamLife.News = ""
	}
	if p.Ministry != nil {
		p.Ministry.News = nil
	}
	if p.till.news != nil {
		p.till.news = nil
		p.refresh()
	}
	if p.Taxes != nil {
		p.Taxes.News = nil
	}
	if p.Car != nil && !p.Car.Ticking {
		p.Car = nil
	}
}

// monthOfTax moves a player's tax on by a payday, which left them this much.
func (g *Game) monthOfTax(p *Player, left int) {
	m := p.Ministry
	if m == nil {
		return
	}
	p.payInstalment()
	g.chase(p)
	m.Untaxed += p.untaxedProfit()
	m.ToCome = m.taxOn(m.Untaxed)
	if aside := min(m.ToCome-m.Pot, left, p.Cash); m.Saving && aside > 0 {
		m.Pot += aside
		p.pay(-aside, "Set aside for tax")
	}
	if m.DueIn--; m.DueIn == 0 {
		g.fallDue(p)
	}
	g.announceReturn(p)
}

// announceReturn says that a return is due at the next payday, if that payday is expected to leave some tax to pay. It is asked again at
// the start of a turn, for somebody who has bought something since the last one.
func (g *Game) announceReturn(p *Player) {
	m := p.Ministry
	if m == nil || m.DueIn != 1 || m.announced || m.taxOn(m.Untaxed+p.untaxedProfit()) == 0 {
		return
	}
	m.announced = true
	g.taxNews(p, content().tax.Soon, marks{})
}

// fallDue closes the year. If enough has been set aside, the return needs no decision and goes by itself.
func (g *Game) fallDue(p *Player) {
	m, words := p.Ministry, content().tax
	due, untaxed := m.ToCome, m.Untaxed
	m.DueIn, m.ToCome, m.Untaxed, m.announced = returnEvery, 0, 0, false
	p.post.last, p.post.untaxed = g.turnsTaken(), untaxed
	switch {
	case due == 0:
		if untaxed > 0 {
			g.taxNews(p, words.Nothing, marks{}, "{profit}", pounds(untaxed), "{free}", pounds(m.Free))
		}
	case m.Pot >= due:
		m.Pot -= due
		g.taxNews(p, words.Itself, marks{stampPaid, &Figures{Tax: due}}, "{tax}", pounds(due))
		g.logTax(p, due)
	default:
		m.Due = due
	}
}

func (g *Game) logTax(p *Player, paid int) {
	g.log(p.ID, fmt.Sprintf("%s sent a tax return, and %s with it.", p.Name, pounds(paid)))
	g.tell(Happening{Kind: saysTaxPaid, PlayerID: p.ID, Amount: paid})
}

// setAside turns the switch on or off. What is in the pot already stays there for the tax.
func (g *Game) setAside(p *Player, on int) error {
	switch {
	case p.ID != g.state.TurnID || g.state.Phase == phaseChoose:
		return refuse("you can only change this on your own turn, before rolling or with a card in front of you")
	case p.Ring != ringInner || p.Ministry == nil:
		return refuse("you have no tax to set aside for")
	case on != 0 && on != 1:
		return refuse("that switch is either on or off")
	}
	p.Ministry.Saving = on == 1
	return nil
}

func (p *Player) canPay(tax int) bool { return p.Cash+p.Ministry.Pot >= tax }

// payTax takes tax out of what was set aside, and then out of cash. It returns what came out of cash.
func (p *Player) payTax(tax int) int {
	fromPot := min(tax, p.Ministry.Pot)
	p.Ministry.Pot -= fromPot
	p.pay(fromPot-tax, "Tax")
	return tax - fromPot
}

// instalment is what each of the payments on this much comes to, with the interest on what is still owed as it falls.
func (g *Game) instalment(owed int) int {
	interest := owed * g.taxRate() * (instalments + 1) / (2 * 12 * 1_000)
	return (owed + interest + instalments - 1) / instalments
}

// taxRate is the interest on tax paid late, in tenths of a percent a year.
func (g *Game) taxRate() int {
	return g.state.Rates.Base + 10*content().taxFacts.InterestOverBank.Value
}

// spread is what there would be to pay off with this much more, since there is only ever one plan.
func (p *Player) spread(more int) int {
	if l := p.loan(taxLoanID); l != nil {
		more += l.Balance
	}
	return more
}

// payOverTime uses what was set aside, and turns the rest into a loan from the Ministry at a payment fixed today.
func (g *Game) payOverTime(p *Player, tax int) {
	owed := g.payOff(p, tax)
	g.log(p.ID, fmt.Sprintf("%s sent a tax return, and asked for time to pay %s.", p.Name, pounds(owed)))
	g.tell(Happening{Kind: saysTaxPaid, PlayerID: p.ID, Amount: tax})
}

// payOff uses the pot and puts the rest with whatever they are paying off already. It returns what that comes to.
func (g *Game) payOff(p *Player, tax int) int {
	m := p.Ministry
	owed := p.spread(tax - m.Pot)
	m.Pot = 0
	m.share = (owed + instalments - 1) / instalments
	p.dropLoan(taxLoanID)
	p.Loans = append(p.Loans, Loan{ID: taxLoanID, Name: "Ministry of Brown Envelopes", Balance: owed, Payment: g.instalment(owed)})
	p.refresh()
	return owed
}

// payInstalment takes a payday's share off what is owed. The payment itself is among their expenses.
func (p *Player) payInstalment() {
	l := p.loan(taxLoanID)
	if l == nil {
		return
	}
	if l.Balance -= p.Ministry.share; l.Balance <= 0 {
		p.dropLoan(taxLoanID)
	}
	p.refresh()
}

// settleTax closes the file as a player leaves The Grind. All of it comes out of what they set aside and then their first payday, and
// anything left in the pot is theirs. What neither can cover is let go, as it is with a loan.
func (g *Game) settleTax(p *Player, vat int) {
	m := p.Ministry
	if m == nil {
		return
	}
	if owed := min(m.owed()+vat, m.Pot+max(0, p.Cash)); owed > 0 {
		p.payTax(owed)
		p.Carried.Tax = owed
		g.logTax(p, owed)
	}
	if m.Pot > 0 {
		p.pay(m.Pot, "Set aside for tax, and not needed")
	}
	p.Ministry = nil
}
