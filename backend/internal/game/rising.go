package game

// What the last news of a business that could move up was.
const (
	newsNone = iota // there has been none
	newsOffer
	newsOther
)

// offers is whether a card asks the owner of a business to take it further. All the others have already happened.
func (e companyEvent) offers() bool { return e.Effect == effectGrow || e.Effect == effectFloat }

// mayRise is whether a business could be offered its next stage: nobody would buy into one with something wrong until it is mended, and
// somebody staying small has said no to growing. In the last lap each thing goes up one level at most.
func (p *Player) mayRise(h *Holding) bool {
	switch h.Stage {
	case stageStartUp:
		return p.till.small == 0 && !h.raised
	case stageGrowing:
		return h.Snag == ""
	}
	return false
}

// nextInBusiness are the businesses that the next news may be about. Those that could move up come first, and of them those nearest the
// stock market, so that somebody who builds one gets to ring the bell. See newsFor for how soon it comes. If none could
// move up, the news may be of any of them.
func (p *Player) nextInBusiness() (due []*Holding, rising bool) {
	var all []*Holding
	for i := range p.Holdings {
		h := &p.Holdings[i]
		if h.Kind != kindBusiness {
			continue
		}
		all = append(all, h)
		if !p.mayRise(h) {
			continue
		}
		if len(due) > 0 && h.Stage > due[0].Stage {
			due = nil
		}
		if len(due) == 0 || h.Stage == due[0].Stage {
			due = append(due, h)
		}
	}
	if len(due) == 0 {
		return all, false
	}
	return due, true
}

// newsFor draws what happens to a business at this stage. For one that could move up, the offer and the rest of its news take turns, so that
// it is never more than two landings away and nobody is spared the bad news. The first may be either.
func (g *Game) newsFor(p *Player, stage int, rising bool) companyEvent {
	d := g.decks.company[stage]
	event := d.draw()
	for range 2 * len(d.items) { // enough to see every card there is
		fits := !event.offers()
		if rising {
			fits = p.lastNews == newsNone || event.offers() == (p.lastNews == newsOther)
		}
		if fits {
			break
		}
		event = d.draw()
	}
	switch {
	case !rising:
	case event.offers():
		p.lastNews = newsOffer
	default:
		p.lastNews = newsOther
	}
	return event
}

// chanceOfNews is how often a landing brings any one of the cards that are not offers, for a business that could move up or not.
func chanceOfNews(events []companyEvent, rising bool) float64 {
	others := 0
	for _, e := range events {
		if !e.offers() {
			others++
		}
	}
	if rising {
		return 1 / float64(2*others)
	}
	return 1 / float64(others)
}
