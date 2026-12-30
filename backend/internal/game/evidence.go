package game

// What each fact adds to the chance of whoever sued, in percent. With none of them they still win one time in ten, and with all of them
// they still lose one.
const (
	leastChance     = 10
	mostChance      = 90
	seenCounts      = 20
	victimCounts    = 25
	defendantCounts = 35
	witnessCounts   = 10

	factHelps     = 60 // percent of facts that help whoever was harmed
	factHelpsLess = 40 // of those kept by somebody who keeps records
)

// evidence is what everybody saw, and what each side kept.
type evidence struct {
	Everybody fact `json:"everybody"`
	Victim    fact `json:"victim"`
	Defendant fact `json:"defendant"`
}

// fact is worded for the side it helps.
type fact struct {
	Victim    []string `json:"victim"`
	Defendant []string `json:"defendant"`
}

// drawn is a fact as it is in one case.
type drawn struct {
	text  string
	helps bool // whoever was harmed
}

// caseFacts are drawn when the harm is done, so nothing that anybody does later can change them.
type caseFacts struct{ everybody, victim, defendant drawn }

func (g *Game) drawFacts(kind string, by *Player) caseFacts {
	e, theirs := content().court.Evidence[kind], factHelps
	if by.keepsRecords(kind) {
		theirs = factHelpsLess
	}
	draw := func(f fact, percent int) drawn {
		if g.chance(percent) {
			return drawn{pick(g, f.Victim), true}
		}
		return drawn{pick(g, f.Defendant), false}
	}
	return caseFacts{draw(e.Everybody, factHelps), draw(e.Victim, factHelps), draw(e.Defendant, theirs)}
}

// keepsRecords reports whether somebody once prepared for this kind of trouble. Whoever keeps records has records.
func (p *Player) keepsRecords(kind string) bool {
	switch kind {
	case groundWorks, groundStay:
		return p.deeds.insuredHome
	case groundStaff:
		return p.deeds.insuredFirm
	case groundUnpaid:
		return p.deeds.saved >= savedPaydays
	}
	return false
}

// chance is how likely whoever sued is to win, in percent.
func (f caseFacts) chance(witness int) int {
	sum := leastChance + witness
	for _, x := range []struct {
		fact   drawn
		counts int
	}{{f.everybody, seenCounts}, {f.victim, victimCounts}, {f.defendant, defendantCounts}} {
		if x.fact.helps {
			sum += x.counts
		}
	}
	return within(sum)
}

func within(chance int) int { return min(mostChance, max(leastChance, chance)) }

// told is all three facts, for everybody to read once the case has been heard.
func (f caseFacts) told() []SuitFact {
	side := func(d drawn) string {
		if d.helps {
			return "from"
		}
		return "to"
	}
	return []SuitFact{
		{KeptBy: "everybody", Text: f.everybody.text, Helps: side(f.everybody)},
		{KeptBy: "from", Text: f.victim.text, Helps: side(f.victim)},
		{KeptBy: "to", Text: f.defendant.text, Helps: side(f.defendant)},
	}
}

// witness is what names do to the chance of whoever sues. Somebody trusted brings a witness, and somebody doubted gives the other side
// theirs. Two cancel out.
func witness(from, to *Player) int {
	is := func(p *Player, name string) bool { return p.Standing != nil && p.Standing.Name == name }
	sum := 0
	if is(from, nameTrusted) || is(to, nameDoubted) {
		sum += witnessCounts
	}
	if is(to, nameTrusted) || is(from, nameDoubted) {
		sum -= witnessCounts
	}
	return sum
}
