def min_coins(coins, amount):  # @step enter
    dp = [amount + 1] * (amount + 1)  # @step init-dp
    dp[0] = 0  # @step base
    for a in range(1, amount + 1):  # @step outer
        for c in coins:  # @step inner
            if c <= a and dp[a - c] + 1 < dp[a]:  # @step check
                dp[a] = dp[a - c] + 1  # @step update
    return -1 if dp[amount] > amount else dp[amount]  # @step return
