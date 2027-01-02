package game

import (
	"fmt"
	"slices"
	"strings"
)

// openLobby resets everything except who is here and what they chose.
func (g *Game) openLobby() {
	s := &g.state
	s.Phase, s.TurnID, s.TurnNo, s.WinnerID, s.Deadline = phaseLobby, "", 0, "", 0
	s.Card, s.LastRoll, s.Winner = nil, nil, nil
	s.Closing, s.Scores = nil, []Score{}
	s.Legacy, s.World, g.craze = nil, nil, crazeSecret{}
	g.clearRows()
	s.Quarters, s.Landmarks, s.TownSeed, s.Streets = nil, nil, 0, 0
	s.Race.Round, s.Race.Second, g.seconds, g.firstOut, g.dreamt = 0, false, 0, 0, false
	g.plant()
	s.Waiting, s.Log = []string{}, []LogEntry{}
	g.court = newCourtroom(g.court.last)
	s.Happenings, s.Suits, s.Tickers, s.House = []Happening{}, []Suit{}, nil, 0
	s.Call, s.CallIn, s.Result, s.Encore = nil, 0, nil, nil
	g.after, g.unjudged = afterwards{}, false
	g.lately.turnOver()
	s.Companies, s.Endings, s.Rates = []Listing{}, []Ending{}, nil
	s.Dreams = slices.Clone(content().dreams)
	s.Inner = buildInner()
	g.layOuter()
	for i, p := range s.Players {
		s.Players[i] = freshPlayer(*p)
	}
}

func freshPlayer(p Player) *Player {
	return &Player{
		ID: p.ID, Name: p.GivenName(), Colour: p.Colour, Piece: p.Piece, Bot: p.Bot, Connected: p.Connected, Ready: p.Bot, DreamID: p.DreamID,
		Ring: ringInner, Loans: []Loan{}, Holdings: []Holding{}, Stamps: []Stamp{}, CashMoves: []CashMove{}, Rate: startRate, Credit: newCredit(),
		Insurance: Insurance{Policies: []Policy{}, Past: []PastCover{}}, Relying: []Relying{}, letters: map[string]string{},
	}
}

// Start deals out jobs, shuffles the turn order and begins the first turn.
func (g *Game) Start(by string) error {
	if g.state.Phase != phaseLobby {
		return fmt.Errorf("%w: this game is already under way", ErrStarted)
	}
	if by == "" || by != g.state.HostID {
		return refuse("only the host can start the game")
	}
	if len(g.state.Players) < MinPlayers {
		return refuse("you need at least two players, and a bot counts")
	}
	if choosing := g.StillChoosing(); len(choosing) > 0 {
		return refuse("%s is not ready yet, so wait for them or start without them", choosing[0].Name)
	}
	g.state.Dreams = g.seatedDreams()
	g.shuffleDecks()
	g.words.turnOver()
	g.dinners.turnOver()
	g.openMarket()
	g.declined = map[string][]Policy{}
	g.shuffleSellers()
	g.ventures = newDeck(content().approach.Ventures, g.rng)
	g.openBank()
	g.rng.Shuffle(len(g.state.Players), func(i, j int) {
		g.state.Players[i], g.state.Players[j] = g.state.Players[j], g.state.Players[i]
	})
	g.dealStreets()
	g.layQuarters()
	g.drawLandmarks()
	for _, p := range g.state.Players {
		p.Ready = false // it has done its work
		p.takeJob(g.decks.professions.draw())
		if g.state.Race.HeadStart {
			g.headStart(p)
		}
		g.log(p.ID, fmt.Sprintf("%s starts out as %s.", p.Name, withArticle(p.Profession)))
	}
	g.shorten()
	for _, p := range g.state.Players {
		if !p.Connected {
			p.startMissing() // they dropped in the lobby, and the game begins without them
		}
	}
	g.state.Race.Round, g.state.Race.Choices = 1, nil
	g.beginTurn(0)
	g.keepScore()
	return nil
}

