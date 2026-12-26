package room

import (
	"sync/atomic"
	"testing"
	"testing/synctest"
	"time"
)

// Whoever counts open rooms must hear of every one that closes, once, however it came about.
func TestEveryWayOfClosingIsReported(t *testing.T) {
	for name, end := range map[string]func(*Manager, *Session){
		"left":      func(_ *Manager, host *Session) { _ = host.Leave() },
		"panic":     func(_ *Manager, host *Session) { _ = host.change(func() error { panic("boom") }) },
		"shut down": func(m *Manager, _ *Session) { m.Close() },
		"empty": func(_ *Manager, host *Session) {
			host.Disconnect()
			time.Sleep(DefaultTimings().Empty + time.Second)
		},
		"idle": func(*Manager, *Session) { time.Sleep(DefaultTimings().Idle + time.Second) },
		"made way for another": func(m *Manager, host *Session) {
			host.Disconnect()
			time.Sleep(emptyLongEnough + time.Second)
			_, _ = m.Create("Ben", &fakeClient{}, func() {})
		},
	} {
		t.Run(name, func(t *testing.T) {
			synctest.Test(t, func(t *testing.T) {
				m := NewManager(DefaultTimings(), 1)
				var closed atomic.Int32
				host, err := m.Create("Ada", &fakeClient{}, func() { closed.Add(1) })
				must(t, err)
				if closed.Load() != 0 {
					t.Fatal("reported while still open")
				}
				end(m, host)
				synctest.Wait()
				m.Close()
				if n := closed.Load(); n != 1 {
					t.Fatalf("reported %d times", n)
				}
			})
		})
	}
}
