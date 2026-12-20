import java.util.ArrayList;
import java.util.List;

public class Subsets {

    public static List<List<Integer>> subsets(int[] nums) { // @step enter
        List<List<Integer>> result = new ArrayList<>(); // @step init-result
        List<Integer> path = new ArrayList<>(); // @step init-path
        backtrack(nums, 0, path, result); // @step call
        return result; // @step return
    }

    static void backtrack(int[] nums, int start, List<Integer> path, List<List<Integer>> result) { // @step bt-enter
        result.add(new ArrayList<>(path)); // @step record
        for (int i = start; i < nums.length; i++) { // @step loop
            path.add(nums[i]); // @step choose
            backtrack(nums, i + 1, path, result); // @step explore
            path.remove(path.size() - 1); // @step undo
        }
    }
}
