package server

import (
	"slices"
	"sync"
)

// outgoing is a message that waits. The body of a state is the same bytes for everybody at the table, so that slow clients share one copy,
// and it is joined to the part that is only for this one as it is written.
type outgoing struct {
	body, mine []byte
	isState    bool
}

// outbox is what waits to be written to one connection. A state says all there is to know, so a newer one takes the place of any that has
// not been sent: a client that stops reading would otherwise keep a long row of them in memory. Nothing else is ever left out.
type outbox struct {
	mu      sync.Mutex
	waiting []outgoing
	ready   chan struct{} // holds something while anything waits
}

func newOutbox() *outbox { return &outbox{ready: make(chan struct{}, 1)} }

// put adds a message, or reports that `most` of them, besides a state, wait already.
func (o *outbox) put(message outgoing, most int) bool {
	o.mu.Lock()
	defer o.mu.Unlock()
	others := len(o.waiting)
	if last := slices.IndexFunc(o.waiting, func(m outgoing) bool { return m.isState }); last >= 0 {
		others--
		if message.isState {
			o.waiting = slices.Delete(o.waiting, last, last+1)
		}
	}
	if !message.isState && others >= most {
		return false
	}
	o.waiting = append(o.waiting, message)
	o.tell()
	return true
}

// take returns the message that has waited longest, if there is one.
func (o *outbox) take() (outgoing, bool) {
	o.mu.Lock()
	defer o.mu.Unlock()
	if len(o.waiting) == 0 {
		return outgoing{}, false
	}
	message := o.waiting[0]
	o.waiting = slices.Delete(o.waiting, 0, 1)
	if len(o.waiting) > 0 {
		o.tell()
	}
	return message, true
}

// behind reports that whoever reads has let several messages wait.
func (o *outbox) behind() bool {
	o.mu.Lock()
	defer o.mu.Unlock()
	return len(o.waiting) > 3
}

func (o *outbox) tell() {
	select {
	case o.ready <- struct{}{}:
	default:
	}
}
