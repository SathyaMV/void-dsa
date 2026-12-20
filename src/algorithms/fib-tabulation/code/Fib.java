public class Fib {

    public static int fib(int n) { // @step enter
        if (n <= 1) { // @step base
            return n; // @step base-return
        }
        int[] dp = new int[n + 1]; // @step init-dp
        dp[1] = 1; // @step seed
        for (int i = 2; i <= n; i++) { // @step loop
            dp[i] = dp[i - 1] + dp[i - 2]; // @step fill
        }
        return dp[n]; // @step return
    }
}
