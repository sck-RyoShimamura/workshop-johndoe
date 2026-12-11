package main

import (
	"embed"
	"flag"
	"log"
	"net/http"
)

//go:embed index.html styles.css app.mjs timer.mjs progress.mjs storage.mjs
var assets embed.FS

func newHandler() http.Handler {
	return http.FileServerFS(assets)
}

func main() {
	address := flag.String("addr", "127.0.0.1:8080", "HTTP サーバーの待ち受けアドレス")
	flag.Parse()

	log.Printf("ポモドーロタイマー: http://%s", *address)
	log.Fatal(http.ListenAndServe(*address, newHandler()))
}
