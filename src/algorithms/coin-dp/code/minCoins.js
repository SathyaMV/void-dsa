function minCoins(coins, amount) { // @step enter
  const dp = new Array(amount + 1).fill(amount + 1); // @step init-dp
  dp[0] = 0; // @step base
  for (let a = 1; a <= amount; a++) { // @step outer
    for (const c of coins) { // @step inner
      if (c <= a && dp[a - c] + 1 < dp[a]) { // @step check
        dp[a] = dp[a - c] + 1; // @step update
      }
    }
  }
  return dp[amount] > amount ? -1 : dp[amount]; // @step return
}
