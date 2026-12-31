// Command server runs the To Good Wealth multiplayer server.
package main

import (
	"context"
	"log/slog"
	"net"
	"os"
	"os/signal"
	"strconv"
	"syscall"

	"github.com/sir-flynn/to-good-wealth/backend/internal/room"
	"github.com/sir-flynn/to-good-wealth/backend/internal/server"
)

func main() {
	slog.SetDefault(slog.New(slog.NewJSONHandler(os.Stdout, nil)))
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	if err := run(ctx); err != nil {
		slog.Error("server stopped", "error", err)
		os.Exit(1)
	}
}

func run(ctx context.Context) error {
	config, err := server.ConfigFromEnv(os.Getenv)
	if err != nil {
		return err
	}
	srv, err := server.New(config, server.DefaultLimits(), room.NewManager(room.DefaultTimings(), config.MaxRooms).In(config.Slot))
	if err != nil {
		return err
	}
	listener, err := net.Listen("tcp", net.JoinHostPort(config.Host, strconv.Itoa(config.Port)))
	if err != nil {
		return err
	}
	if config.Control != "" {
		control, err := net.Listen("tcp", config.Control)
		if err != nil {
			return err
		}
		go srv.ServeControl(ctx, control)
	}
	slog.Info("listening", "address", listener.Addr().String())
	return srv.Serve(ctx, listener)
}
