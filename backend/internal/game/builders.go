package game

import "fmt"

// startWorks puts the scaffolding up. What it will add is settled now, so that nobody gets less than they were shown.
func (g *Game) startWorks(p *Player, h *Holding, way Way, cheap bool) {
	p.pay(-way.Cost, "Work on "+h.Name)
	level := h.Level + 1
	if h.onlyToPutRight() { // which never overruns, so it needs no help
		level = h.Level
	} else {
		p.Builder = false
		h.spentOn(way.Cost)
	}
	h.Works = &Works{Level: level, Cheap: cheap, Started: g.state.TurnNo, Left: g.worksTime(), paid: way.Cost, Adds: way.Adds, risk: way.Risk}
	if h.Works.Level > h.Level {
		g.crewWorked(p, way.Cost)
	}
	g.sayOfWorks(p, h, content().works.Started)
	g.tellOfWorks(p, h)
}

func (g *Game) tellOfWorks(p *Player, h *Holding) {
	how := "proper"
	if h.Works.Cheap {
		how = "cheap"
	}
	g.tellOf(p, *h, Happening{Kind: saysWorksStarted, Space: h.Space, Level: h.Works.Level, Result: how})
}

// carryOnWith brings the builders back to a job that had stopped. They cannot overrun again.
func (g *Game) carryOnWith(p *Player, h *Holding) {
	p.pay(-h.Works.Cost, "Finishing "+h.Name)
	h.spentOn(h.Works.Cost)
	h.Works.Stopped, h.Works.Cost, h.Works.Left = false, 0, 1
	g.log(p.ID, fmt.Sprintf("%s has the builders back at %s.", p.Name, h.Name))
	g.tellOfWorks(p, h)
}

// monthOfWorks brings a job a payday nearer. The first of them is when builders find things, even where the Tram makes it the last as well:
// otherwise nobody who built near it would ever need a careful builder. A business that has grown has now shown what it
// can do.
func (g *Game) monthOfWorks(p *Player) {
	for i := range p.Holdings {
		h := &p.Holdings[i]
		h.fresh = 0
		w := h.Works
		if w == nil || w.Stopped {
			continue
		}
		w.Left--
		first := !w.looked
		w.looked = true
		if first && w.risk > 0 && g.chance(w.risk) {
			g.overrun(p, h)
		}
		if w.Left <= 0 && !w.Stopped {
			g.finishWorks(p, h)
		}
	}
	p.refresh()
}

// overrun asks for more. Somebody who does not have it keeps the scaffolding until they do.
func (g *Game) overrun(p *Player, h *Holding) {
	w, more := h.Works, tens(h.Works.paid*overrunExtra/100)
	if paidUp := p.Cover; g.takeCover(p) {
		more = tens(more / 2)
		if paidUp {
			g.logPrivately(p, fmt.Sprintf("%s's paid-up cover halved what came next.", p.Name), "")
		}
	}
	if more > p.Cash {
		w.Stopped, w.Cost = true, more
		g.sayOfWorks(p, h, content().works.Stopped)
		g.tellOf(p, *h, Happening{Kind: saysWorksStopped, Space: h.Space, Amount: more})
		return
	}
	p.pay(-more, "Work overran at "+h.Name)
	h.spentOn(more)
	g.sayOfWorks(p, h, content().works.Overran)
	g.tellOf(p, *h, Happening{Kind: saysWorksOverran, Space: h.Space, Amount: more})
}

func (g *Game) finishWorks(p *Player, h *Holding) {
	w := h.Works
	better := w.Adds - h.lost // the rest of what was promised is only what it had stopped paying
	h.putRight()
	h.Cashflow += better
	h.Worth += better * paydaysOfWorth
	was := h.Level
	h.Level, h.Works = w.Level, nil
	if better := w.Level > was; better && !w.Cheap && p.jobs.proper < mostProper {
		p.jobs.proper++
		g.changeName(p, 1)
	}
	g.sayOfWorks(p, h, content().works.Done)
	g.tellOf(p, *h, Happening{Kind: saysWorksDone, Space: h.Space, Level: h.Level})
}

// grow makes a business bigger at once, as a company card does, and puts right whatever was wrong with it. One with a snag, or
// already as big as it can be, is only put right.
func (g *Game) grow(p *Player, h *Holding, way Way) {
	was, better, mending := h.value(), way.Adds-h.lost, h.onlyToPutRight() // the rest of what was promised is only what it had stopped paying
	h.putRight()
	h.Cashflow += better
	h.Worth += better * paydaysOfWorth
	h.fresh += h.Worth - was
	if mending {
		p.pay(-way.Cost, "Putting "+h.Name+" right")
		g.log(p.ID, fmt.Sprintf("%s had %s put right, for %s.", p.Name, h.Name, pounds(way.Cost)))
		g.tellOf(p, *h, Happening{Kind: saysMended})
		return
	}
	p.pay(-way.Cost, "Growing "+h.Name)
	h.spentOn(way.Cost)
	h.Price += better * paydaysOfWorth
	h.Level++
	h.Stage = max(h.Stage, stageGrowing)
	p.deeds.enlarged++
	if way.Harms != nil {
		g.log(p.ID, fmt.Sprintf("%s grew %s, with people who used to work for %s.", p.Name, h.Name, g.player(way.Harms.PlayerID).Name))
	} else {
		g.log(p.ID, fmt.Sprintf("%s grew %s.", p.Name, h.Name))
	}
	g.tellOf(p, *h, Happening{Kind: saysGrown, Amount: way.Cost})
}
