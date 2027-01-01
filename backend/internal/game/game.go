package game

import (
	"math/rand/v2"
	"slices"
)

// Game is one room's rules and state. It is not safe for concurrent use; the room locks.
type Game struct {
	state     State
	rng       *rand.Rand
	decks     decks
	investor  investorDecks
	outlooks  []outlook           // one for each of state.Companies
	round     int                 // times news has been published
	seconds   int                 // second turns so far
	firstOut  int                 // the round in which somebody first left The Grind, or 0
	dreamt    bool                // somebody has bought their dream, even if they have since left
	declined  map[string][]Policy // cover each player turned down, followed for hindsight
	haggling  hagglingDecks
	seller    *seller // behind the deal on the table, if there is one
	ventures  *deck[moment]
	truth     approachTruth // about the stranger's offer on the table, if there is one
	dealt     dealTruth     // about the big deal on the table, if there is one
	advice    advice        // about tax, while somebody is suggesting something
	evening   evening       // about the casino, while somebody is there
	spotlight spotlight     // about the situation on the table, if there is one
	letter    letterTruth   // about the letter on the table, if there is one
	mending   mendingTruth  // about what needs mending on the table, if anything does
	craze     crazeSecret
	rows      rowSecret
	rates     ratesDecks
	heating   bool // whether the central bank is likelier to raise its rate than cut it
	// lastID numbers cards, holdings, rolls and log entries. It survives a rematch so clients never see a repeat.
	lastID int
	told   telling
	court  courtroom
	after  afterwards
	lately memory
	words  wordings
	office office

	standingIn bool // the move under way is made for somebody who is not making their own
	unjudged   bool // the judge of how well everybody chose broke down, so nobody has a report from this game
}

type decks struct {
	professions *deck[profession]
	small       *deck[deal]
	big         *deck[deal]
	market      *deck[marketOffer]
	bills       *deck[bill]
	splurges    *deck[Place]
	startUps    *deck[deal]
	company     map[int]*deck[companyEvent] // by the stage of the business
	plans       *deck[plan]
	stays       *deck[stayReason] // reasons to live in a hotel, in The Grind and then in The Good Life
	suites      *deck[stayReason]
	people      *deck[person]
	situations  *deck[situation]
	bigDeals    *deck[bigDeal]
	hobbies     *deck[hobby]
}

// New opens a room in the lobby. The generator is injected so tests can replay a game.
func New(code string, rng *rand.Rand) *Game {
	g := &Game{rng: rng}
	g.state = State{Code: code, Players: []*Player{}}
	g.state.Race = Race{Length: raceNormal, HeadStart: true, Worth: worth(MinPlayers, raceNormal)}
	g.openLobby()
	return g
}

// State is the live state, with everything in it. What goes to clients is Public and Private.
func (g *Game) State() *State { return &g.state }

// SetDeadline records when the server will act for whoever is holding things up.
func (g *Game) SetDeadline(unixMs int64) { g.state.Deadline = unixMs }

// SetPause records a pause, or one being asked for. It never affects the rules: the room makes no moves until it is over.
func (g *Game) SetPause(pause *Pause) { g.state.Pause = pause }

// SetTownSeed gives this game the number that its towns are drawn from. It never affects the rules.
func (g *Game) SetTownSeed(seed uint32) { g.state.TownSeed = seed }

// Pending lists the players the game is waiting on.
func (g *Game) Pending() []string {
	switch g.state.Phase {
	case phaseRoll, phaseChoose:
		return []string{g.state.TurnID}
	case phaseCard:
		return slices.Clone(g.state.Waiting)
	}
	return []string{}
}

func (g *Game) nextID() int {
	g.lastID++
	return g.lastID
}

func (g *Game) player(id string) *Player {
	if i := g.indexOf(id); i >= 0 {
		return g.state.Players[i]
	}
	return nil
}

func (g *Game) indexOf(id string) int {
	return slices.IndexFunc(g.state.Players, func(p *Player) bool { return p.ID == id })
}

func (g *Game) inPlay() bool {
	return g.state.Phase != phaseLobby && g.state.Phase != phaseOver
}

// log records a full sentence, name included, so entries still read well after a player leaves.
func (g *Game) log(playerID, text string) {
	g.state.Log = append(g.state.Log, LogEntry{Seq: g.nextID(), PlayerID: playerID, Text: text})
	if extra := len(g.state.Log) - maxLogEntries; extra > 0 {
		g.state.Log = slices.Delete(g.state.Log, 0, extra)
	}
}
