// Command front stands in front of the game servers of two releases and sends each visitor to the right one.
package main

import (
	"context"
	"errors"
	"log/slog"
	"net"
	"os"
	"os/signal"
	"strconv"
	"syscall"

	"github.com/sir-flynn/to-good-wealth/backend/internal/front"
	"github.com/sir-flynn/to-good-wealth/backend/internal/originkey"
	"github.com/sir-flynn/to-good-wealth/backend/internal/slot"
)

func main() {
	slog.SetDefault(slog.New(slog.NewJSONHandler(os.Stdout, nil)))
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	if err := run(ctx); err != nil {
		slog.Error("front desk stopped", "error", err)
		os.Exit(1)
	}
}

func run(ctx context.Context) error {
	keys, err := originkey.Parse(os.Getenv("ORIGIN_KEY"))
	if err != nil {
		return err
	}
	hops, err := strconv.Atoi(or("TRUST_PROXY", "0"))
	if err != nil || hops < 0 {
		return errors.New("TRUST_PROXY must be a number")
	}
	desk, err := front.New(front.Config{
		Root:       or("FRONT_ROOT", "/srv/tgw"),
		Servers:    map[slot.Slot]string{slot.A: or("SLOT_A", "127.0.0.1:8081"), slot.B: or("SLOT_B", "127.0.0.1:8082")},
		OriginKeys: keys,
		Proxies:    hops,
		Limits:     front.DefaultLimits(),
	})
	if err != nil {
		return err
	}
	listener, err := net.Listen("tcp", net.JoinHostPort("", or("PORT", "8080")))
	if err != nil {
		return err
	}
	slog.Info("front desk listening", "address", listener.Addr().String())
	return front.Serve(ctx, listener, desk)
}

func or(name, fallback string) string {
	if value := os.Getenv(name); value != "" {
		return value
	}
	return fallback
}
