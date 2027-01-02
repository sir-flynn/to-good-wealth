package room

import (
	"strings"
	"sync"

	"github.com/sir-flynn/to-good-wealth/backend/internal/slot"
)

// Manager finds rooms by code. Rooms remove themselves while locked, so never lock a room while holding mu.
type Manager struct {
	timings  Timings
	maxRooms int
	slot     slot.Slot
	heard    hearsay

	mu       sync.Mutex
	rooms    map[string]*Room
	next     Host               // where tables go once a newer release has taken over; nil until then
	forwards map[string]forward // by the code of a room whose table has moved, for as long as the server runs
	warning  []byte             // for everybody, now and as they arrive; nil for none
}

func NewManager(timings Timings, maxRooms int) *Manager {
	return &Manager{timings: timings, maxRooms: maxRooms, rooms: map[string]*Room{}, forwards: map[string]forward{}}
}

// In makes every new code one that belongs to a slot. It is for before the first room opens.
func (m *Manager) In(place slot.Slot) *Manager {
	m.slot = place
	return m
}

// Create opens a room with one player in it. onClose is called when the room closes, for whatever reason, with the room
// locked: it must not call back into the room or the manager.
func (m *Manager) Create(name string, client Client, onClose func()) (*Session, error) {
	name, err := cleanName(name)
	if err != nil {
		return nil, err
	}
	if m.retired() {
		return nil, errRetired
	}
	r, err := m.open(onClose)
	if err != nil {
		return nil, err
	}
	session, err := r.join(name, client)
	if err != nil {
		r.shut()
	}
	return session, err
}

func (m *Manager) Join(code, name string, client Client) (*Session, error) {
	name, err := cleanName(name)
	if err != nil {
		return nil, err
	}
	r, err := m.find(code)
	if err != nil {
		return nil, m.whereTo(code, "", err)
	}
	session, err := r.join(name, client)
	return session, m.whereTo(code, "", err)
}

func (m *Manager) Rejoin(code, token string, client Client) (*Session, error) {
	r, err := m.find(code)
	if err != nil {
		return nil, m.whereTo(code, token, err)
	}
	session, err := r.rejoin(token, client)
	return session, m.whereTo(code, token, err)
}

// Close ends every room.
func (m *Manager) Close() {
	for _, r := range m.all() {
		r.shut()
	}
}

func (m *Manager) all() []*Room {
	m.mu.Lock()
	defer m.mu.Unlock()
	open := make([]*Room, 0, len(m.rooms))
	for _, r := range m.rooms {
		open = append(open, r)
	}
	return open
}

// Open is how many rooms there are.
func (m *Manager) Open() int {
	m.mu.Lock()
	defer m.mu.Unlock()
	return len(m.rooms)
}

func (m *Manager) open(onClose func()) (*Room, error) {
	if stale := m.spare(); stale != nil {
		stale.CloseIfAbandoned()
	}
	m.mu.Lock()
	defer m.mu.Unlock()
	if len(m.rooms) >= m.maxRooms {
		return nil, errServerFull
	}
	code := newCode(m.slot)
	for m.rooms[code] != nil || m.forwards[code].code != "" {
		code = newCode(m.slot)
	}
	r := newRoom(m, code, func() {
		m.forget(code)
		onClose()
	})
	m.rooms[code] = r
	return r, nil
}

// spare finds the abandoned lobby or finished game to give up when every table is taken, or nil if there is space or none
// can go. A game under way is left for its players to come back to.
func (m *Manager) spare() *Room {
	m.mu.Lock()
	defer m.mu.Unlock()
	if len(m.rooms) < m.maxRooms {
		return nil
	}
	return LongestAbandoned(func(yield func(*Room) bool) {
		for _, r := range m.rooms {
			if !r.playing.Load() && !yield(r) {
				return
			}
		}
	})
}

func (m *Manager) find(code string) (*Room, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	r := m.rooms[tidy(code)]
	if r == nil {
		return nil, errNoRoom
	}
	return r, nil
}

func tidy(code string) string { return strings.ToUpper(strings.TrimSpace(code)) }

func (m *Manager) forget(code string) {
	m.mu.Lock()
	defer m.mu.Unlock()
	delete(m.rooms, code)
}
