function run(limit) {
  let total=0
  for (let i=0;i<limit;i++) {
    const units = i % 101
    total += units >= 80 ? units * 7 : units * 3
  }
  return total
}
console.log(run(10000000))
