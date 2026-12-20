public class TwoSum {

    public static int[] twoSum(int[] nums, int target) { // @step enter
        for (int i = 0; i < nums.length; i++) { // @step outer
            for (int j = i + 1; j < nums.length; j++) { // @step inner
                if (nums[i] + nums[j] == target) { // @step check
                    return new int[] {i, j}; // @step return-found
                }
            }
        }
        return new int[0]; // @step return-none
    }
}
