package game

import (
	"fmt"
	"slices"
	"strings"
)

// Tax in The Good Life comes as one more of a player's affairs: somebody with a plan, or a letter. The plans are told apart by what is
// said. Which kind one was is kept back until it has been answered.

const (
	advicePercent = 50 // of affairs, while there is anything to bring
	adviceEvery   = 6  // of a player's turns, at least, from one to the next
	adviceEnds    = 2  // rounds from the end, when nothing would have the time to work or to go wrong

	planFee     = 10 // percent of a player's best payday
	planSaves   = 30 // the same, on each payday it lasts
	planPaydays = 4  // the words say so too

	schemeSaves  = 50 // percent of a best payday, at once
	schemeFee    = 20 // percent of that
	schemeFails  = 60 // percent of the time
	schemeSoon   = 3  // paydays until the Ministry has made up its mind, at the least and at the most
	schemeLate   = 6
	schemePoints = -4 // for a player's name
	mostSchemes  = 2  // in a game

	enquiryTax = 8 // percent of a best payday

	advicePlan    = "plan"
	adviceScheme  = "scheme"
	adviceEnquiry = "enquiry"

	adviceYes = 0
	adviceNo  = 1

	resultAdvised = "advised"
	refMinistry   = "ministry" // among what players owe, where the court has its cases
)

// offer is something that somebody suggests doing about tax.
type offer struct {
	ID      string   `json:"id"`
	Needs   string   `json:"needs"`
	Relief  bool     `json:"relief"`    // it claims the lower rate on a business that is sold
	Covers  bool     `json:"concealed"` // it hides that there is something hidden
	Title   string   `json:"title"`
	Body    string   `json:"body"`
	Answers []string `json:"answers"`
	Yes     string   `json:"yes"`
	No      string   `json:"no"`
}

type adviceContent struct {
	Plans   []offer       `json:"plans"`
	Schemes []offer       `json:"schemes"`
	Hides   []offer       `json:"hides"`
	Abroad  abroadContent `json:"abroad"`
	Failed  moment        `json:"failed"`
	// Of what somebody hid: asked about, found, found and large, told in time, told once asked, and still hidden as the game ends.
	Asked      moment `json:"asked"`
	Found      moment `json:"found"`
	Named      string `json:"named"`
	Told       moment `json:"told"`
	ToldLate   string `json:"toldLate"`
	HiddenOpen string `json:"hiddenOpen"`
	Stood      moment `json:"stood"`
	Open       string `json:"stillOpen"` // of one that would have failed after the game
	Enquiry    struct {
		Title string `json:"title"`
		Good  string `json:"good"`
		Bad   string `json:"bad"`
	} `json:"enquiry"`
}

// advice is what the engine keeps back about the offer on the table.
type advice struct {
	kind  string
	offer offer
	saves int
}

// savingPlan is ordinary planning that is still saving its owner something at each payday.
type savingPlan struct{ saves, left int }

// taxScheme is an artificial one that the Ministry has yet to look at. Whether it fails was drawn on the day it was joined.
type taxScheme struct {
	title string
	tax   int
	since int // paydays
	left  int
	fails bool
}

// had is whether a player has already been offered or sent something, since each comes once.
func (t *Taxes) had(id string) bool { return slices.Contains(t.met, id) }

// adviceFor lists what could come to a player now, by kind.
func (g *Game) adviceFor(p *Player) map[string][]offer {
	t, c, could := p.taxes(), content().advice, map[string][]offer{}
	fits := func(all []offer) []offer {
		return slices.DeleteFunc(slices.Clone(all), func(o offer) bool { return t.had(o.ID) || !p.fits(o.Needs) })
	}
	could[advicePlan] = fits(c.Plans)
	if t.joined < mostSchemes {
		could[adviceScheme] = fits(c.Schemes)
	}
	could[adviceAbroad] = g.abroadFor(p)
	if t.hid < mostHidden {
		could[adviceHide] = fits(c.Hides)
	}
	if !t.had(adviceEnquiry) {
		could[adviceEnquiry] = []offer{{ID: adviceEnquiry}}
	}
	return could
}

