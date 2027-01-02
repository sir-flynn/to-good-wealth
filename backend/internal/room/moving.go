package room

import (
	"errors"
	"log/slog"
	"slices"

	"github.com/sir-flynn/to-good-wealth/backend/internal/game"
)

// Table is what a newer release needs to know to take in a table. The two releases may differ, so fields may be added but
// never change their meaning.
type Table struct {
	From   string  `json:"from"` // the code of the room they are leaving
	Guests []Guest `json:"guests"`
}

// Guest is one place at a table that moves: who it is and what they chose.
type Guest struct {
	Name   string `json:"name"`
	Bot    bool   `json:"bot"`
	Dream  string `json:"dream"`
	Piece  string `json:"piece"`
	Colour string `json:"colour"`
	Token  string `json:"token,omitempty"` // for the seat they are leaving
}

// Booking is where a table has gone, with a new token for each guest in the order they were given. Bots get an empty one.
type Booking struct {
	Code   string   `json:"code"`
	Tokens []string `json:"tokens"`
}

// Host takes in tables from an older release. It must answer quickly or fail, because the table waits.
type Host func(Table) (Booking, error)

// forward is what is left of a room whose table has moved. Both releases keep it, because somebody may come back with the
// old code long after, and the older one may have closed by then.
type forward struct {
	code  string
	seats map[string]string // new tokens by old
}

// Moved answers somebody who asks for a room whose table has moved. Without a token they had no seat there.
type Moved struct{ Code, Token string }

func (m *Moved) Error() string { return "the table has moved to another room" }

// Message is what to send them.
func (m *Moved) Message() []byte { return encode(movedMessage{"moved", m.Code, m.Token}) }

type movedMessage struct {
	Type  string `json:"type"`
	Code  string `json:"code"`
	Token string `json:"token"`
}

type warningMessage struct {
	Type    string `json:"type"`
	Code    string `json:"code"`
	Message string `json:"message"`
}

var (
	errOddTable   = errors.New("a table needs between one and six guests, at least one of them human")
	errOddBooking = errors.New("the newer release did not give everybody a seat")
)

// Retire opens no more rooms, and sends tables to a newer release from now on when they ask to play again. A lobby stays,
// because its host may already have shared the code.
func (m *Manager) Retire(next Host) {
	m.mu.Lock()
	defer m.mu.Unlock()
	m.next = next
}

func (m *Manager) retired() bool {
	m.mu.Lock()
	defer m.mu.Unlock()
	return m.next != nil
}

// Warn shows a message to everybody here, and to whoever takes a seat later.
func (m *Manager) Warn(message string) {
	data := encode(warningMessage{"error", "closing", message})
	m.mu.Lock()
	m.warning = data // first, so that nobody can arrive in between and miss it
	m.mu.Unlock()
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

func (m *Manager) currentWarning() []byte {
	m.mu.Lock()
	defer m.mu.Unlock()
	return m.warning
}

// TakeIn opens a lobby for a table from an older release. Nobody is connected to it yet: each guest comes with their token.
// The room counts towards no visitor's limit: it was counted when it was created, and it took a whole game to get here.
func (m *Manager) TakeIn(table Table) (Booking, error) {
	guests := table.Guests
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
	m.remember(table, booking)
	return booking, nil
}

// expect seats a guest who has yet to arrive. A dream or piece this release does not have leaves them with another.
func (r *Room) expect(guest Guest) (token string, err error) {
	name, err := cleanName(guest.Name)
	if err == nil {
		name = uniqueName(r.game.State(), name)
	} else if guest.Bot {
		name = freeBotName(r.game.State())
	} else {
		return "", err
	}
	if guest.Bot {
		err = r.addBotCalled(name)
	} else {
		id := r.nextID()
		if err = r.game.AddPlayer(id, name, false); err == nil {
			r.game.SetConnected(id, false)
			token = newToken()
			r.seats[id] = &seat{token: token}
		}
	}
	if err != nil {
		return "", err
	}
	players := r.game.State().Players
	id := players[len(players)-1].ID
	_ = r.game.SetDream(id, guest.Dream)
	_ = r.game.SetPiece(id, guest.Piece, guest.Colour)
	return token, nil
}

func (m *Manager) remember(table Table, booking Booking) {
	to := forward{booking.Code, map[string]string{}}
	for i, guest := range table.Guests {
		if guest.Token != "" {
			to.seats[guest.Token] = booking.Tokens[i]
		}
	}
	m.mu.Lock()
	defer m.mu.Unlock()
	m.forwards[tidy(table.From)] = to
}

// whereTo replaces the refusal of a room that is not here with the way to where its table went, however often it is asked.
func (m *Manager) whereTo(code, token string, err error) error {
	if !errors.Is(err, errNoRoom) {
		return err
	}
	m.mu.Lock()
	defer m.mu.Unlock()
	to, known := m.forwards[tidy(code)]
	if !known {
		return err
	}
	if token == "" {
		return &Moved{Code: to.code}
	}
	if seat := to.seats[token]; seat != "" {
		return &Moved{Code: to.code, Token: seat}
	}
	return err
}

// book finds the table a place on the newer release. It is called with the table's room locked.
func (m *Manager) book(table Table) (booking Booking, ok bool) {
	m.mu.Lock()
	next := m.next
	m.mu.Unlock()
	if next == nil {
		return booking, false
	}
	booking, err := next(table)
	if err == nil && len(booking.Tokens) != len(table.Guests) {
		err = errOddBooking
	}
	if err != nil {
		slog.Warn("a table could not move to the newer release, so it stays", "error", err)
		return booking, false
	}
	m.remember(table, booking)
	return booking, true
}

// moveOn sends a table whose game is over to the newer release, if there is one and it has space. Whoever is away, or whose
// connection has died without anybody noticing, asks for the old room later and is sent after them.
func (r *Room) moveOn() bool {
	state := r.game.State()
	if state.Phase != "over" || r.game.Watching() { // moving would take them out of the finale
		return false
	}
	players := slices.Clone(state.Players)
	if host := slices.IndexFunc(players, func(p *game.Player) bool { return p.ID == state.HostID }); host > 0 {
		players = slices.Insert(slices.Delete(players, host, host+1), 0, state.Players[host]) // the first to sit down is the host
	}
	table := Table{From: r.code}
	for _, p := range players {
		guest := Guest{Name: p.GivenName(), Bot: p.Bot, Dream: p.DreamID, Piece: p.Piece, Colour: p.Colour}
		if s := r.seats[p.ID]; s != nil {
			guest.Token = s.token
		}
		table.Guests = append(table.Guests, guest)
	}
	booking, ok := r.manager.book(table)
	if !ok {
		return false
	}
	for i, p := range players {
		if s := r.seats[p.ID]; s != nil && s.client != nil {
			s.client.Send((&Moved{booking.Code, booking.Tokens[i]}).Message())
			s.client = nil // so that closing the room does not tell them their game has ended
		}
	}
	r.close()
	return true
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
