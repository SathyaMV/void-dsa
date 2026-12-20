public class Reverse {

    public static int[] reverse(int[] arr) { // @step enter
        int left = 0; // @step init-left
        int right = arr.length - 1; // @step init-right
        while (left < right) { // @step loop
            int temp = arr[left]; // @step swap
            arr[left] = arr[right]; // @step+ swap
            arr[right] = temp; // @step+ swap
            left++; // @step move-left
            right--; // @step move-right
        }
        return arr; // @step return
    }
}
