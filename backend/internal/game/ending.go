package game

// afterwards is what the engine keeps to itself about how the game ends, and about playing on after that.
type afterwards struct {
	leavers []leaver // while the game was on, in the order they went
	saved   *savedResult
	backed  bool     // everybody has been asked about their last money
	opened  []Opened // the quarters, once the final count has opened them
}

type leaver struct {
	id, name string
	bot      bool
}

// savedResult is what the board said on the day, for when the table stops playing on. The scores themselves are in Result.
type savedResult struct {
	winnerID string
	winner   *Winner
	closing  *Closing
}

// endingContent is every word of the end. {name} is the player, {other} somebody else at the table and {thing} what they own.
type endingContent struct {
	Last struct {
		Title   string   `json:"title"`
		Body    string   `json:"body"`
		Answers []string `json:"answers"` // for the log, in the order of lastChoices
	} `json:"last"`
	Epilogues map[string][]string `json:"epilogues"` // by the fact they come from
	Leavers   []string            `json:"leavers"`
	Postcards []string            `json:"postcards"` // with {years}
	Empty     []string            `json:"empty"`     // the same, for somebody who owns nothing
}

// closing reports whether the end is in sight, or has already been and the table is playing on.
func (g *Game) closing() bool { return g.state.Closing != nil || g.state.Encore != nil }

// people are the players who are not bots.
func (g *Game) people() []*Player {
	var people []*Player
	for _, p := range g.state.Players {
		if !p.Bot {
			people = append(people, p)
		}
	}
	return people
}

// present are the people who are connected, by id.
func (g *Game) present() []string {
	here := []string{}
	for _, p := range g.people() {
		if p.Connected {
			here = append(here, p.ID)
		}
	}
	return here
}

// noteLeaver remembers somebody for a kind word in the finale, and never forgets that a person once sat there.
func (g *Game) noteLeaver(p *Player) {
	if g.state.Encore == nil {
		g.after.leavers = append(g.after.leavers, leaver{id: p.ID, name: p.Name, bot: p.Bot})
	}
}
