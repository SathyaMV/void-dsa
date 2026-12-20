import java.util.ArrayList;
import java.util.List;

public class RangeSums {

    public static List<Integer> rangeSums(int[] arr, int[][] queries) { // @step enter
        int[] prefix = new int[arr.length + 1]; // @step init-prefix
        for (int i = 0; i < arr.length; i++) { // @step build-loop
            prefix[i + 1] = prefix[i] + arr[i]; // @step build
        }
        List<Integer> answers = new ArrayList<>(); // @step init-answers
        for (int[] q : queries) { // @step loop
            int l = q[0], r = q[1]; // @step+ loop
            answers.add(prefix[r + 1] - prefix[l]); // @step answer
        }
        return answers; // @step return
    }
}
