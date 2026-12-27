package server

import (
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"github.com/sir-flynn/to-good-wealth/backend/internal/room"
)

func TestStaticFiles(t *testing.T) {
	outside := t.TempDir()
	dir := filepath.Join(outside, "dist")
	files := map[string]string{
		"dist/index.html": "<!doctype html>home", "dist/assets/app-abc123.js": "let a", "dist/audio/theme.mp3": "0123456789",
		"dist/audio/manifest.json": `{"theme": {"files": ["theme.mp3?v=84d89877"]}}`,
		"dist/.env":                "secret", "secret.txt": "secret",
	}
	for name, content := range files {
		path := filepath.Join(outside, name)
		if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
			t.Fatal(err)
		}
		if err := os.WriteFile(path, []byte(content), 0o644); err != nil {
			t.Fatal(err)
		}
	}
	if err := os.Symlink(filepath.Join(outside, "secret.txt"), filepath.Join(dir, "link.txt")); err != nil {
		t.Fatal(err)
	}
	web := startServer(t, Config{StaticDir: dir}, DefaultLimits(), room.DefaultTimings())

	for _, c := range []struct {
		path, query, byteRange string
		status                 int
		body, cache, kind      string
	}{
		{"/", "", "", 200, "<!doctype html>home", cacheNever, "text/html"},
		{"/index.html", "", "", 200, "<!doctype html>home", cacheNever, "text/html"},
		{"/room/ABCDE", "", "", 200, "<!doctype html>home", cacheNever, "text/html"},
		{"/assets/app-abc123.js", "", "", 200, "let a", cacheImmutable, "text/javascript"},
		{"/audio/theme.mp3", "", "bytes=2-4", 206, "234", cacheShort, "audio/mpeg"},
		{"/audio/theme.mp3", "v=84d89877", "bytes=2-4", 206, "234", cacheImmutable, "audio/mpeg"},
		{"/audio/theme.mp3", "v=0", "bytes=2-4", 206, "234", cacheShort, "audio/mpeg"}, // from another release
		{"/audio/theme.mp3", "v=", "bytes=2-4", 206, "234", cacheShort, "audio/mpeg"},
		{"/audio/manifest.json", "v=84d89877", "bytes=0-0", 206, "{", cacheShort, "application/json"},
		{"/assets/old-999.js", "", "", 404, "", "", ""},
		{"/.env", "", "", 404, "", "", ""},
		{"/../secret.txt", "", "", 404, "", "", ""},
		{"/link.txt", "", "", 404, "", "", ""},
		{"/healthz", "", "", 200, "ok\n", "no-store", ""},
	} {
		request := httptest.NewRequest(http.MethodGet, "/", nil)
		request.URL.Path, request.URL.RawQuery = c.path, c.query
		if c.byteRange != "" {
			request.Header.Set("Range", c.byteRange)
		}
		response := httptest.NewRecorder()
		web.Config.Handler.ServeHTTP(response, request)
		if c.path == "/../secret.txt" && response.Code == http.StatusTemporaryRedirect {
			continue // the mux cleans the path before we see it
		}
		if response.Code != c.status {
			t.Errorf("%s: status %d, want %d", c.path, response.Code, c.status)
			continue
		}
		if c.status == 404 {
			continue
		}
		if response.Body.String() != c.body || response.Header().Get("Cache-Control") != c.cache ||
			!strings.HasPrefix(response.Header().Get("Content-Type"), c.kind) {
			t.Errorf("%s?%s: %q %v", c.path, c.query, response.Body, response.Header())
		}
		if response.Header().Get("Content-Security-Policy") == "" {
			t.Errorf("%s: no security headers", c.path)
		}
	}
}

func TestIndexRevalidates(t *testing.T) {
	dir := t.TempDir()
	if err := os.WriteFile(filepath.Join(dir, indexFile), []byte("home"), 0o644); err != nil {
		t.Fatal(err)
	}
	handler, err := staticHandler(dir)
	if err != nil {
		t.Fatal(err)
	}
	first := httptest.NewRecorder()
	handler.ServeHTTP(first, httptest.NewRequest(http.MethodGet, "/", nil))
	request := httptest.NewRequest(http.MethodGet, "/", nil)
	request.Header.Set("If-None-Match", first.Header().Get("ETag"))
	second := httptest.NewRecorder()
	handler.ServeHTTP(second, request)
	if second.Code != http.StatusNotModified {
		t.Fatalf("status %d", second.Code)
	}
}
