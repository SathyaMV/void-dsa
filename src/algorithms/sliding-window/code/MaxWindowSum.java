public class MaxWindowSum {

    public static int maxWindowSum(int[] arr, int k) { // @step enter
        int window = 0; // @step init-window
        for (int i = 0; i < k; i++) { // @step first-loop
            window += arr[i]; // @step first-add
        }
        int best = window; // @step init-best
        for (int i = k; i < arr.length; i++) { // @step slide
            window += arr[i] - arr[i - k]; // @step move
            best = Math.max(best, window); // @step update-best
        }
        return best; // @step return
    }
}
