function fib(n) { // @step enter
  if (n <= 1) { // @step base
    return n; // @step base-return
  }
  const dp = new Array(n + 1).fill(0); // @step init-dp
  dp[1] = 1; // @step seed
  for (let i = 2; i <= n; i++) { // @step loop
    dp[i] = dp[i - 1] + dp[i - 2]; // @step fill
  }
  return dp[n]; // @step return
}
