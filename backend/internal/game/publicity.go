package game

import (
	"fmt"
	"slices"
	"strings"
)

const (
	startReputation = 40
	topReputation   = 100

	silencePoints  = -4
	sameAgainAfter = 2 // answers in one manner before another stops working
	sameAgain      = -3
	bigMistake     = -4 // a loss of this much is remembered
	mostGrudge     = 3
	calmedBy       = 2 // by a steady partner
	suitedBy       = 1 // by a partner whose taste for company balances your own
	hardToImprove  = 80

	partnerNews      = 30 // percent chance of each on a turn
	childNews        = 15
	childDoesYouGood = 60

	mannerSilence = "silence"
	mannerSorry   = "sorry"
	mannerDodge   = "dodge"

	needsPartner = "partner"
	needsChild   = "child"
	needsYoung   = "young"
	needsSigned  = "signed"

	maxAppearances = 6
)

type manner struct {
	Points int    `json:"points"`
	Text   string `json:"text"`
}

type answer struct {
	Label string `json:"label"`
	How   string `json:"how"`
	Crime bool   `json:"crime"` // which only a provocateur among the bots would think of
}

// result is what an answer does in one version of a situation, for anybody. Later is what may come out afterwards.
type result struct {
	Points int    `json:"points"`
	Text   string `json:"text"`
	Unpaid bool   `json:"unpaid"` // of a problem: it leaves suppliers without their money
	Later  *struct {
		Percent int    `json:"percent"`
		Points  int    `json:"points"`
		Text    string `json:"text"`
	} `json:"later"`
}

// situation is a brush with the public. Its versions look alike and call for different answers: the words say which one it is.
type situation struct {
	ID       string    `json:"id"`
	Title    string    `json:"title"`
	Lesson   string    `json:"lesson"`
	Needs    string    `json:"needs"`
	Venue    bool      `json:"venue"` // it happens at the place the player has landed on
	Answers  []answer  `json:"answers"`
	Versions []version `json:"versions"`
}

// version is one way a card may read, with what each answer then does.
type version struct {
	Body    string   `json:"body"`
	Results []result `json:"results"`
}

type publicityContent struct {
	Styles        map[string]struct{ Name, About string } `json:"styles"`
	Manners       map[string]map[string]manner            `json:"manners"`
	Silence       string                                  `json:"silence"`
	SilenceLesson string                                  `json:"silenceLesson"`
	Situations    []situation                             `json:"situations"`
	News          struct {
		PartnerSteady, PartnerLoose, ChildGood, ChildBad []string
	} `json:"news"`
}

// spotlight is what the engine keeps back about the situation on the table until the player has answered.
type spotlight struct {
	hows    []string // in the order the answers are shown
	results []result
	lesson  string
	because string // of a problem: why it came
	crime   int    // the answer that is one, counted from 1, or 0
}

type owed struct {
	points int
	about  string // the title of the card it was kept back on
	text   string
}

// becomeKnown gives a player a reputation, as they arrive in The Good Life. On the day they get their dream it settles for good what kind
// of public figure they are.
func (g *Game) becomeKnown(p *Player) {
	if p.Fame == nil {
		p.Fame = &Fame{Reputation: startReputation, Past: []Appearance{}}
		g.adjust(p, g.alreadySaid(p)-p.markAgainst())
		g.log(p.ID, fmt.Sprintf("People in The Good Life have heard of %s. Reputation starts at %d.", p.Name, p.Fame.Reputation))
	}
	p.Fame.Since = g.state.TurnNo
	p.beSeen()
}

// beSeen works out what kind of public figure a player looks like today, from how they have played.
func (p *Player) beSeen() {
	f := p.Fame
	f.Style, f.Why = p.image()
	about := content().publicity.Styles[f.Style]
	f.Name, f.About = about.Name, about.About
}

// fits tells whether something that needs a partner, children or a contract abroad can happen to this player.
func (p *Player) fits(needs string) bool {
	switch needs {
	case needsPartner:
		return p.spouse() != nil
	case needsChild:
		return p.Children > 0
	case needsYoung:
		return p.Children > 1
	case needsSigned:
		return p.Contract != nil
	}
	return true
}

// named fills in the partner's name, where there is one to fill in, and what a contract abroad is for.
func (p *Player) named(text string) string {
	if c := p.Contract; c != nil {
		text = strings.NewReplacer("{here}", c.here, "{things}", c.things).Replace(text)
	}
	if x := p.spouse(); x != nil {
		return strings.ReplaceAll(text, "{partner}", x.Name)
	}
	return text
}

// invite puts a situation on the table for somebody who has their dream, wherever they have landed.
func (g *Game) invite(p *Player, space *Space) {
	s := g.decks.situations.draw()
	for !p.fits(s.Needs) || slices.Contains(p.Fame.met, s.ID) && len(p.Fame.met) < len(content().publicity.Situations)/2 {
		s = g.decks.situations.draw()
	}
	p.Fame.met = append(p.Fame.met, s.ID)
	g.question(p, s, pick(g, s.Versions), space)
}

