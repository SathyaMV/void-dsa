import java.util.Arrays;

public class MergeSort {

    public static int[] mergeSort(int[] arr) { // @step enter
        sort(arr, 0, arr.length - 1); // @step start
        return arr; // @step return
    }

    static void sort(int[] arr, int lo, int hi) { // @step sort-enter
        if (lo >= hi) { // @step base
            return; // @step base-return
        }
        int mid = (lo + hi) / 2; // @step mid
        sort(arr, lo, mid); // @step sort-left
        sort(arr, mid + 1, hi); // @step sort-right
        merge(arr, lo, mid, hi); // @step merge-call
    }

    static void merge(int[] arr, int lo, int mid, int hi) { // @step merge-enter
        int[] left = Arrays.copyOfRange(arr, lo, mid + 1); // @step copy-left
        int[] right = Arrays.copyOfRange(arr, mid + 1, hi + 1); // @step copy-right
        int i = 0, j = 0, k = lo; // @step init-ptrs
        while (i < left.length && j < right.length) { // @step merge-loop
            if (left[i] <= right[j]) { // @step merge-compare
                arr[k] = left[i]; // @step take-left
                i++; // @step+ take-left
            } else {
                arr[k] = right[j]; // @step take-right
                j++; // @step+ take-right
            }
            k++; // @step inc-k
        }
        while (i < left.length) { // @step rest-left
            arr[k] = left[i]; // @step copy-rest-left
            i++; // @step+ copy-rest-left
            k++; // @step+ copy-rest-left
        }
        while (j < right.length) { // @step rest-right
            arr[k] = right[j]; // @step copy-rest-right
            j++; // @step+ copy-rest-right
            k++; // @step+ copy-rest-right
        }
    }
}