// StillChoosing is everybody the start has to wait for. The host is ready once they press start, and nobody who has lost their
// connection can hold up the rest.
func (g *Game) StillChoosing() []*Player {
	var choosing []*Player
	for _, p := range g.state.Players {
		if !p.Ready && p.Connected && p.ID != g.state.HostID {
			choosing = append(choosing, p)
		}
	}
	return choosing
}

// Rematch returns a finished game to the lobby with the same players, dreams and pieces.
func (g *Game) Rematch(by string) error {
	if g.state.Phase != phaseOver {
		return refuse("finish this game first")
	}
	if by == "" || by != g.state.HostID {
		return refuse("only the host can set up a rematch")
	}
	if g.Watching() {
		return g.stillWatching()
	}
	g.openLobby()
	return nil
}

func (g *Game) shuffleDecks() {
	c := content()
	g.decks = decks{
		professions: newDeck(c.professions, g.rng),
		small:       newDeck(c.small, g.rng),
		big:         freshDeck(g, c.big, deal.name),
		market:      newDeck(c.market, g.rng),
		bills:       newDeck(c.bills, g.rng),
		splurges:    newDeck(g.placesOffBoard(), g.rng),
		startUps:    newDeck(slices.DeleteFunc(slices.Clone(c.small), func(d deal) bool { return d.Kind != kindBusiness }), g.rng),
		company:     map[int]*deck[companyEvent]{},
		plans:       newDeck(c.insurance, g.rng),
		stays:       newDeck(c.residency.Grind, g.rng),
		suites:      newDeck(c.residency.GoodLife, g.rng),
		people:      newDeck(c.romance.People, g.rng),
		situations:  newDeck(c.publicity.Situations, g.rng),
		bigDeals:    freshDeck(g, c.goodDeals, bigDeal.name),
		hobbies:     newDeck(c.hobbies, g.rng),
	}
	for stage := stageStartUp; stage <= stageListed; stage++ {
		events := slices.DeleteFunc(slices.Clone(c.company), func(e companyEvent) bool { return e.Stage != stage })
		g.decks.company[stage] = newDeck(events, g.rng)
	}
}

// Better paid jobs have dearer lives, so without extra savings they are harder to leave. Each pound of salary a month above paidWellFrom
// comes with extraPercent of a pound more, and each above paidBestFrom with as much again.
const (
	paidWellFrom = 4_000
	paidBestFrom = 6_000
	extraPercent = 150
)

// startingCash is only for the first day. A fresh start gives back the ordinary savings, or going under would pay the best paid.
func (job profession) startingCash() int {
	return job.Savings + (max(0, job.Salary-paidWellFrom)+max(0, job.Salary-paidBestFrom))*extraPercent/100
}

func (p *Player) takeJob(job profession) {
	p.Cash = job.startingCash()
	p.doJob(job)
}

// doJob has somebody live as whoever does this job, with its pay, its bills and the loans that come with it.
func (p *Player) doJob(job profession) {
	p.Profession, p.Home = job.Name, 0
	p.Salary, p.Tax, p.Living, p.PerChild = job.Salary, job.Tax, job.Living, job.PerChild
	p.Loans = slices.Clone(job.Loans)
	if home := p.loan(homeLoanID); home != nil {
		p.Home = home.Balance * 5 / 4 // bought with a fifth down
	}
	p.refresh()
	p.Style, _ = p.image()
}

func lowerFirst(s string) string { return strings.ToLower(s[:1]) + s[1:] }

// withArticle fits a job title into a sentence: "a vet", "an electrician", "a GP".
func withArticle(title string) string {
	if strings.ToUpper(title) != title {
		title = lowerFirst(title)
	}
	if strings.ContainsAny(title[:1], "aeio") {
		return "an " + title
	}
	return "a " + title
}
