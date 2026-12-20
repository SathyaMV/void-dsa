import java.util.HashSet;
import java.util.Set;

public class ContainsDuplicate {

    public static boolean containsDuplicate(int[] nums) { // @step enter
        Set<Integer> seen = new HashSet<>(); // @step init-set
        for (int x : nums) { // @step loop
            if (seen.contains(x)) { // @step check
                return true; // @step return-true
            }
            seen.add(x); // @step add
        }
        return false; // @step return-false
    }
}
