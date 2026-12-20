function fib(n) { // @step enter
  if (n <= 1) { // @step base
    return n; // @step base-return
  }
  let prev = 0; // @step init-prev
  let curr = 1; // @step init-curr
  for (let i = 2; i <= n; i++) { // @step loop
    const nxt = prev + curr; // @step compute
    prev = curr; // @step shift-prev
    curr = nxt; // @step shift-curr
  }
  return curr; // @step return
}
