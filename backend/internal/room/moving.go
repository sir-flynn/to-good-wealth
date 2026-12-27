package room

import (
	"errors"
	"log/slog"
	"slices"

	"github.com/sir-flynn/to-good-wealth/backend/internal/game"
)

// Guest is one place at a table that moves to another release: who it is and what they chose. The two releases may differ,
// so fields may be added but never change their meaning.
type Guest struct {
	Name   string `json:"name"`
	Bot    bool   `json:"bot"`
	Dream  string `json:"dream"`
	Piece  string `json:"piece"`
	Colour string `json:"colour"`
}

// Booking is where a table has gone, with a token for each guest in the order they were given. Bots get an empty one.
type Booking struct {
	Code   string   `json:"code"`
	Tokens []string `json:"tokens"`
}

// Host takes in tables from an older release. It must answer quickly or fail, because the table waits.
type Host func(guests []Guest) (Booking, error)

type movedMessage struct {
	Type  string `json:"type"`
	Code  string `json:"code"`
	Token string `json:"token"`
}

var errOddTable = errors.New("a table needs between one and six guests, at least one of them human")

// Retire sends tables to a newer release from now on, when they ask to play again. A lobby stays, because its host may
// already have shared the code.
func (m *Manager) Retire(next Host) {
	m.mu.Lock()
	defer m.mu.Unlock()
	m.next = next
}

func (m *Manager) nextHost() Host {
	m.mu.Lock()
	defer m.mu.Unlock()
	return m.next
}

// Warn shows everybody a message.
func (m *Manager) Warn(message string) {
	data := encode(warning{"error", "closing", message})
	for _, r := range m.all() {
		_ = r.locked(func() error {
			for _, s := range r.seats {
				if s.client != nil {
					s.client.Send(data)
				}
			}
			return nil
		})
	}
}

type warning struct {
	Type    string `json:"type"`
	Code    string `json:"code"`
	Message string `json:"message"`
}

// TakeIn opens a lobby for a table from an older release. Nobody is connected to it yet: each guest comes with their token.
func (m *Manager) TakeIn(guests []Guest) (Booking, error) {
	if len(guests) == 0 || len(guests) > 6 || !slices.ContainsFunc(guests, func(g Guest) bool { return !g.Bot }) {
		return Booking{}, errOddTable
	}
	r, err := m.open(func() {})
	if err != nil {
		return Booking{}, err
	}
	booking := Booking{Code: r.code}
	err = r.locked(func() error {
		for _, guest := range guests {
			token, err := r.expect(guest)
			if err != nil {
				return err
			}
			booking.Tokens = append(booking.Tokens, token)
		}
		r.touch()
		r.commit()
		return nil
	})
	if err != nil {
		r.shut()
		return Booking{}, err
	}
	return booking, nil
}

// expect seats a guest who has yet to arrive. A dream or piece this release does not have leaves them with another.
func (r *Room) expect(guest Guest) (token string, err error) {
	if guest.Bot {
		if err := r.addBot(); err != nil {
			return "", err
		}
	} else {
		name, err := cleanName(guest.Name)
		if err != nil {
			return "", err
		}
		id := r.nextID()
		if err := r.game.AddPlayer(id, uniqueName(r.game.State(), name), false); err != nil {
			return "", err
		}
		r.game.SetConnected(id, false)
		token = newToken()
		r.seats[id] = &seat{token: token}
	}
	players := r.game.State().Players
	id := players[len(players)-1].ID
	_ = r.game.SetDream(id, guest.Dream)
	_ = r.game.SetPiece(id, guest.Piece, guest.Colour)
	return token, nil
}

// moveOn sends a table whose game is over to the newer release, if there is one and it has room.
func (r *Room) moveOn() bool {
	next := r.next()
	state := r.game.State()
	if next == nil || state.Phase != "over" {
		return false
	}
	players := slices.Clone(state.Players)
	slices.SortStableFunc(players, func(a, b *game.Player) int { return hostFirst(state.HostID, a, b) })
	guests := make([]Guest, len(players))
	for i, p := range players {
		guests[i] = Guest{p.Name, p.Bot, p.DreamID, p.Piece, p.Colour}
	}
	booking, err := next(guests)
	if err != nil || len(booking.Tokens) != len(guests) {
		slog.Warn("a table could not move to the newer release, so it stays", "error", err)
		return false
	}
	r.turn.disarm()
	r.later.disarm()
	r.moved = map[string][]byte{}
	for i, p := range players {
		if s := r.seats[p.ID]; s != nil {
			s.gone.disarm()
			r.moved[p.ID] = encode(movedMessage{"moved", booking.Code, booking.Tokens[i]})
		}
	}
	for id, s := range r.seats { // only now, because the room closes when the last one has heard
		if s.client != nil {
			_ = r.redirect(id, s.client)
		}
	}
	if !r.closed {
		r.arm(&r.empty, r.timings.Empty, r.close) // for anybody who is away just now
	}
	return true
}

// hostFirst, because the first human to be seated becomes the host.
func hostFirst(hostID string, a, b *game.Player) int {
	switch {
	case a.ID == hostID && b.ID != hostID:
		return -1
	case b.ID == hostID && a.ID != hostID:
		return 1
	}
	return 0
}

// redirect tells a client where their table went. The room closes once everybody has heard.
func (r *Room) redirect(id string, client Client) error {
	client.Send(r.moved[id])
	r.seats[id].client = nil
	delete(r.moved, id)
	if len(r.moved) == 0 {
		r.close()
	}
	return nil
}

// moveOn is for a player asking on behalf of the table.
func (s *Session) moveOn() (moved bool) {
	_ = s.withSeat(func(*seat) error {
		state := s.room.game.State()
		if host := s.room.seats[state.HostID]; state.HostID == s.playerID || host == nil || host.client == nil {
			moved = s.room.moveOn()
		}
		return nil
	})
	return moved
}
