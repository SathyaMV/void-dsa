import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

public class Dfs {

    public static List<Integer> dfs(int[][] graph, int start) { // @step enter
        Set<Integer> visited = new HashSet<>(); // @step init-visited
        Deque<Integer> stack = new ArrayDeque<>(); // @step init-stack
        stack.push(start); // @step+ init-stack
        List<Integer> order = new ArrayList<>(); // @step init-order
        while (!stack.isEmpty()) { // @step loop
            int node = stack.pop(); // @step pop
            if (visited.contains(node)) { // @step check-visited
                continue; // @step skip
            }
            visited.add(node); // @step mark
            order.add(node); // @step visit
            for (int k = graph[node].length - 1; k >= 0; k--) { // @step neighbors
                int nb = graph[node][k]; // @step pick
                if (!visited.contains(nb)) { // @step check
                    stack.push(nb); // @step push
                }
            }
        }
        return order; // @step return
    }
}
