// Closed-loop loopback client. Every response is read and checked.
// Build separately with go build -o .build/load bench/comparison/load.go.
package main

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
	"slices"
	"strconv"
	"sync"
	"time"
)

type sample struct {
	elapsed []int64
	bad     int
}

func main() {
	base, kind := os.Args[1], os.Args[2]
	c, _ := strconv.Atoi(os.Args[3])
	ms, _ := strconv.Atoi(os.Args[4])
	url, method, status := base+"/users/42", "GET", 200
	want := []byte("{\"id\":\"42\",\"active\":true}")
	if kind == "post" {
		url, method, status = base+"/sum", "POST", 201
		want = []byte("{\"sum\":7}")
	}
	client := &http.Client{Timeout: 3 * time.Second, Transport: &http.Transport{MaxIdleConnsPerHost: c, MaxIdleConns: c, DisableCompression: true}}
	out := make([]sample, c)
	start := time.Now()
	end := start.Add(time.Duration(ms) * time.Millisecond)
	var wg sync.WaitGroup
	for i := range c {
		wg.Add(1)
		go func(i int) {
			defer wg.Done()
			for time.Now().Before(end) {
				begin := time.Now()
				var body io.Reader
				if kind == "post" {
					body = bytes.NewReader([]byte("{\"a\":3,\"b\":4}"))
				}
				req, _ := http.NewRequest(method, url, body)
				if body != nil {
					req.Header.Set("Content-Type", "application/json")
				}
				res, err := client.Do(req)
				if err != nil {
					out[i].bad++
					continue
				}
				data, err := io.ReadAll(res.Body)
				res.Body.Close()
				if err != nil || res.StatusCode != status || !bytes.Equal(bytes.TrimSpace(data), want) {
					out[i].bad++
					if out[i].bad == 1 {
						fmt.Fprintln(os.Stderr, res.StatusCode, string(data))
					}
					continue
				}
				out[i].elapsed = append(out[i].elapsed, time.Since(begin).Microseconds())
			}
		}(i)
	}
	wg.Wait()
	seconds := time.Since(start).Seconds()
	var lat []int64
	bad := 0
	for _, s := range out {
		lat = append(lat, s.elapsed...)
		bad += s.bad
	}
	if len(lat) == 0 {
		panic("no successful responses")
	}
	slices.Sort(lat)
	p := func(n int) int64 { return lat[(len(lat)-1)*n/100] }
	json.NewEncoder(os.Stdout).Encode(map[string]any{
		"seconds": seconds, "ok": len(lat), "errors": bad, "rps": float64(len(lat)) / seconds,
		"p50us": p(50), "p95us": p(95), "p99us": p(99),
	})
}
