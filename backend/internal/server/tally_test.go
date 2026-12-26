package server

import (
	"context"
	"log/slog"
	"strings"
	"testing"
	"testing/synctest"
	"time"

	"github.com/sir-flynn/to-good-wealth/backend/internal/room"
)

// logLines receives each line of a log.
type logLines chan string

func (l logLines) Write(line []byte) (int, error) {
	l <- string(line)
	return len(line), nil
}

// A release reads the latest line, so an empty server must keep saying that it is empty.
func TestQuietServerStillReports(t *testing.T) {
	before := slog.Default()
	t.Cleanup(func() { slog.SetDefault(before) })
	synctest.Test(t, func(t *testing.T) {
		lines := make(logLines, 10)
		slog.SetDefault(slog.New(slog.NewJSONHandler(lines, nil)))
		s, err := New(Config{}, DefaultLimits(), room.NewManager(room.DefaultTimings(), 5))
		if err != nil {
			t.Fatal(err)
		}
		ctx, stop := context.WithCancel(context.Background())
		go s.report(ctx)
		for minute := range 3 {
			synctest.Wait()
			if len(lines) != 1 {
				t.Fatalf("after %d minutes: %d new lines", minute, len(lines))
			}
			const quiet = `"level":"INFO","msg":"activity","rooms":0,"connections":0,"refusals":{}}`
			if line := <-lines; !strings.Contains(line, quiet) {
				t.Fatalf("got %s", line)
			}
			time.Sleep(reportEvery)
		}
		stop()
	})
}