// taxAffair brings one thing about tax, in place of another of a player's affairs. It reports false if there is none to bring.
func (g *Game) taxAffair(p *Player) bool {
	if c := g.state.Closing; p.taxWait > 0 || c != nil && c.Left <= adviceEnds {
		return false
	}
	could := g.adviceFor(p)
	kinds := []string{}
	for _, kind := range []string{advicePlan, advicePlan, adviceScheme, adviceHide, adviceEnquiry, adviceAbroad} { // an honest one is twice as likely
		if len(could[kind]) > 0 {
			kinds = append(kinds, kind)
		}
	}
	if len(kinds) == 0 || !g.chance(advicePercent) {
		return false
	}
	kind := pick(g, kinds)
	g.advise(p, kind, pick(g, could[kind]))
	return true
}

func (g *Game) advise(p *Player, kind string, o offer) {
	t := p.taxes()
	p.taxWait, t.met = adviceEvery, append(t.met, o.ID)
	fee, saves := 0, 0
	switch kind {
	case adviceEnquiry:
		g.enquire(p)
		return
	case advicePlan:
		fee, saves = tens(p.Scale*planFee/100), tens(p.Scale*planSaves/100)
	case adviceAbroad:
		fee, _ = abroadPrice(p)
		o.Body = abroadBody(p, o.Body)
	case adviceHide:
		saves = tens(p.Scale * hideSaves / 100)
	case adviceScheme:
		saves = tens(p.Scale * schemeSaves / 100)
		fee = tens(saves * schemeFee / 100)
	}
	fill := strings.NewReplacer("{fee}", pounds(fee), "{saves}", pounds(saves))
	say := func(text string) string { return p.named(fill.Replace(text)) }
	o.Yes, o.No = say(o.Yes), say(o.No)
	g.advice = advice{kind: kind, offer: o, saves: saves}
	g.show(p, Card{Kind: kindTax, Title: say(o.Title), Body: say(o.Body), Tax: &Mending{Answers: []string{say(o.Answers[adviceYes]), say(o.Answers[adviceNo])}, Costs: []int{fee, 0}}})
}

// settleAdvice is a player's answer. Saying nothing is saying no.
func (g *Game) settleAdvice(p *Player, chosen, does int) {
	card, a, t := g.state.Card, g.advice, p.taxes()
	paid := card.Tax.Costs[does]
	p.pay(-paid, card.Title)
	text := a.offer.No
	if does == adviceYes {
		text = a.offer.Yes
		switch a.kind {
		case advicePlan:
			t.plans = append(t.plans, savingPlan{a.saves, planPaydays})
			if a.offer.Relief {
				t.Lower = content().taxFacts.LowerGainsMost.Value
			}
		case adviceAbroad:
			text = strings.TrimSpace(text + " " + g.moveAbroad(p))
		case adviceHide:
			p.pay(a.saves, "Tax not declared")
			t.hid++
			t.secrets = append(t.secrets, secret{title: card.Title, tax: a.saves, since: t.paydays, concealed: a.offer.Covers})
		case adviceScheme:
			p.pay(a.saves, "Tax that went away")
			t.joined++
			t.schemes = append(t.schemes, taxScheme{title: card.Title, tax: a.saves, since: t.paydays, left: g.between(schemeSoon, schemeLate), fails: g.chance(schemeFails)})
		}
		p.refresh()
	}
	card.Taken = does == adviceYes
	card.Tax.Outcome = &MendingOutcome{Chosen: chosen, Result: resultAdvised, Text: text, Paid: paid}
}

// monthOfPlans moves what a player has arranged on by a payday.
func (g *Game) monthOfPlans(p *Player) {
	t := p.taxes()
	for i := range t.plans {
		t.plans[i].left--
	}
	t.plans = slices.DeleteFunc(t.plans, func(x savingPlan) bool { return x.left == 0 })
	due := []taxScheme{}
	for i := range t.schemes {
		if t.schemes[i].left--; t.schemes[i].left == 0 {
			due = append(due, t.schemes[i])
		}
	}
	t.schemes = slices.DeleteFunc(t.schemes, func(x taxScheme) bool { return x.left == 0 })
	for _, x := range due {
		g.judgeScheme(p, x)
	}
}

