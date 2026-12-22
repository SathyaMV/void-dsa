import java.util.*;

public class Misc1 {
    static int counter = 0;

    static class Counter {
        private int count;
        private final String name;
        Counter(String name) { this.name = name; counter++; }
        Counter() { this("default"); }
        void inc() { count++; }
        int get() { return count; }
        String getName() { return name; }
    }

    static class MinStack {
        private final Stack<Integer> stack = new Stack<>();
        private final Stack<Integer> mins = new Stack<>();
        void push(int x) { stack.push(x); if (mins.isEmpty() || x <= mins.peek()) mins.push(x); }
        int pop() { int x = stack.pop(); if (x == mins.peek()) mins.pop(); return x; }
        int min() { return mins.peek(); }
    }

    static String classify(int n) {
        String size = n < 10 ? "small" : n < 100 ? "medium" : "large";
        switch (size) {
            case "small": return "S";
            case "medium": return "M";
            default: return "L";
        }
    }

    public static void run() {
        Counter a = new Counter("a");
        Counter b = new Counter();
        a.inc(); a.inc(); b.inc();
        System.out.println(a.getName() + a.get() + " " + b.getName() + b.get() + " " + counter);
        MinStack ms = new MinStack();
        for (int x : new int[]{5, 3, 7, 3, 2}) ms.push(x);
        System.out.print(ms.min() + " ");
        ms.pop();
        System.out.print(ms.min() + " ");
        ms.pop();
        System.out.println(ms.min());
        System.out.println(classify(5) + classify(50) + classify(500));
        Map<String, Integer> lhm = new LinkedHashMap<>();
        lhm.put("zeta", 1); lhm.put("alpha", 2); lhm.put("mid", 3); lhm.put("zeta", 9);
        System.out.println(lhm + " " + lhm.keySet() + " " + lhm.values());
        char[][] board = new char[3][3];
        for (char[] row : board) Arrays.fill(row, '.');
        board[1][1] = 'X';
        for (char[] row : board) System.out.println(new String(row));
        System.out.println(Character.isDigit('7') + " " + Character.isLetter('$') + " " + Character.toUpperCase('q') + " " + Character.getNumericValue('8') + " " + (char) ('0' + 5));
        System.out.println(Integer.valueOf('5') + " " + Integer.parseInt("5") + " " + ('5' - '0'));
        int[] arr = {3, -1, 4, -1, 5, -9, 2, 6};
        int best = Integer.MIN_VALUE, cur = 0;
        for (int x : arr) { cur = Math.max(x, cur + x); best = Math.max(best, cur); }
        System.out.println("kadane " + best);
        List<List<Integer>> tri = new ArrayList<>();
        for (int i = 0; i < 5; i++) {
            List<Integer> row = new ArrayList<>();
            for (int j = 0; j <= i; j++) row.add(j == 0 || j == i ? 1 : tri.get(i - 1).get(j - 1) + tri.get(i - 1).get(j));
            tri.add(row);
        }
        System.out.println(tri);
        Set<String> ts = new TreeSet<>(List.of("pear", "apple", "fig"));
        System.out.println(ts + " " + ((TreeSet<String>) ts).first());
        double avg = (double) (1 + 2 + 4) / 3;
        System.out.println(avg + " " + (1 + 2 + 4) / 3 + " " + (float) 1 / 3);
        boolean flag = true;
        flag &= false;
        flag |= 5 > 3;
        System.out.println(flag + " " + (true ^ true) + " " + !flag);
        long fact = 1;
        for (int i = 2; i <= 20; i++) fact *= i;
        System.out.println(fact);
        int overflowFact = 1;
        for (int i = 2; i <= 13; i++) overflowFact *= i;
        System.out.println(overflowFact);
        System.out.println(Integer.MAX_VALUE * 2 + " " + (Integer.MAX_VALUE + Integer.MAX_VALUE));
        System.out.println(Objects.equals(null, null) + " " + Objects.hash(1, 2, 3) + " " + "ab".hashCode() + " " + List.of(1, 2).hashCode());
    }

    public static void main(String[] args) { run(); }
}