// question puts one version of a situation to a player, with its answers in any order.
func (g *Game) question(p *Player, s situation, v version, space *Space) {
	order := g.rng.Perm(len(s.Answers))
	card := Card{Kind: kindPublicity, Title: p.named(s.Title), Body: p.named(v.Body), Publicity: &Publicity{Answers: []string{}}}
	g.spotlight = spotlight{lesson: s.Lesson}
	for at, i := range order {
		if s.Answers[i].Crime {
			g.spotlight.crime = at + 1
		}
		card.Publicity.Answers = append(card.Publicity.Answers, p.named(s.Answers[i].Label))
		g.spotlight.hows = append(g.spotlight.hows, s.Answers[i].How)
		g.spotlight.results = append(g.spotlight.results, v.Results[i])
	}
	if s.Venue && space != nil && space.Place != nil {
		card.Place = space.Place
	}
	g.helpWith(p, &card)
	g.show(p, card)
}

func (c *Card) unanswered() bool {
	return c.Publicity != nil && c.Publicity.Outcome == nil || c.Craze != nil && c.Craze.Outcome == nil || c.Repair != nil && c.Repair.Outcome == nil
}

// markAgainst is what people have not forgotten about somebody by the time they arrive in The Good Life.
func (p *Player) markAgainst() int {
	if p.Craze == nil {
		return 0
	}
	return p.Craze.Mark
}

func (g *Game) answer(p *Player, option int) error {
	card := g.state.Card
	switch {
	case g.state.Phase != phaseCard || !card.unanswered():
		return refuse("nobody is waiting for an answer")
	case p.ID != g.state.TurnID:
		return refuse("they did not ask you")
	case card.Craze != nil:
		return g.answerCraze(p, option)
	case card.Repair != nil:
		return g.mend(p, option)
	case option < 0 || option >= len(card.Publicity.Answers):
		return refuse("choose one of the answers")
	case card.Publicity.struck(option):
		return refuse("that one has been crossed out for you")
	case !card.Publicity.affordable(option, p.Cash):
		return refuse("you do not have enough cash")
	}
	switch card.Kind {
	case kindLetter:
		g.reply(p, option)
	case kindProblem:
		g.solve(p, option)
	case kindCaller:
		g.answerCaller(p, option)
	default:
		g.respond(p, option, g.spotlight.hows[option], g.spotlight.results[option], g.spotlight.lesson)
	}
	return nil
}

// affordable tells whether somebody with this much cash can give an answer. Most of them are free.
func (a *Publicity) affordable(option, cash int) bool {
	return a.Costs == nil || a.Costs[option] <= max(0, cash) // what is free stays free, whatever is owed
}

// struck reports whether an answer has been crossed out by somebody who knows better.
func (a *Publicity) struck(option int) bool { return a.Struck != nil && *a.Struck == option }

// leaveUnanswered is for somebody who ends the turn with a question still open. It never spends their money.
func (g *Game) leaveUnanswered(p *Player) {
	switch g.state.Card.Kind {
	case kindCraze:
		g.stopCraze(p)
	case kindRepair:
		g.neglect(p)
	case kindLetter:
		g.reply(p, answerLeave)
	case kindProblem:
		g.ignore(p)
	case kindCaller:
		g.answerCaller(p, -1)
	default:
		g.stayQuiet(p)
	}
}

// stayQuiet is what happens to somebody who will not answer. It is an answer.
func (g *Game) stayQuiet(p *Player) {
	c := content().publicity
	g.respond(p, -1, mannerSilence, result{Points: silencePoints, Text: c.Silence}, c.SilenceLesson)
}

func (g *Game) respond(p *Player, option int, how string, r result, lesson string) {
	card, f := g.state.Card, p.Fame
	change, style, notes := p.weigh(how, r.Points)
	if at := card.Publicity.Absent; at != nil && *at == option {
		g.goneOut(p)
	}
	less, said := g.sheltered(p, change, false)
	if said != "" {
		change, notes = less, append(notes, said)
	} else if less, softened := p.remembered(change); softened {
		change = less
		notes = append(notes, "You had given something away before anybody was watching. People remembered it, once, and it halved the damage.")
	}
	before := f.Reputation
	g.adjust(p, change)
	if change <= bigMistake {
		f.mistakes++
	}
	if how != conduct {
		f.manners = append(f.manners, how)
	}
	if r.Later != nil {
		p.quiet = append(p.quiet, card.Title)
	}
	if r.Later != nil && g.chance(r.Later.Percent) {
		f.due = append(f.due, owed{r.Later.Points, card.Title, p.named(r.Later.Text)})
	}
	card.Taken = true
	card.Publicity.Outcome = &Outcome{
		Chosen: option, Change: f.Reputation - before, Reputation: f.Reputation, Text: p.named(r.Text), Style: style, Notes: notes, Lesson: lesson,
	}
	f.Past = append(f.Past, Appearance{Turn: g.state.TurnNo, Title: card.Title, Change: f.Reputation - before, Lesson: lesson})
	if extra := len(f.Past) - maxAppearances; extra > 0 {
		f.Past = slices.Delete(f.Past, 0, extra)
	}
	g.log(p.ID, fmt.Sprintf("%s: %s. Reputation %+d, to %d.", p.Name, card.Title, f.Reputation-before, f.Reputation))
}

