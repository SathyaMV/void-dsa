public class ContainsDuplicate {

    public static boolean containsDuplicate(int[] nums) { // @step enter
        for (int i = 0; i < nums.length; i++) { // @step outer
            for (int j = i + 1; j < nums.length; j++) { // @step inner
                if (nums[i] == nums[j]) { // @step check
                    return true; // @step return-true
                }
            }
        }
        return false; // @step return-false
    }
}
