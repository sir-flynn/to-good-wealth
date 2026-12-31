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
	manyPlayers      = 5  // from here on, the last two in The Grind have second turns and not only the last one, and quarters are worth less
)

// course is where the flag stands for a table, the round from which it walks towards everybody, and how many rounds the middle game takes.
type course struct{ flag, walks, rounds int }

// courses are for 2, 3, 4, 5 and 6 players.
//
// The flags were chosen from games that no flag ended, 1,200 for each size of table, so that each length takes about as long as it should
// with the points there are. More points mean choosing them again. The walk begins a few rounds after the slowest twentieth would be done.
var courses = map[string][maxPlayers - MinPlayers + 1]course{
	raceShort:  {{65, 66, 46}, {65, 58, 43}, {65, 54, 41}, {65, 52, 39}, {65, 49, 38}},
	raceNormal: {{80, 78, 55}, {80, 71, 52}, {80, 66, 50}, {80, 64, 48}, {80, 61, 47}},
	raceLong:   {{95, 95, 65}, {95, 90, 62}, {95, 90, 60}, {95, 89, 59}, {95, 88, 59}},
}

var lengths = []string{raceShort, raceNormal, raceLong}

// slowerStart is how many rounds later the walk begins where nobody has the running start, since The Grind takes that much longer.
var slowerStart = [maxPlayers - MinPlayers + 1]int{17, 13, 12, 11, 10}

// longerGame is how many rounds the middle game takes besides, for the same reason.
var longerGame = [maxPlayers - MinPlayers + 1]int{10, 9, 8, 8, 7}

const (
	secondsATurn = 35 // for a person. Nobody has timed it yet
	botSeconds   = 8
)

// courseFor is what a length comes to for as many as are playing.
func (g *Game) courseFor(length string) Course {
	people, bots := 0, 0
	for _, p := range g.state.Players {
		if p.Bot {
			bots++
		} else {
			people++
		}
	}
	size := min(maxPlayers, max(MinPlayers, people+bots)) - MinPlayers
	at := courses[length][size]
	if !g.state.Race.HeadStart {
		at.walks += slowerStart[size]
		at.rounds += longerGame[size]
	}
	people = max(people, MinPlayers-bots) // whoever sits alone is waiting for somebody
	return Course{Length: length, Flag: at.flag, Walks: at.walks, Rounds: at.rounds, Minutes: at.rounds * (people*secondsATurn + bots*botSeconds) / 60}
}

// plant puts the flag where it belongs for the length the table has chosen and how many are playing. It is fixed once the game starts.
func (g *Game) plant() {
	r := &g.state.Race
	at := g.courseFor(r.Length)
	r.Worth = worth(len(g.state.Players))
	r.Flag, r.Planted, r.Walks, r.Rounds = at.Flag, at.Flag, at.Walks, at.Rounds
	r.Choices = make([]Course, 0, len(lengths))
	for _, length := range lengths {
		r.Choices = append(r.Choices, g.courseFor(length))
	}
}

// SetPace tells everybody about how long there is to go, from how long this table's own rounds take. Nothing is said once the game has
// gone on for longer than most do, or the end is in sight.
func (g *Game) SetPace(secondsARound int) {
	r := &g.state.Race
	if r.Minutes = 0; g.inPlay() && !g.closing() {
		r.Minutes = max(0, r.Rounds-r.Round+1) * secondsARound / 60
	}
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
		g.plant()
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
	g.seeComebacks() // the move that ended the turn may have completed one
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
	if r.Flag > 0 {
		g.tell(Happening{Kind: saysFlagWalks, Amount: r.Flag})
	}
	switch {
	case r.Flag == 0:
		g.startClosing(closingLate, "")
	case r.Round == r.Walks:
		g.log("", "The evening is getting on, so the flag has begun to walk towards you: five points closer every round.")
	}
}

// turnsTaken counts turns with a second one left out, so that a round is one for each player, whoever has two.
func (g *Game) turnsTaken() int { return g.state.TurnNo - g.seconds }

// goesAgain tells whether somebody who has just had their first turn of a round has another. It is for whoever has the last round alone, and
// for whoever is last in The Grind until they are nearly out: with no end to it they could sit there buying cheap things that will pay a
// hundred times as much outside.
func (g *Game) goesAgain(p *Player) bool {
	if p == nil || g.state.Encore != nil {
		return false
	}
	if g.hasRoundAlone(p) {
		return true
	}
	if p.Ring != ringInner || g.lastLap() {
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
