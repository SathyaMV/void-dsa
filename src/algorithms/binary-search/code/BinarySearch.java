public class BinarySearch {

    public static int binarySearch(int[] arr, int target) { // @step enter
        int left = 0; // @step init-left
        int right = arr.length - 1; // @step init-right

        while (left <= right) { // @step loop-check
            int mid = left + (right - left) / 2; // @step compute-mid

            if (arr[mid] == target) { // @step check-found
                return mid; // @step return-found
            } else if (arr[mid] < target) { // @step check-less
                left = mid + 1; // @step move-left
            } else {
                right = mid - 1; // @step move-right
            }
        }

        return -1; // @step return-not-found
    }
}
