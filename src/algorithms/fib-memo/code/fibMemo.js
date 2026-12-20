function fibMemo(n) { // @step start
  const memo = new Map(); // @step init-memo
  const answer = fib(n, memo); // @step call
  return answer; // @step return
}

function fib(n, memo) { // @step enter
  if (n <= 1) { // @step base
    return n; // @step base-return
  }
  if (memo.has(n)) { // @step check-memo
    return memo.get(n); // @step memo-hit
  }
  const a = fib(n - 1, memo); // @step call-left
  const b = fib(n - 2, memo); // @step call-right
  memo.set(n, a + b); // @step store
  return a + b; // @step combine
}
