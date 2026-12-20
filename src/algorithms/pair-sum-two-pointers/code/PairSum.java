public class PairSum {

    public static int[] pairSum(int[] arr, int target) { // @step enter
        int left = 0; // @step init-left
        int right = arr.length - 1; // @step init-right
        while (left < right) { // @step loop
            int total = arr[left] + arr[right]; // @step total
            if (total == target) { // @step check-equal
                return new int[] {left, right}; // @step return-found
            } else if (total < target) { // @step check-less
                left++; // @step move-left
            } else {
                right--; // @step move-right
            }
        }
        return new int[0]; // @step return-none
    }
}
