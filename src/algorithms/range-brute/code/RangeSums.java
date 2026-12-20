import java.util.ArrayList;
import java.util.List;

public class RangeSums {

    public static List<Integer> rangeSums(int[] arr, int[][] queries) { // @step enter
        List<Integer> answers = new ArrayList<>(); // @step init-answers
        for (int[] q : queries) { // @step loop
            int l = q[0], r = q[1]; // @step+ loop
            int total = 0; // @step init-total
            for (int i = l; i <= r; i++) { // @step inner
                total += arr[i]; // @step add
            }
            answers.add(total); // @step push
        }
        return answers; // @step return
    }
}
