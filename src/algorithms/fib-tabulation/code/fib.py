def fib(n):  # @step enter
    if n <= 1:  # @step base
        return n  # @step base-return
    dp = [0] * (n + 1)  # @step init-dp
    dp[1] = 1  # @step seed
    for i in range(2, n + 1):  # @step loop
        dp[i] = dp[i - 1] + dp[i - 2]  # @step fill
    return dp[n]  # @step return
