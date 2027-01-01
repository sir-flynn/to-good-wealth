package game

import (
	"fmt"
	"slices"
)

const (
	mendCausePercent = 80 // of what the thing pays each payday
	mendShowsPercent = 40
	runDownPercent   = 25 // off what it pays, until it is mended

	mendCause = 0
	mendShows = 1
	mendLeave = 2

	mendingMended = "mended"
	mendingWasted = "wasted"
	mendingWorse  = "worse"
)

// repair is something that needs mending. Its versions call for different answers, and the words say which one it is.
type repair struct {
	Title    string          `json:"title"`
	Kind     string          `json:"kind"`    // property or hotel
	For      []string        `json:"for"`     // the classes it could happen to, or none for all of them
	Answers  []string        `json:"answers"` // mend the cause, mend what shows, leave it
	Versions []repairVersion `json:"versions"`
}

type repairVersion struct {
	Deep    bool     `json:"deep"`
	Body    string   `json:"body"`
	Results []string `json:"results"` // of each answer
}

// mendingTruth is what the engine keeps back about something that needs mending until its owner has answered.
type mendingTruth struct {
	deep    bool
	results []string
}

func (r repair) fits(h Holding) bool {
	return r.Kind == h.Kind && (len(r.For) == 0 || slices.Contains(r.For, h.Class))
}

// repair puts something of the player's that needs mending on the table. It reports false if they own nothing that could.
func (g *Game) repair(p *Player) bool {
	all := content().repairs
	own := slices.DeleteFunc(slices.Clone(p.Holdings), func(h Holding) bool {
		busy := h.Works != nil || h.Snag != "" // which are being seen to, or are a trouble of their own
		return busy || tens(h.Cashflow*runDownPercent/100) == 0 || h.Cashflow < 0 || !slices.ContainsFunc(all, func(r repair) bool { return r.fits(h) })
	})
	if p.Ring != ringOuter || len(own) == 0 {
		return false
	}
	h := pick(g, own)
	if g.roofersMend(p, p.holding(h.ID)) {
		return false
	}
	could := slices.DeleteFunc(slices.Clone(all), func(r repair) bool { return !r.fits(h) })
	fresh := slices.DeleteFunc(slices.Clone(could), func(r repair) bool { return slices.Contains(p.jobs.mended, r.Title) })
	if len(fresh) == 0 { // they start again, so that the list never outgrows the cards
		fresh = could
		p.jobs.mended = slices.DeleteFunc(p.jobs.mended, func(title string) bool {
			return slices.ContainsFunc(could, func(r repair) bool { return r.Title == title })
		})
	}
	r := pick(g, fresh)
	v := pick(g, r.Versions)
	p.jobs.mended = append(p.jobs.mended, r.Title)
	g.mending = mendingTruth{deep: v.Deep, results: v.Results}
	pays := h.fullPay()
	g.show(p, Card{
		Kind: kindRepair, Title: r.Title, Body: v.Body, About: h.Name, HoldingID: h.ID,
		Repair: &Mending{Answers: r.Answers, Costs: []int{g.mendCost(tens(pays * mendCausePercent / 100)), g.mendCost(tens(pays * mendShowsPercent / 100)), 0}},
	})
	return true
}

// mend carries out an answer about something that needs mending.
func (g *Game) mend(p *Player, option int) error {
	m := g.state.Card.Repair
	switch {
	case option < 0 || option >= len(m.Answers):
		return refuse("choose one of the answers")
	case m.Costs[option] > p.Cash:
		return refuse("you do not have enough cash")
	}
	g.settleRepair(p, option, option)
	return nil
}

// neglect is what happens to something whose owner does not answer. It costs nothing today.
func (g *Game) neglect(p *Player) { g.settleRepair(p, -1, mendLeave) }

// settleRepair tells how an answer turned out. Chosen is what the player pressed, or -1.
func (g *Game) settleRepair(p *Player, chosen, does int) {
	card := g.state.Card
	card.Taken = true
	out := &MendingOutcome{Chosen: chosen, Paid: card.Repair.Costs[does], Text: g.mending.results[does], Result: mendingMended}
	card.Repair.Outcome = out
	p.pay(-out.Paid, card.Title)
	h := p.holding(card.HoldingID)
	switch {
	case does == mendLeave || does == mendShows && g.mending.deep:
		out.Result = mendingWorse
		g.runDown(p, h)
		return
	case does == mendCause && g.mending.deep:
		g.changeName(p, 1)
	case does == mendCause:
		out.Result = mendingWasted
	}
	h.putRight()
	p.refresh()
	right := fmt.Sprintf("%s had %s put right, for %s.", p.Name, h.Name, pounds(out.Paid))
	if card.sealed() {
		g.logPrivately(p, right, "")
		return
	}
	g.log(p.ID, right)
	g.tellOf(p, *h, Happening{Kind: saysMended, Space: h.Space})
}

// runDown lets a thing go. One that has gone already gets no worse.
func (g *Game) runDown(p *Player, h *Holding) {
	if h.RunDown {
		g.log(p.ID, fmt.Sprintf("%s has left %s as it is, which is run down.", p.Name, h.Name))
		return
	}
	less := h.Cashflow * runDownPercent / 100
	h.spoil(less, less*paydaysOfWorth)
	h.RunDown = true
	p.refresh()
	gone := fmt.Sprintf("%s has let %s run down. It pays %s less each payday until it is put right.", p.Name, h.Name, pounds(less))
	if g.state.Card.sealed() { // the others see what it looks like, and no more
		g.logPrivately(p, gone, "")
		return
	}
	g.log(p.ID, gone)
	g.tellOf(p, *h, Happening{Kind: saysRunDown, Space: h.Space})
}
