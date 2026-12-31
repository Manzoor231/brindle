package main

import "fmt"

func run(limit int) int {
	total := 0
	for i := 0; i < limit; i++ {
		units := i % 101
		if units >= 80 {
			total += units * 7
		} else {
			total += units * 3
		}
	}
	return total
}

func main() {
	fmt.Println(run(10000000))
}
