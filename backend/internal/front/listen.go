package front

import (
	"context"
	"errors"
	"net"
	"net/http"
	"time"
)

const (
	dialTimeout   = 2 * time.Second
	idleTimeout   = 90 * time.Second
	shutdownGrace = 3 * time.Second
)

// Serve answers until ctx ends. Sockets are cut when it returns, and the page connects again by itself.
func Serve(ctx context.Context, listener net.Listener, desk http.Handler) error {
	web := &http.Server{
		Handler:           desk,
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       15 * time.Second,
		WriteTimeout:      5 * time.Minute, // music over a slow phone connection
		IdleTimeout:       2 * time.Minute,
		MaxHeaderBytes:    16 << 10,
	}
	failed := make(chan error, 1)
	go func() { failed <- web.Serve(listener) }()
	select {
	case err := <-failed:
		return err
	case <-ctx.Done():
	}
	grace, cancel := context.WithTimeout(context.Background(), shutdownGrace)
	defer cancel()
	if err := web.Shutdown(grace); err != nil && !errors.Is(err, context.DeadlineExceeded) {
		return err
	}
	return nil
}
