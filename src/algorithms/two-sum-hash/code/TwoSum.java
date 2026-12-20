import java.util.HashMap;
import java.util.Map;

public class TwoSum {

    public static int[] twoSum(int[] nums, int target) { // @step enter
        Map<Integer, Integer> seen = new HashMap<>(); // @step init-map
        for (int i = 0; i < nums.length; i++) { // @step loop
            int need = target - nums[i]; // @step need
            if (seen.containsKey(need)) { // @step check
                return new int[] {seen.get(need), i}; // @step return-found
            }
            seen.put(nums[i], i); // @step store
        }
        return new int[0]; // @step return-none
    }
}
