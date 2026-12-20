import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.List;

public class RunStack {

    public static List<Integer> runStack(String[] ops, int[] vals) { // @step enter
        Deque<Integer> stack = new ArrayDeque<>(); // @step init
        List<Integer> out = new ArrayList<>(); // @step init-out
        for (int k = 0; k < ops.length; k++) { // @step loop
            if (ops[k].equals("push")) { // @step is-push
                stack.push(vals[k]); // @step push
            } else if (ops[k].equals("pop")) { // @step is-pop
                out.add(stack.pop()); // @step pop
            } else {
                out.add(stack.peek()); // @step peek
            }
        }
        return out; // @step return
    }
}
