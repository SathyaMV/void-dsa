public class SelectionSort {

    public static int[] selectionSort(int[] arr) { // @step enter
        int n = arr.length; // @step init-n
        for (int i = 0; i < n - 1; i++) { // @step outer
            int smallest = i; // @step init-smallest
            for (int j = i + 1; j < n; j++) { // @step inner
                if (arr[j] < arr[smallest]) { // @step compare
                    smallest = j; // @step new-smallest
                }
            }
            if (smallest != i) { // @step check-swap
                int temp = arr[i]; // @step swap
                arr[i] = arr[smallest]; // @step+ swap
                arr[smallest] = temp; // @step+ swap
            }
        }
        return arr; // @step return
    }
}
