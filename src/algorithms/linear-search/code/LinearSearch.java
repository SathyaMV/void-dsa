public class LinearSearch {

    public static int linearSearch(int[] arr, int target) { // @step enter
        for (int i = 0; i < arr.length; i++) { // @step loop
            if (arr[i] == target) { // @step check
                return i; // @step return-found
            }
        }
        return -1; // @step return-not-found
    }
}
