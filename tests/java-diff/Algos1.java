import java.util.*;

public class Algos1 {
    static int[] memo = new int[50];

    static int fib(int n) {
        if (n <= 1) return n;
        if (memo[n] != 0) return memo[n];
        return memo[n] = fib(n - 1) + fib(n - 2);
    }

    static void permute(String prefix, String rest, List<String> out) {
        if (rest.isEmpty()) { out.add(prefix); return; }
        for (int i = 0; i < rest.length(); i++) permute(prefix + rest.charAt(i), rest.substring(0, i) + rest.substring(i + 1), out);
    }

    static List<Integer> bfs(int[][] g, int s) {
        boolean[] seen = new boolean[g.length];
        List<Integer> order = new ArrayList<>();
        Deque<Integer> q = new ArrayDeque<>();
        q.offer(s);
        seen[s] = true;
        while (!q.isEmpty()) {
            int u = q.poll();
            order.add(u);
            for (int v : g[u]) if (!seen[v]) { seen[v] = true; q.offer(v); }
        }
        return order;
    }

    static int lis(int[] a) {
        int[] dp = new int[a.length];
        int best = 0;
        for (int i = 0; i < a.length; i++) {
            dp[i] = 1;
            for (int j = 0; j < i; j++) if (a[j] < a[i]) dp[i] = Math.max(dp[i], dp[j] + 1);
            best = Math.max(best, dp[i]);
        }
        return best;
    }

    public static void run() {
        System.out.println(fib(40));
        List<String> perms = new ArrayList<>();
        permute("", "abc", perms);
        System.out.println(perms);
        System.out.println(bfs(new int[][]{{1, 2}, {0, 3}, {0, 3}, {1, 2, 4}, {3}}, 0));
        System.out.println(lis(new int[]{10, 9, 2, 5, 3, 7, 101, 18}));
        int[] arr = {5, 2, 9, 1, 5, 6};
        int[] copy = Arrays.copyOf(arr, 8);
        Arrays.sort(arr);
        System.out.println(Arrays.toString(arr) + Arrays.toString(copy) + Arrays.binarySearch(arr, 6));
        Integer[] boxed = {3, 1, 2};
        Arrays.sort(boxed, Collections.reverseOrder());
        System.out.println(Arrays.toString(boxed));
        Map<String, List<String>> groups = new TreeMap<>();
        for (String w : new String[]{"eat", "tea", "tan", "ate", "nat", "bat"}) {
            char[] k = w.toCharArray();
            Arrays.sort(k);
            groups.computeIfAbsent(new String(k), x -> new ArrayList<>()).add(w);
        }
        System.out.println(groups);
        long sum = 0;
        for (int i = 1; i <= 100000; i++) sum += i;
        System.out.println(sum);
        StringBuilder bits = new StringBuilder();
        for (int n = 13; n > 0; n /= 2) bits.insert(0, n % 2);
        System.out.println(bits);
        TreeMap<Integer, String> tm = new TreeMap<>(Map.of(10, "a", 20, "b", 30, "c"));
        System.out.println(tm.floorKey(25) + " " + tm.ceilingKey(25) + " " + tm.firstKey() + " " + tm.headMap(20));
        int[] nums = {2, 7, 11, 15};
        Map<Integer, Integer> seen = new HashMap<>();
        for (int i = 0; i < nums.length; i++) {
            if (seen.containsKey(9 - nums[i])) System.out.println("[" + seen.get(9 - nums[i]) + ", " + i + "]");
            seen.put(nums[i], i);
        }
    }

    public static void main(String[] args) { run(); }
}
