package game

import (
	"fmt"
	"slices"
)

const (
	pensionMatched = 2 // percent of salary, up to which the employer adds
	employerAdds   = 3 // pounds for each of the player's
	pensionMaxRate = 10
	// pensionScale is what each pound in the pot pays on every payday in The Good Life, where money comes in bigger sizes:
	// passive income is paid a hundred times over out there.
	pensionScale = 5
	pensionFull  = 25_000 // a pot this size takes no more money and stops growing, so what it pays has a limit
	pensionLater = 5      // paydays of delay that the hindsight imagines
)

var pensionRates = []int{0, pensionMatched, 5, pensionMaxRate} // percent of salary

// pensionYear is one payday in the life of a pot, kept so that the ending can be replayed with an earlier or later start.
type pensionYear struct {
	growth        int // percent
	worked        bool
	own, employer int
}

type pensionContent struct {
	Good []string `json:"good"`
	Bad  []string `json:"bad"`
}

// contribution is what a rate costs the player each payday, and what the employer adds to it.
func (p *Player) contribution(rate int) (own, employer int) {
	return p.Salary * rate / 100, p.Salary * min(rate, pensionMatched) * employerAdds / 100
}

// savePension takes the contribution out of what is spare. In a month that cannot carry it, the contribution waits, so a pension never
// causes a loan or a fresh start by itself.
func (p *Player) savePension(f *Finances) {
	own, _ := p.contribution(p.Pension.Rate)
	if p.Pension.Pot < pensionFull && own <= f.Cashflow {
		f.Pension = own
		f.Cashflow -= own
	}
}

// setPension chooses the share of salary to put away each payday, until the player changes it.
func (g *Game) setPension(p *Player, rate int) error {
	switch {
	case p.ID != g.state.TurnID || g.state.Phase == phaseChoose:
		return refuse("you can only change your pension on your own turn, before rolling or with a card in front of you")
	case p.Ring != ringInner:
		return refuse("your pension is paying you now")
	case !slices.Contains(pensionRates, rate):
		return refuse("choose a share of your salary, up to %d%%", pensionMaxRate)
	case rate == p.Pension.Rate:
		return refuse("that is what you already pay in")
	}
	own, _ := p.contribution(rate)
	if rate > p.Pension.Rate && own > p.Finances.Cashflow+p.Finances.Pension { // paying in less is always allowed
		return refuse("you do not have that much left over each month")
	}
	p.Pension.Rate = rate
	p.refresh()
	if rate == 0 {
		g.logPrivately(p, fmt.Sprintf("%s stopped paying into a pension.", p.Name), "")
	} else {
		g.logPrivately(p, fmt.Sprintf("%s now puts %d%% of salary into a pension.", p.Name, rate), "")
	}
	return nil
}

// agePension moves a pot on by one year: it grows or shrinks, then takes this payday's contribution. Everyone has years, whether
// or not they are saving, so that the ending can say what starting would have been worth.
func (g *Game) agePension(p *Player, worked bool, own int) {
	pot := &p.Pension
	y := pensionYear{growth: g.pensionGrowth(), worked: worked, own: own}
	if own > 0 {
		_, y.employer = p.contribution(pot.Rate)
		p.deeds.saved++
	}
	p.years = append(p.years, y)
	lines := content().pension.Good
	if y.growth < 0 {
		lines = content().pension.Bad
	}
	pot.Years, pot.Growth, pot.News = len(p.years), y.growth, lines[len(p.years)%len(lines)]
	pot.Own += y.own
	pot.Employer += y.employer
	pot.Pot = y.apply(pot.Pot)
	p.refresh()
}

// pensionGrowth is a good year three times in four. Over many years it averages seven or eight percent.
func (g *Game) pensionGrowth() int {
	if g.chance(25) {
		return g.between(-20, -4)
	}
	return g.between(6, 22)
}

func (y pensionYear) apply(pot int) int {
	return min(pensionFull, pot*(100+y.growth)/100+y.own+y.employer)
}

func replay(years []pensionYear) int {
	pot := 0
	for _, y := range years {
		pot = y.apply(pot)
	}
	return pot
}

// endPension closes the pot as the player leaves The Grind, with what a different start would have made of the same years. From then on it
// pays them every payday, for the rest of the game.
func (g *Game) endPension(p *Player) {
	p.Pension.Rate = 0
	g.pensionHindsight(p)
	if pays := p.Pension.Pot * pensionScale; pays > 0 {
		g.logPrivately(p, fmt.Sprintf("%s's pension now pays %s every payday.", p.Name, pounds(pays)), "")
	}
}

func (g *Game) pensionHindsight(p *Player) {
	pot := &p.Pension
	first := len(p.years)
	own, employer := p.contribution(pensionMatched)
	for i, y := range p.years {
		if y.own > 0 {
			first, own, employer = i, y.own, y.employer
			break
		}
	}
	sooner, later := slices.Clone(p.years), slices.Clone(p.years)
	waited, delayed := 0, 0
	for i := range p.years {
		if i < first && p.years[i].worked {
			sooner[i].own, sooner[i].employer = own, employer
			waited++
		}
		if i >= first && delayed < pensionLater && p.years[i].worked {
			later[i].own, later[i].employer = 0, 0
			delayed++
		}
	}
	pot.Waited, pot.SoonerCost = waited, waited*own
	pot.Sooner, pot.Later = replay(sooner)*pensionScale, replay(later)*pensionScale
}
