import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.List;
import java.util.Queue;

public class RunQueue {

    public static List<Integer> runQueue(String[] ops, int[] vals) { // @step enter
        Queue<Integer> queue = new ArrayDeque<>(); // @step init
        List<Integer> out = new ArrayList<>(); // @step init-out
        for (int k = 0; k < ops.length; k++) { // @step loop
            if (ops[k].equals("enqueue")) { // @step is-enqueue
                queue.offer(vals[k]); // @step enqueue
            } else if (ops[k].equals("dequeue")) { // @step is-dequeue
                out.add(queue.poll()); // @step dequeue
            } else {
                out.add(queue.peek()); // @step front
            }
        }
        return out; // @step return
    }
}
