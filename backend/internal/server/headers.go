package server

import (
	"net/http"
	"strings"
)

// Everything the game needs is built into its own files. The data: exceptions are the edge
// smoothing's lookup tables and the silent clip that keeps sound alive on phones.
var contentSecurityPolicy = strings.Join([]string{
	"default-src 'self'",
	"script-src 'self'",
	"worker-src 'self'",
	"connect-src 'self'",
	"img-src 'self' data:",
	"media-src 'self' data:",
	"font-src 'self'",
	"style-src 'self' 'unsafe-inline'",
	"object-src 'none'",
	"base-uri 'none'",
	"form-action 'self'",
	"frame-ancestors 'none'",
}, "; ")

func securityHeaders(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		h := w.Header()
		h.Set("Content-Security-Policy", contentSecurityPolicy)
		h.Set("X-Content-Type-Options", "nosniff")
		h.Set("X-Frame-Options", "DENY")
		h.Set("Referrer-Policy", "same-origin")
		h.Set("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
		h.Set("Cross-Origin-Opener-Policy", "same-origin")
		h.Set("Strict-Transport-Security", "max-age=31536000") // browsers ignore this over plain http
		next.ServeHTTP(w, r)
	})
}
