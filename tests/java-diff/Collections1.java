import java.util.*;

public class Collections1 {
    public static void run() {
        Map<String, Integer> counts = new HashMap<>();
        String[] words = {"banana", "apple", "cherry", "apple", "date", "banana", "apple", "elderberry", "fig", "grape"};
        for (String w : words) counts.put(w, counts.getOrDefault(w, 0) + 1);
        System.out.println(counts);
        for (Map.Entry<String, Integer> e : counts.entrySet()) System.out.print(e.getKey() + "=" + e.getValue() + ";");
        System.out.println();
        Set<Integer> set = new HashSet<>(Arrays.asList(40, 3, 17, 99, 64, 1, 33, 1000, -5));
        System.out.println(set);
        Map<Character, Integer> freq = new TreeMap<>();
        for (char c : "mississippi".toCharArray()) freq.merge(c, 1, Integer::sum);
        System.out.println(freq);
        PriorityQueue<Integer> pq = new PriorityQueue<>((a, b) -> b - a);
        for (int x : new int[]{5, 1, 8, 3, 9, 2}) pq.offer(x);
        System.out.println(pq);
        StringBuilder sb = new StringBuilder();
        while (!pq.isEmpty()) sb.append(pq.poll()).append(' ');
        System.out.println(sb.toString().trim());
        Deque<Integer> stack = new ArrayDeque<>();
        stack.push(1); stack.push(2); stack.push(3);
        System.out.println(stack + " peek=" + stack.peek());
        Queue<String> q = new LinkedList<>();
        q.add("a"); q.add("b"); q.offer("c");
        System.out.println(q.poll() + q.peek() + q.size());
        List<Integer> list = new ArrayList<>(List.of(5, 3, 8, 1));
        Collections.sort(list);
        list.remove(Integer.valueOf(8));
        list.remove(0);
        System.out.println(list + " " + list.indexOf(5) + " " + list.contains(3));
        Map<Integer, List<Integer>> graph = new HashMap<>();
        graph.computeIfAbsent(1, k -> new ArrayList<>()).add(2);
        graph.computeIfAbsent(1, k -> new ArrayList<>()).add(3);
        System.out.println(graph);
    }

    public static void main(String[] args) { run(); }
}
