package server

import (
	"bytes"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"io"
	"io/fs"
	"mime"
	"net/http"
	"os"
	"path"
	"strings"
	"time"
)

const (
	indexFile      = "index.html"
	cacheImmutable = "public, max-age=31536000, immutable"
	cacheShort     = "public, max-age=3600"
	cacheNever     = "no-cache"
)

// extraTypes covers what a minimal container has no system MIME table for.
var extraTypes = map[string]string{
	".bin": "application/octet-stream", ".glb": "model/gltf-binary", ".hdr": "image/vnd.radiance", ".ico": "image/x-icon", ".ktx2": "image/ktx2",
	".m4a": "audio/mp4", ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".opus": "audio/ogg", ".wav": "audio/wav",
	".webmanifest": "application/manifest+json", ".woff2": "font/woff2",
}

// staticHandler serves a Vite build. Unknown page addresses get index.html; unknown files get a 404.
func staticHandler(dir string) (http.Handler, error) {
	for extension, contentType := range extraTypes {
		if err := mime.AddExtensionType(extension, contentType); err != nil {
			return nil, err
		}
	}
	root, err := os.OpenRoot(dir)
	if err != nil {
		return nil, err
	}
	files := root.FS()
	if _, err := fs.Stat(files, indexFile); err != nil {
		return nil, err
	}
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		name := strings.TrimPrefix(path.Clean("/"+r.URL.Path), "/")
		switch {
		case name == "" || name == indexFile:
			serveIndex(w, r, files)
		case strings.HasPrefix(name, ".") || strings.Contains(name, "/."):
			http.NotFound(w, r)
		case serveFile(w, r, files, name):
		case path.Ext(name) != "":
			http.NotFound(w, r)
		default:
			serveIndex(w, r, files)
		}
	}), nil
}

func serveFile(w http.ResponseWriter, r *http.Request, files fs.FS, name string) bool {
	file, err := files.Open(name)
	if err != nil {
		return false
	}
	defer file.Close()
	info, err := file.Stat()
	content, seekable := file.(io.ReadSeeker)
	if err != nil || info.IsDir() || !seekable {
		return false
	}
	caching := cacheShort
	if strings.HasPrefix(name, "assets/") || isCurrentSound(files, name, r.URL.Query().Get("v")) { // Vite puts a content hash in asset names
		caching = cacheImmutable
	}
	w.Header().Set("Cache-Control", caching)
	http.ServeContent(w, r, name, info.ModTime(), content)
	return true
}

// isCurrentSound reports whether the manifest lists this sound under this content hash. Any other hash belongs to another release, whose
// address must not be tied to these bytes for a year.
func isCurrentSound(files fs.FS, name, hash string) bool {
	sound, isAudio := strings.CutPrefix(name, "audio/")
	if !isAudio || hash == "" {
		return false
	}
	manifest, err := fs.ReadFile(files, "audio/manifest.json")
	return err == nil && bytes.Contains(manifest, []byte(`"`+sound+"?v="+hash+`"`))
}

// serveIndex tags the page by content, since file times can be identical across container builds.
func serveIndex(w http.ResponseWriter, r *http.Request, files fs.FS) {
	page, err := fs.ReadFile(files, indexFile)
	if err != nil {
		status := http.StatusInternalServerError
		if errors.Is(err, fs.ErrNotExist) {
			status = http.StatusServiceUnavailable // a deploy is swapping the files
		}
		http.Error(w, http.StatusText(status), status)
		return
	}
	sum := sha256.Sum256(page)
	w.Header().Set("Cache-Control", cacheNever)
	w.Header().Set("ETag", `"`+hex.EncodeToString(sum[:8])+`"`)
	http.ServeContent(w, r, indexFile, time.Time{}, bytes.NewReader(page))
}
