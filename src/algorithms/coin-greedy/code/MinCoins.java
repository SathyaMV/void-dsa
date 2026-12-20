import java.util.Arrays;

public class MinCoins {

    public static int minCoins(int[] coins, int amount) { // @step enter
        int[] ordered = coins.clone(); // @step sort
        Arrays.sort(ordered); // @step+ sort
        int count = 0; // @step init-count
        int remaining = amount; // @step init-remaining
        for (int k = ordered.length - 1; k >= 0; k--) { // @step loop
            while (remaining >= ordered[k]) { // @step fit
                remaining -= ordered[k]; // @step take
                count++; // @step count
            }
        }
        return remaining == 0 ? count : -1; // @step return
    }
}
