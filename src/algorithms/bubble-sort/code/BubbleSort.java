public class BubbleSort {

    public static int[] bubbleSort(int[] arr) { // @step enter
        int n = arr.length; // @step init-n
        for (int i = 0; i < n - 1; i++) { // @step outer
            boolean swapped = false; // @step reset-swapped
            for (int j = 0; j < n - 1 - i; j++) { // @step inner
                if (arr[j] > arr[j + 1]) { // @step compare
                    int temp = arr[j]; // @step swap
                    arr[j] = arr[j + 1]; // @step+ swap
                    arr[j + 1] = temp; // @step+ swap
                    swapped = true; // @step mark-swapped
                }
            }
            if (!swapped) { // @step check-swapped
                break; // @step early-exit
            }
        }
        return arr; // @step return
    }
}
