import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Queue;
import java.util.Set;

public class Bfs {

    public static List<Integer> bfs(int[][] graph, int start) { // @step enter
        Set<Integer> visited = new HashSet<>(); // @step init-visited
        visited.add(start); // @step+ init-visited
        Queue<Integer> queue = new ArrayDeque<>(); // @step init-queue
        queue.add(start); // @step+ init-queue
        List<Integer> order = new ArrayList<>(); // @step init-order
        while (!queue.isEmpty()) { // @step loop
            int node = queue.poll(); // @step dequeue
            order.add(node); // @step visit
            for (int nb : graph[node]) { // @step neighbors
                if (!visited.contains(nb)) { // @step check
                    visited.add(nb); // @step mark
                    queue.add(nb); // @step enqueue
                }
            }
        }
        return order; // @step return
    }
}
