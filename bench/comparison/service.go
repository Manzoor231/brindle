package main

import (
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"net/http"
	"os"
)

type User struct {
	ID     string `json:"id"`
	Active bool   `json:"active"`
}
type Pair struct {
	A *int `json:"a"`
	B *int `json:"b"`
}
type Result struct {
	Sum int `json:"sum"`
}

func main() {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /users/{id}", func(w http.ResponseWriter, r *http.Request) {
		json.NewEncoder(w).Encode(User{r.PathValue("id"), true})
	})
	mux.HandleFunc("POST /sum", func(w http.ResponseWriter, r *http.Request) {
		var p Pair
		decoder := json.NewDecoder(http.MaxBytesReader(w, r.Body, 65536))
		decoder.DisallowUnknownFields()
		if decoder.Decode(&p) != nil || p.A == nil || p.B == nil {
			w.WriteHeader(400)
			return
		}
		w.WriteHeader(201)
		json.NewEncoder(w).Encode(Result{*p.A + *p.B})
	})
	handler := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		var id [16]byte
		rand.Read(id[:])
		w.Header().Set("X-Request-Id", hex.EncodeToString(id[:]))
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'")
		w.Header().Set("Cache-Control", "no-store")
		w.Header().Set("Referrer-Policy", "no-referrer")
		w.Header().Set("Content-Type", "application/json")
		mux.ServeHTTP(w, r)
	})
	panic(http.ListenAndServe("127.0.0.1:"+os.Getenv("BRIN_PORT"), handler))
}
