public class QuickSort {

    public static int[] quickSort(int[] arr) { // @step enter
        sort(arr, 0, arr.length - 1); // @step start
        return arr; // @step return
    }

    static void sort(int[] arr, int lo, int hi) { // @step sort-enter
        if (lo >= hi) { // @step base
            return; // @step base-return
        }
        int p = partition(arr, lo, hi); // @step partition-call
        sort(arr, lo, p - 1); // @step sort-left
        sort(arr, p + 1, hi); // @step sort-right
    }

    static int partition(int[] arr, int lo, int hi) { // @step part-enter
        int pivot = arr[hi]; // @step pick-pivot
        int i = lo; // @step init-i
        for (int j = lo; j < hi; j++) { // @step loop
            if (arr[j] < pivot) { // @step compare
                int temp = arr[i]; // @step swap
                arr[i] = arr[j]; // @step+ swap
                arr[j] = temp; // @step+ swap
                i++; // @step inc-i
            }
        }
        int temp = arr[i]; // @step place-pivot
        arr[i] = arr[hi]; // @step+ place-pivot
        arr[hi] = temp; // @step+ place-pivot
        return i; // @step part-return
    }
}
