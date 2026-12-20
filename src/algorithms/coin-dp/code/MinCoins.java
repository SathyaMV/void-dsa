import java.util.Arrays;

public class MinCoins {

    public static int minCoins(int[] coins, int amount) { // @step enter
        int[] dp = new int[amount + 1]; // @step init-dp
        Arrays.fill(dp, amount + 1); // @step+ init-dp
        dp[0] = 0; // @step base
        for (int a = 1; a <= amount; a++) { // @step outer
            for (int c : coins) { // @step inner
                if (c <= a && dp[a - c] + 1 < dp[a]) { // @step check
                    dp[a] = dp[a - c] + 1; // @step update
                }
            }
        }
        return dp[amount] > amount ? -1 : dp[amount]; // @step return
    }
}
