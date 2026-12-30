package game

// The three lengths a table may choose from.
const (
	raceShort  = "short"
	raceNormal = "normal"
	raceLong   = "long"
)

const (
	flagStep = 5 // points that the flag comes closer by, once it walks

	secondTurnsUntil = 90 // percent of what somebody in The Grind spends that their things may pay before one turn a round is enough
	manyPlayers      = 5  // from here on, the last two in The Grind have second turns, and not only the last one
)

// course is where the flag stands for a table, and the round from which it walks towards everybody.
type course struct{ flag, walks int }

// courses are for 2, 3, 4, 5 and 6 players.
//
// The flags are for the points there are today. Quarters and landmarks will bring more, and then they have to be chosen again.
var courses = map[string][maxPlayers - MinPlayers + 1]course{
	raceShort:  {{60, 52}, {60, 48}, {60, 46}, {60, 43}, {60, 40}},
	raceNormal: {{75, 72}, {75, 66}, {75, 62}, {75, 59}, {75, 56}},
	raceLong:   {{90, 98}, {90, 90}, {90, 86}, {90, 82}, {90, 78}},
}

// plant puts the flag where it belongs for the length the table has chosen and how many are playing. It is fixed once the game starts.
func (g *Game) plant() {
	r := &g.state.Race
	at := courses[r.Length][min(maxPlayers, max(MinPlayers, len(g.state.Players)))-MinPlayers]
	r.Flag, r.Planted, r.Walks = at.flag, at.flag, at.walks
}

// SetLength chooses how long the race is to be. Everybody has to say again that they are ready, since it is not what they said yes to.
func (g *Game) SetLength(by, length string) error {
	if err := g.hostInLobby(by); err != nil {
		return err
	}
	if _, known := courses[length]; !known {
		return refuse("choose short, normal or long")
	}
	if length != g.state.Race.Length {
		g.state.Race.Length = length
		g.plant()
		g.askAgain()
	}
	return nil
}

// SetHeadStart chooses whether everybody begins with two things that already pay them.
func (g *Game) SetHeadStart(by string, on bool) error {
	if err := g.hostInLobby(by); err != nil {
		return err
	}
	if on != g.state.Race.HeadStart {
		g.state.Race.HeadStart = on
		g.askAgain()
	}
	return nil
}

func (g *Game) hostInLobby(id string) error {
	if _, err := g.lobbyPlayer(id); err != nil {
		return err
	}
	if id != g.state.HostID {
		return refuse("only the host can change that")
	}
	return nil
}

func (g *Game) askAgain() {
	for _, p := range g.state.Players {
		p.Ready = p.Bot
	}
}

// lookForTarget calls the last lap once anybody has reached the flag. It looks as each turn ends, before anything knows whether a new
// round begins, or somebody in the last seat would bring everybody one round too many.
func (g *Game) lookForTarget() {
	s := &g.state
	if g.closing() || len(s.Players) == 0 {
		return
	}
	if first := g.standings()[0]; first.Total >= s.Race.Flag {
		g.startClosing(closingFlag, first.PlayerID)
	}
}

// walkFlag brings the flag closer at the start of a round in a game that has gone on for very long, so that every game ends.
func (g *Game) walkFlag() {
	r := &g.state.Race
	if g.closing() || r.Round < r.Walks {
		return
	}
	r.Flag = max(0, r.Flag-flagStep)
	switch {
	case r.Flag == 0:
		g.startClosing(closingLate, "")
	case r.Round == r.Walks:
		g.log("", "The evening is getting on, so the flag has begun to walk towards you: five points closer every round.")
	}
}

// turnsTaken counts turns with a second one left out, so that a round is one for each player, whoever has two.
func (g *Game) turnsTaken() int { return g.state.TurnNo - g.seconds }

// goesAgain tells whether somebody who has just had their first turn of a round has another. It is for whoever is last in The Grind, until
// they are nearly out: with no end to it they could sit there buying cheap things that will pay a hundred times as much outside.
func (g *Game) goesAgain(p *Player) bool {
	if p == nil || p.Ring != ringInner || g.state.Encore != nil || g.lastLap() {
		return false
	}
	inside, most := 0, 1
	for _, o := range g.state.Players {
		if o.Ring == ringInner {
			inside++
		}
	}
	if len(g.state.Players) >= manyPlayers {
		most = 2
	}
	return inside < len(g.state.Players) && inside <= most && p.Finances.Passive*100 < p.Finances.Expenses*secondTurnsUntil
}