// weigh turns what an answer is worth to anybody into what it is worth coming from this player, today.
func (p *Player) weigh(how string, points int) (change int, style string, notes []string) {
	f := p.Fame
	m := content().publicity.Manners[f.Style][how]
	change, style, notes = points+m.Points, m.Text, []string{}
	if n := len(f.manners); how != mannerSorry && how != conduct && n >= sameAgainAfter && !slices.ContainsFunc(f.manners[n-sameAgainAfter:], func(h string) bool { return h != how }) {
		change += sameAgain
		notes = append(notes, "It is the third time running that you have answered like this. It is starting to look like an act.")
	}
	x := p.spouse()
	if change > 0 {
		if x != nil && x.is[traitCompany] == wantsCrowd[f.Style] {
			change += suitedBy
			notes = append(notes, fmt.Sprintf("%s was beside you, and the two of you balance each other.", x.Name))
		}
		if f.Reputation >= hardToImprove {
			change = (change + 1) / 2
			notes = append(notes, "People already think well of you, so it did less than it once would have.")
		}
		return change, style, notes
	}
	if change == 0 {
		return change, style, notes
	}
	if f.mistakes > 0 && !p.dreamHas(dreamForgets) {
		change -= min(f.mistakes, mostGrudge)
		notes = append(notes, "People remembered the last time, so it cost you more.")
	}
	if x != nil && x.is[traitDiscretion] && change < -1 {
		change = min(-1, change+calmedBy)
		notes = append(notes, fmt.Sprintf("%s kept calm, and kept you off the telephone. It could have been worse.", x.Name))
	}
	if how == conduct {
		change = max(-mostLost, change)
	}
	return change, style, notes
}

// worthOf is what an answer can be expected to do to a player's reputation, now and later.
func (g *Game) worthOf(p *Player, option int) int {
	r := g.spotlight.results[option]
	change, _, _ := p.weigh(g.spotlight.hows[option], r.Points)
	if r.Later != nil {
		change += r.Later.Points * r.Later.Percent / 100
	}
	return change
}

// overnight is what has reached the papers since a known player's last turn: something they hid, or something their family did.
func (g *Game) overnight(p *Player) {
	f := p.Fame
	if f == nil {
		return
	}
	f.News = nil
	if len(f.due) > 0 {
		late := f.due[0]
		f.due = f.due[1:]
		f.mistakes++
		g.makeNews(p, late.points, late.text)
		f.News.About = late.about
		return
	}
	if !p.hasDream() {
		return // the papers take no interest in a family until then
	}
	c, x := content().publicity.News, p.spouse()
	switch {
	case x != nil && g.chance(partnerNews):
		if x.is[traitDiscretion] {
			g.makeNews(p, 2, pick(g, c.PartnerSteady))
		} else {
			g.familyNews(p, -3, pick(g, c.PartnerLoose))
		}
	case p.Children > 0 && g.chance(childNews):
		if g.chance(childDoesYouGood) {
			g.makeNews(p, 2, pick(g, c.ChildGood))
		} else {
			g.familyNews(p, -3, pick(g, c.ChildBad))
		}
	}
}

// familyNews is what a family has done to a name, unless a dream keeps it out of the papers.
func (g *Game) familyNews(p *Player, change int, text string) {
	if change, _ = g.sheltered(p, change, true); change != 0 {
		g.makeNews(p, change, text)
	}
}

// comeClean brings out the first thing that a known player has hidden for as long as the game lasted.
func (g *Game) comeClean(p *Player) bool {
	if p.Fame == nil || len(p.Fame.due) == 0 {
		return false
	}
	late := p.Fame.due[0]
	p.Fame.due = p.Fame.due[1:]
	g.makeNews(p, late.points, late.text)
	p.Fame.News.About = late.about
	return true
}

func (g *Game) makeNews(p *Player, change int, text string) {
	before := p.Fame.Reputation
	g.adjust(p, change)
	p.Fame.News = &FameNews{Text: p.named(text), Change: p.Fame.Reputation - before}
	// The words are written to the player they happened to, and the log is read by everybody.
	g.log(p.ID, fmt.Sprintf("%s is in the news, and was told: “%s” Reputation %+d, to %d.", p.Name, p.Fame.News.Text, p.Fame.News.Change, p.Fame.Reputation))
}
