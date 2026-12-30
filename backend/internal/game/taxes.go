package game

// taxes is a player's file, which is opened the first time that anybody looks.
func (p *Player) taxes() *Taxes {
	if p.Taxes == nil {
		f := content().taxFacts
		p.Taxes = &Taxes{Free: f.GainsFree.Value, Rate: f.Gains.Value, LowerRate: f.LowerGains.Value}
	}
	return p.Taxes
}

// yearOfTax moves the file on by a payday. Once round the ring is a year, and brings a new allowance.
func (g *Game) yearOfTax(p *Player) {
	t := p.taxes()
	t.paydays++
	g.monthOfPlans(p)
	g.monthHidden(p)
	for i := range p.Holdings {
		p.Holdings[i].held++
	}
	g.monthAbroad(p)
	if t.paydays%taxYear == 0 {
		t.Free = content().taxFacts.GainsFree.Value
	}
	p.refresh()
}
