package game

import (
	"fmt"
	"slices"
	"strconv"
	"strings"
)

func (r *RowCard) waits() bool { return r != nil && r.Outcome == nil }

// rowTurn puts a notice or a contract in front of a player, before what they landed on. It reports false if there is none for them. What
// the payday they are on has brought them, if they are on one, waits with the landing.
func (g *Game) rowTurn(p *Player, paid int) bool {
	g.rows.paid = paid
	r := g.state.Row
	if r == nil || g.closing() {
		return false
	}
	_, told := g.rows.told[p.ID]
	switch {
	case r.Phase == rowPapers && r.Left < rowRounds && p.Contract != nil && !told:
		g.showNotice(p)
	case r.Phase == rowOpen && p.outLongEnough() && !g.rows.asked[p.ID] && g.roomForContract(p):
		g.showContract(p)
	default:
		return false
	}
	return true
}

// landAfterRow carries on with the landing that a contract or a notice came before, so that neither costs anybody a turn.
func (g *Game) landAfterRow(p *Player) bool {
	if g.state.Card.Row == nil {
		return false
	}
	g.landOuter(p, g.rows.paid)
	return true
}

// roomForContract keeps a contract from coming with an outing, a giving space, a dream, the press or a problem, which are enough for one turn,
// and from coming when it would be money for nothing.
func (g *Game) roomForContract(p *Player) bool {
	return !g.nearFlag() && !slices.Contains([]string{kindVisit, kindGiving, kindDream}, g.state.Outer[p.Pos].Kind) && !(p.hasDream() && (p.landings+1)%publicEvery == 0)
}

func (g *Game) showContract(p *Player) {
	g.rows.asked[p.ID] = true
	c, s := content().rows, g.rows.story
	now, each, trouble := ofBase(p.Scale, rowSigning), ofBase(p.Scale, rowEach), ofBase(p.Scale, s.trouble())
	paydays := max(0, rowHeld-g.longestHeld()) + rowAfter // the later somebody signs, the sooner the trouble
	terms := strings.NewReplacer("{now}", pounds(now), "{each}", pounds(each), "{paydays}", strconv.Itoa(paydays), "{trouble}", pounds(trouble)).Replace(c.Terms)
	g.show(p, Card{Kind: kindRow, Title: s.Contract.Title, Body: s.Contract.Body + " " + terms, Row: &RowCard{
		RowID: g.state.Row.ID, Step: rowContract, Answers: []RowAnswer{{Label: c.Sign, Now: -now, Each: each}, {Label: c.Refuse}},
		paydays: paydays, trouble: trouble,
	}})
}

// showNotice is built the same way whether the sign is strong or weak. Only its words differ.
func (g *Game) showNotice(p *Player) {
	s, signs := g.rows.story, g.rows.story.Weak
	if g.rows.strong {
		signs = s.Strong
	}
	face := &RowCard{RowID: g.state.Row.ID, Step: rowNotice, More: s.More}
	for _, a := range s.Answers {
		answer := RowAnswer{Label: a.Label, Now: ofBase(p.Contract.Base, a.Now), If: ofBase(p.Contract.Base, a.If)}
		face.Answers, face.Most = append(face.Answers, answer), max(face.Most, answer.Now+answer.If)
	}
	g.show(p, Card{Kind: kindRow, Title: s.Notice.Title, Body: s.Notice.Body + " " + signs[g.rows.wording], Row: face})
}

func ofBase(base, percent int) int { return tens(base * percent / 100) }

// answerRow is a player's own answer, to either kind of card. The row it was meant for has to be the one on the table.
func (g *Game) answerRow(p *Player, option int, ref string) error {
	card := g.state.Card
	switch {
	case p.ID != g.state.TurnID:
		return refuse("they did not ask you")
	case !card.Row.waits():
		return refuse("nobody is waiting for an answer")
	case ref != card.Row.RowID:
		return refuse("that is not what is on the table")
	case option < 0 || option >= len(card.Row.Answers):
		return refuse("choose one of the answers")
	}
	g.settleRowCard(p, option, option)
	return nil
}

// leaveRow is what happens when nobody answers. It is no to a contract. Saying nothing to a notice costs more than any answer, except for
// somebody the table has had to play for.
func (g *Game) leaveRow(p *Player) {
	switch {
	case g.state.Card.Row.Step == rowContract:
		g.settleRowCard(p, rowSilent, rowRefuse)
	case p.playedFor():
		g.settleRowCard(p, rowSilent, g.rows.story.Away)
	default:
		g.settleRowCard(p, rowSilent, rowSilent)
	}
}

func (g *Game) settleRowCard(p *Player, chosen, does int) {
	card := g.state.Card
	card.Taken = true
	if card.Row.Step == rowContract {
		card.Row.Outcome = &RowOutcome{Chosen: chosen, Text: g.signRow(p, does)}
		return
	}
	c, s, r := content().rows, g.rows.story, g.state.Row
	choice := s.choice(does)
	g.rows.told[p.ID] = does
	now := ofBase(p.Contract.Base, choice.Now)
	p.oweForRow(s.Row, now)
	line := r.line(p.ID)
	line.Cost = now
	switch {
	case chosen >= 0:
		line.Answer = choice.Label
	case does == rowSilent:
		line.Answer = c.Said.Nothing
	default:
		line.Answer = c.Said.Away
	}
	g.log(p.ID, fmt.Sprintf("%s, about %s: %s.", p.Name, lowerFirst(s.Row), lowerFirst(line.Answer)))
	when := strings.ReplaceAll(c.Wait, "{when}", "in "+several(r.Left, "round", "rounds"))
	card.Row.Outcome = &RowOutcome{Chosen: chosen, Text: when, Lesson: s.Lesson}
}

// signRow carries out an answer to the contract, and returns what to say about it.
func (g *Game) signRow(p *Player, does int) string {
	c, s, r := content().rows, g.rows.story, g.state.Row
	if does != rowSign {
		return c.Refused
	}
	each := ofBase(p.Scale, rowEach)
	p.Contract = &Contract{RowID: r.ID, Title: s.Pays, Each: each, Base: p.Scale, here: r.Here, things: s.Things}
	p.earnFromRow(ofBase(p.Scale, rowSigning))
	r.Lines = append(r.Lines, RowLine{PlayerID: p.ID})
	g.log(p.ID, fmt.Sprintf("%s has signed. %s.", p.Name, s.Pays))
	g.tell(Happening{Kind: saysRowSigned, PlayerID: p.ID, Ref: r.ID})
	return strings.ReplaceAll(c.Signed, "{each}", pounds(each))
}
