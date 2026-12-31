package server

import (
	"context"
	"errors"
	"sync"
	"time"

	"github.com/coder/websocket"

	"github.com/sir-flynn/to-good-wealth/backend/internal/address"
	"github.com/sir-flynn/to-good-wealth/backend/internal/room"
)

// Close codes the frontend can act on: it should not reconnect after any of them.
const (
	statusReplaced   websocket.StatusCode = 4001
	statusRoomClosed websocket.StatusCode = 4002
	statusRemoved    websocket.StatusCode = 4003
	statusLeft       websocket.StatusCode = 4004
	statusAsleep     websocket.StatusCode = 4005
)

type closing struct {
	status websocket.StatusCode
	reason string
}

// conn is one WebSocket. One goroutine reads, one writes and one pings, so a slow client only ever delays itself.
type conn struct {
	server  *Server
	ws      *websocket.Conn
	from    address.Origin
	session *room.Session // owned by the reader, as are the buckets
	dreams  bucket
	letters bucket

	ctx      context.Context // ends with the connection
	cancel   context.CancelFunc
	queue    chan outgoing
	stopOnce sync.Once
	stopped  chan closing
}

func newConn(s *Server, ws *websocket.Conn, from address.Origin) *conn {
	ctx, cancel := context.WithCancel(context.Background())
	return &conn{
		ctx: ctx, cancel: cancel,
		server: s, ws: ws, from: from,
		queue:   make(chan outgoing, s.limits.SendQueue),
		stopped: make(chan closing, 1),
	}
}

// outgoing is a message in the queue. The body of a state is the same bytes in every queue at the table, so that slow clients share one copy,
// and it is joined to the part that is only for this one as it is written.
type outgoing struct{ body, mine []byte }

func (c *conn) Send(message []byte) { c.enqueue(outgoing{body: message}) }

func (c *conn) SendState(shared, mine []byte) { c.enqueue(outgoing{shared, mine}) }

// enqueue takes a message for later. A client that has fallen too far behind is cut off at once, and may rejoin.
func (c *conn) enqueue(message outgoing) {
	select {
	case c.queue <- message:
	default:
		c.cancel()
	}
}

func (c *conn) Drop(reason room.DropReason) {
	switch reason {
	case room.DropReplaced:
		c.stop(statusReplaced, "playing elsewhere")
	case room.DropRemoved:
		c.stop(statusRemoved, "removed by the host")
	default:
		c.stop(statusRoomClosed, "room closed")
	}
}

func (c *conn) refuse(err error) {
	var moved *room.Moved
	if errors.As(err, &moved) {
		c.Send(moved.Message())
		return
	}
	refusal := asRefusal(err)
	kind := refusal.Code
	if refusal == errManyRooms {
		kind = refusedRooms // the frontend needs no code of its own for it, but the logs should tell them apart
	}
	c.server.tally.refused(kind)
	c.Send(encodeError(refusal))
}

func (c *conn) stop(status websocket.StatusCode, reason string) {
	c.stopOnce.Do(func() { c.stopped <- closing{status, reason} })
}

func (c *conn) run() {
	var helpers sync.WaitGroup
	helpers.Go(c.write)
	helpers.Go(c.ping)
	c.read()
	if c.session != nil {
		c.session.Disconnect()
	}
	c.cancel()
	helpers.Wait()
	_ = c.ws.CloseNow()
}

func (c *conn) read() {
	limits := c.server.limits
	c.ws.SetReadLimit(limits.MessageBytes)
	var rate, own bucket
	strikes := 0
	unseated := time.AfterFunc(limits.JoinWithin, func() { c.stop(websocket.StatusPolicyViolation, "never joined") })
	defer unseated.Stop()
	for {
		kind, data, err := c.ws.Read(c.ctx)
		if err != nil {
			return
		}
		if !rate.take(time.Now(), limits.MessageBurst, limits.MessagesPerS) {
			if strikes++; strikes > limits.MaxStrikes {
				c.stop(websocket.StatusPolicyViolation, "too many messages")
				continue // reading on lets the close handshake finish
			}
			c.refuse(errRateLimited)
			continue
		}
		reserved := c.session != nil && own.take(time.Now(), limits.SeatBurst, limits.SeatPerS)
		if !reserved && !c.server.visitors.maySend(c.from) { // no strike: it may be a neighbour's doing
			c.refuse(errRateLimited)
			continue
		}
		if kind != websocket.MessageText {
			c.refuse(errBadRequest)
			continue
		}
		if err := c.handle(data); err != nil {
			c.refuse(err)
		}
		if c.session != nil {
			unseated.Stop()
		}
	}
}

func (c *conn) write() {
	for {
		select {
		case <-c.ctx.Done():
			return
		case end := <-c.stopped:
			_ = c.ws.Close(end.status, end.reason)
			return
		case message := <-c.queue:
			timeout, cancel := context.WithTimeout(c.ctx, c.server.limits.WriteTimeout)
			err := c.ws.Write(timeout, websocket.MessageText, room.WithMine(message.body, message.mine))
			cancel()
			if err != nil {
				_ = c.ws.CloseNow()
				return
			}
		}
	}
}

func (c *conn) ping() {
	tick := time.NewTicker(c.server.limits.PingEvery)
	defer tick.Stop()
	for {
		select {
		case <-c.ctx.Done():
			return
		case <-tick.C:
			timeout, cancel := context.WithTimeout(c.ctx, c.server.limits.PongTimeout)
			err := c.ws.Ping(timeout)
			cancel()
			if err != nil {
				_ = c.ws.CloseNow()
				return
			}
		}
	}
}