// judgeScheme is the Ministry making up its mind.
func (g *Game) judgeScheme(p *Player, x taxScheme) {
	if !x.fails {
		g.outerNews(p, content().advice.Stood, marks{}, "{scheme}", inQuotes(x.title))
		return
	}
	text, figures := g.failScheme(p, x)
	change := g.changeName(p, schemePoints)
	g.outerNews(p, moment{Title: content().advice.Failed.Title, Body: text + offTheirName(change)}, marks{"", figures})
	g.logLetter(p, fmt.Sprintf("The Ministry of Brown Envelopes did not think much of a clever arrangement that %s had joined.", p.Name), fmt.Sprintf(" Reputation %+d.", change))
}

// failScheme takes what a failed scheme costs, and says so. It leaves a player's name to whoever asked.
func (g *Game) failScheme(p *Player, x taxScheme) (text string, figures *Figures) {
	interest, penalty := g.interestOn(x.tax, p.taxes().paydays-x.since), x.tax*content().taxFacts.SchemePenalty.Value/100
	g.payMinistry(p, x.tax+interest+penalty)
	return strings.NewReplacer("{scheme}", inQuotes(x.title), "{tax}", pounds(x.tax), "{interest}", pounds(interest), "{penalty}", pounds(penalty)).Replace(content().advice.Failed.Body), &Figures{Tax: x.tax, Interest: interest, Penalty: penalty, Total: x.tax + interest + penalty}
}

func inQuotes(title string) string { return "“" + title + "”" }

// openDrawers brings out, as the game ends, whatever the Ministry had yet to read. It comes with whatever else a player had hidden.
func (g *Game) openDrawers(p *Player) {
	if p.Taxes == nil {
		return
	}
	for _, x := range p.Taxes.schemes {
		if x.fails {
			_, figures := g.failScheme(p, x)
			p.Fame.due = append(p.Fame.due, owed{schemePoints, x.title, strings.NewReplacer("{scheme}", inQuotes(x.title), "{total}", pounds(figures.Total)).Replace(content().advice.Open)})
		}
	}
	p.Taxes.schemes = nil
	g.openSecrets(p)
}

// interestOn is what tax that is this many paydays late has gathered.
func (g *Game) interestOn(tax, paydays int) int {
	return tax * g.taxRate() * max(0, paydays) / (taxYear * 1_000)
}

// payMinistry takes what is due today. Whatever a player cannot pay comes out of their next payday.
func (g *Game) payMinistry(p *Player, amount int) {
	g.makePay(p, nil, amount, refMinistry, "Tax", "")
	g.logLetter(p, fmt.Sprintf("The Ministry of Brown Envelopes asked %s for %s.", p.Name, pounds(amount)), "")
	g.tell(Happening{Kind: saysTaxPaid, PlayerID: p.ID, Amount: amount})
}

// enquire asks about The Grind. Whoever kept records there has nothing to pay.
func (g *Game) enquire(p *Player) {
	c, f := content().advice.Enquiry, content().taxFacts
	if p.post.kept || p.keepsRecords(groundUnpaid) {
		g.show(p, Card{Kind: kindTax, From: fromMinistry, Title: c.Title, Body: c.Good})
		g.askHidden(p)
		g.tell(Happening{Kind: saysTaxLetter, PlayerID: p.ID, Result: letterReal})
		return
	}
	tax := tens(p.Scale * enquiryTax / 100)
	penalty := tax * f.Careless.Value / 100
	g.payMinistry(p, tax+penalty)
	g.show(p, Card{Kind: kindTax, From: fromMinistry, Stamp: stampPaid, Title: c.Title, Body: strings.NewReplacer("{tax}", pounds(tax), "{penalty}", pounds(penalty)).Replace(c.Bad), Cost: tax + penalty})
	g.askHidden(p) // somebody who comes to ask about one thing may ask about another
}

// news writes a letter that wants nothing today. The pairs fill its gaps. Two that come on the same day go in one envelope.
func (t *Taxes) news(w moment, pairs ...string) {
	l := w.letter(pairs...)
	if t.News != nil {
		t.News.Body += " " + l.Title + ". " + l.Body
		return
	}
	t.News = l
}

// planned is what ordinary planning adds to a payday, on top of what a player's things pay.
func (t *Taxes) planned() int {
	sum := 0
	for _, x := range t.plans {
		sum += x.saves
	}
	return sum
}
