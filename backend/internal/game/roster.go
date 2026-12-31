package game

import (
	"fmt"
	"slices"
	"strings"
)

// AddPlayer seats someone in the lobby with a free colour, an unused piece and a dream nobody else has.
func (g *Game) AddPlayer(id, name string, bot bool) error {
	name = strings.TrimSpace(name)
	switch {
	case g.state.Phase != phaseLobby:
		return fmt.Errorf("%w: this game is already under way", ErrStarted)
	case len(g.state.Players) >= maxPlayers:
		return fmt.Errorf("%w: all six seats are taken", ErrRoomFull)
	case id == "" || name == "":
		return refuse("every player needs a name")
	case g.player(id) != nil:
		return refuse("you are already in this room")
	}
	g.state.Players = append(g.state.Players, freshPlayer(Player{
		ID: id, Name: name, Bot: bot, Connected: true,
		Colour: g.freeColour(), Piece: g.unusedPiece(), DreamID: g.unchosenDream(),
	}))
	if g.state.HostID == "" && !bot {
		g.state.HostID = id
	}
	g.plant()
	return nil
}

func (g *Game) freeColour() string {
	i := slices.IndexFunc(Colours, func(c string) bool { return !g.colourTaken(c, "") })
	return Colours[i]
}

func (g *Game) colourTaken(colour, exceptID string) bool {
	return slices.ContainsFunc(g.state.Players, func(p *Player) bool { return p.Colour == colour && p.ID != exceptID })
}

func (g *Game) unusedPiece() string {
	free := slices.DeleteFunc(slices.Clone(Pieces), func(piece string) bool {
		return slices.ContainsFunc(g.state.Players, func(p *Player) bool { return p.Piece == piece })
	})
	return free[g.rng.IntN(len(free))]
}

// SetDream changes what a player is saving for. Lobby only.
func (g *Game) SetDream(id, dreamID string) error {
	p, err := g.lobbyPlayer(id)
	if err != nil {
		return err
	}
	d := g.dream(dreamID)
	if d == nil {
		return refuse("that dream is not in the catalogue")
	}
	g.chooseDream(p, d)
	return nil
}

// SetPiece changes a player's piece and colour. Lobby only; pieces may repeat, colours may not.
func (g *Game) SetPiece(id, piece, colour string) error {
	p, err := g.lobbyPlayer(id)
	switch {
	case err != nil:
		return err
	case !slices.Contains(Pieces, piece):
		return refuse("that piece is not in the box")
	case !slices.Contains(Colours, colour):
		return refuse("that colour is not in the box")
	case g.colourTaken(colour, id):
		return refuse("somebody already has that colour")
	}
	p.Piece, p.Colour = piece, colour
	return nil
}

// SetReady notes that a person has finished choosing, or has not after all. Lobby only.
func (g *Game) SetReady(id string, on bool) error {
	p, err := g.lobbyPlayer(id)
	if err != nil {
		return err
	}
	p.Ready = on
	return nil
}

func (g *Game) lobbyPlayer(id string) (*Player, error) {
	p := g.player(id)
	if p == nil {
		return nil, refuse("you are not in this room")
	}
	if g.state.Phase != phaseLobby {
		return nil, refuse("that can only be changed in the lobby")
	}
	return p, nil
}

// RemovePlayer takes someone out in any phase. Whoever is left plays on, even alone.
func (g *Game) RemovePlayer(id string) {
	i := g.indexOf(id)
	if i < 0 {
		return
	}
	s := &g.state
	g.told.newMove()
	leaver := s.Players[i]
	s.Players = slices.Delete(s.Players, i, i+1)
	g.freeStakes(id)
	g.forgetGiver(id)
	if s.HostID == id {
		g.passHost()
	}
	if s.LastRoll != nil && s.LastRoll.PlayerID == id {
		s.LastRoll = nil
	}
	if s.Phase == phaseLobby {
		g.plant()
		return
	}
	g.leaveContract(id)
	g.leaveCourt(id) // even once the game is over, since the table may play on
	for _, gr := range leaver.Grounds {
		delete(g.court.facts, gr.ID)
	}
	if s.Phase == phaseOver {
		g.lookedAway(id)
		return
	}
	g.noteLeaver(leaver)
	g.log("", fmt.Sprintf("%s has left the game.", leaver.Name))
	switch {
	case len(s.Players) == 0:
		s.Phase, s.TurnID, s.Card, s.Waiting = phaseOver, "", nil, []string{}
	case g.lastQuestion():
		if s.TurnID == id {
			s.TurnID = s.Players[0].ID // there are no more turns, but every page looks for whoever has it
		}
		g.stopWaitingFor(id)
	case s.TurnID == id:
		g.handOver(i, i == 0, false) // their round had already begun
	case s.Phase == phaseCard:
		g.stopWaitingFor(id)
	}
	g.takeStock(id)
}

func (g *Game) freeStakes(id string) {
	for i := range g.state.Outer {
		if g.state.Outer[i].OwnerID == id {
			g.state.Outer[i].OwnerID = ""
		}
	}
	if g.state.Card != nil && g.state.Card.OwnerID == id {
		g.state.Card.OwnerID = ""
	}
}

// passHost prefers a human who is connected, then any human. A room of bots has no host.
func (g *Game) passHost() {
	g.state.HostID = ""
	for _, p := range g.state.Players {
		if p.Bot {
			continue
		}
		if p.Connected {
			g.state.HostID = p.ID
			return
		}
		if g.state.HostID == "" {
			g.state.HostID = p.ID
		}
	}
}
