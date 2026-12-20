public class MaxWindowSum {

    public static int maxWindowSum(int[] arr, int k) { // @step enter
        int best = 0; // @step init-best
        for (int start = 0; start <= arr.length - k; start++) { // @step outer
            int total = 0; // @step init-total
            for (int i = start; i < start + k; i++) { // @step inner
                total += arr[i]; // @step add
            }
            best = Math.max(best, total); // @step update-best
        }
        return best; // @step return
    }
}
