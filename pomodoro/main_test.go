package main

import (
	"mime"
	"net/http"
	"net/http/httptest"
	"slices"
	"strings"
	"testing"
)

func TestStaticFiles(t *testing.T) {
	handler := newHandler()
	javascriptTypes := []string{"text/javascript", "application/javascript"}
	cases := []struct {
		path       string
		mediaTypes []string
	}{
		{"/", []string{"text/html"}},
		{"/styles.css", []string{"text/css"}},
		{"/app.mjs", javascriptTypes},
		{"/timer.mjs", javascriptTypes},
		{"/progress.mjs", javascriptTypes},
		{"/storage.mjs", javascriptTypes},
	}

	for _, tc := range cases {
		t.Run(tc.path, func(t *testing.T) {
			response := httptest.NewRecorder()
			handler.ServeHTTP(response, httptest.NewRequest(http.MethodGet, tc.path, nil))

			if response.Code != http.StatusOK {
				t.Fatalf("status = %d; want %d", response.Code, http.StatusOK)
			}

			contentType := response.Header().Get("Content-Type")
			mediaType, _, err := mime.ParseMediaType(contentType)
			if err != nil {
				t.Fatalf("invalid Content-Type %q: %v", contentType, err)
			}
			if !slices.Contains(tc.mediaTypes, mediaType) {
				t.Errorf("media type = %q; want one of %v", mediaType, tc.mediaTypes)
			}
			if response.Body.Len() == 0 {
				t.Error("response body is empty")
			}
		})
	}
}

func TestHomePageLoadsStyleAndModule(t *testing.T) {
	response := httptest.NewRecorder()
	newHandler().ServeHTTP(response, httptest.NewRequest(http.MethodGet, "/", nil))
	body := response.Body.String()

	for _, tag := range []string{
		`<link rel="stylesheet" href="./styles.css">`,
		`<script type="module" src="./app.mjs"></script>`,
	} {
		if !strings.Contains(body, tag) {
			t.Errorf("home page is missing %s", tag)
		}
	}
}

func TestUnservedPaths(t *testing.T) {
	handler := newHandler()
	for _, path := range []string{"/missing.css", "/main.go", "/timer.test.mjs"} {
		t.Run(path, func(t *testing.T) {
			response := httptest.NewRecorder()
			handler.ServeHTTP(response, httptest.NewRequest(http.MethodGet, path, nil))

			if response.Code != http.StatusNotFound {
				t.Errorf("status = %d; want %d", response.Code, http.StatusNotFound)
			}
		})
	}
}
