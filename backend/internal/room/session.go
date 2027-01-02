package room

import (
	"slices"
	"strconv"

	"github.com/sir-flynn/to-good-wealth/backend/internal/game"
)

// Session is one client's hold on one seat. It stops working once another client takes the seat over.
type Session struct {
	room     *Room
	playerID string
	client   Client
}

// Room is where the seat is, for as long as the room is open.
func (s *Session) Room() *Room { return s.room }

func (r *Room) join(name string, client Client) (*Session, error) {
	var id string
	err := r.locked(func() error {
		id = r.nextID()
		if err := r.game.AddPlayer(id, uniqueName(r.game.State(), name), false); err != nil {
			return fromEngine(err)
		}
		s := &seat{token: newToken()}
		r.seats[id] = s
		r.attach(id, s, client)
		return nil
	})
	if err != nil {
		return nil, err
	}
	return &Session{r, id, client}, nil
}

func (r *Room) nextID() string {
	r.lastID++
	return "p" + strconv.Itoa(r.lastID)
}

func (r *Room) rejoin(token string, client Client) (*Session, error) {
	var id string
	err := r.locked(func() error {
		for seatID, s := range r.seats {
			if sameToken(s.token, token) {
				id = seatID
				r.attach(id, s, client)
				return nil
			}
		}
		return errBadToken
	})
	if err != nil {
		return nil, err
	}
	return &Session{r, id, client}, nil
}

// withSeat runs fn if this session still holds its seat.
func (s *Session) withSeat(fn func(*seat) error) error {
	return s.room.locked(func() error {
		held := s.room.seats[s.playerID]
		if held == nil || held.client != s.client {
			return errReplaced
		}
		return fn(held)
	})
}

// change runs fn and, if it succeeds, shows everyone the result.
func (s *Session) change(fn func() error) error {
	return s.withSeat(func(held *seat) error {
		back := s.room.stirred(s.playerID, held)
		if err := fn(); err != nil {
			if back { // a move that came too late still shows that they are there
				s.room.touch()
				s.room.commit()
			}
			return err
		}
		s.room.touch()
		s.room.commit()
		return nil
	})
}

func (s *Session) hostInLobby(fn func() error) error {
	return s.change(func() error {
		state := s.room.game.State()
		if state.HostID != s.playerID {
			return errHostOnly
		}
		if state.Phase != "lobby" {
			return errLobbyOnly
		}
		return fn()
	})
}

// choose says nothing to the others when it leaves the player's choices as they were.
func (s *Session) choose(fn func() error) error {
	return s.withSeat(func(*seat) error {
		before := s.room.choicesOf(s.playerID)
		if err := fn(); err != nil {
			return fromEngine(err)
		}
		s.room.touch()
		if s.room.choicesOf(s.playerID) != before {
			s.room.commit()
		}
		return nil
	})
}

func (s *Session) SetDream(dreamID string) error {
	return s.choose(func() error { return s.room.game.SetDream(s.playerID, dreamID) })
}

func (s *Session) SetPiece(piece, colour string) error {
	return s.choose(func() error { return s.room.game.SetPiece(s.playerID, piece, colour) })
}

func (s *Session) SetReady(on bool) error {
	return s.choose(func() error { return s.room.game.SetReady(s.playerID, on) })
}

// SetLength chooses how long the race is to be, for the host. Everybody else is asked again whether they are ready.
func (s *Session) SetLength(length string) error {
	return s.hostInLobby(func() error { return fromEngine(s.room.game.SetLength(s.playerID, length)) })
}

// SetHeadStart chooses whether everybody begins with two small things that already pay them.
func (s *Session) SetHeadStart(on bool) error {
	return s.hostInLobby(func() error { return fromEngine(s.room.game.SetHeadStart(s.playerID, on)) })
}

func (s *Session) AddBot() error { return s.hostInLobby(s.room.addBot) }

// RemovePlayer takes a bot or another person out of the lobby.
func (s *Session) RemovePlayer(id string) error {
	return s.hostInLobby(func() error {
		if id == s.playerID {
			return errOwnSeat
		}
		return s.room.evict(id)
	})
}

// start begins a game, with towns of its own.
func (r *Room) start(by string) error {
	if err := r.game.Start(by); err != nil {
		return fromEngine(err)
	}
	r.game.SetTownSeed(newTownSeed())
	return nil
}

func (s *Session) Start() error {
	return s.change(func() error { return s.room.start(s.playerID) })
}

// StartWithout takes out everybody who is not ready and starts, all at once, so that nobody can hold up a table by coming back. The host
// names them, so that somebody who has only just arrived is not taken out unseen.
func (s *Session) StartWithout(ids []string) error {
	return s.hostInLobby(func() error {
		choosing := s.room.game.StillChoosing()
		if len(s.room.game.State().Players)-len(choosing) < game.MinPlayers {
			return errTooFew
		}
		for _, p := range choosing {
			if !slices.Contains(ids, p.ID) {
				return errSomebodyNew
			}
		}
		for _, p := range choosing {
			if err := s.room.evict(p.ID); err != nil {
				return err
			}
		}
		return s.room.start(s.playerID)
	})
}

// Rematch is the host's call, but anyone still here may make it when the host has gone.
func (s *Session) Rematch() error {
	if s.moveOn() {
		return nil
	}
	return s.change(func() error {
		by := s.playerID
		hostID := s.room.game.State().HostID
		if host := s.room.seats[hostID]; host != nil && host.client == nil {
			by = hostID
		}
		return fromEngine(s.room.game.Rematch(by))
	})
}

func (s *Session) Act(action game.Action) error {
	return s.change(func() error {
		if s.room.paused() {
			return errPaused
		}
		return fromEngine(s.room.game.Apply(s.playerID, action))
	})
}

// SendLetters sends this player every letter the Ministry has written to them. It changes nothing, so it works during a pause and once the
// game is over, and the others are told nothing.
func (s *Session) SendLetters() error {
	return s.withSeat(func(held *seat) error {
		held.client.Send(encode(lettersMessage{Type: "letters", Letters: s.room.game.Letters(s.playerID)}))
		return nil
	})
}

// Leave gives up the seat for good.
func (s *Session) Leave() error {
	return s.withSeat(func(*seat) error {
		s.room.removeHuman(s.playerID)
		return nil
	})
}

// Disconnect keeps the seat for a rejoin. It does nothing if the seat has already moved on.
func (s *Session) Disconnect() {
	_ = s.withSeat(func(held *seat) error {
		s.room.detach(s.playerID, held)
		return nil
	})
}
