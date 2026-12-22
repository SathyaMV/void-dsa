import java.util.*;

public class Classes1 {
    static class Node {
        int val;
        Node left, right;
        Node(int val) { this.val = val; }
    }

    static class Point implements Comparable<Point> {
        final int x, y;
        Point(int x, int y) { this.x = x; this.y = y; }
        public int compareTo(Point o) { return x != o.x ? Integer.compare(x, o.x) : Integer.compare(y, o.y); }
        @Override public boolean equals(Object o) {
            if (!(o instanceof Point)) return false;
            Point p = (Point) o;
            return x == p.x && y == p.y;
        }
        @Override public int hashCode() { return 31 * x + y; }
        @Override public String toString() { return "(" + x + "," + y + ")"; }
    }

    static Node insert(Node root, int v) {
        if (root == null) return new Node(v);
        if (v < root.val) root.left = insert(root.left, v);
        else root.right = insert(root.right, v);
        return root;
    }

    static void inorder(Node n, List<Integer> out) {
        if (n == null) return;
        inorder(n.left, out);
        out.add(n.val);
        inorder(n.right, out);
    }

    static int height(Node n) { return n == null ? 0 : 1 + Math.max(height(n.left), height(n.right)); }

    public static void run() {
        Node root = null;
        for (int v : new int[]{50, 30, 70, 20, 40, 60, 80, 35}) root = insert(root, v);
        List<Integer> out = new ArrayList<>();
        inorder(root, out);
        System.out.println(out + " height=" + height(root));
        Set<Point> pts = new HashSet<>();
        pts.add(new Point(1, 2));
        pts.add(new Point(1, 2));
        pts.add(new Point(3, 4));
        System.out.println(pts.size() + " " + pts.contains(new Point(3, 4)));
        List<Point> sorted = new ArrayList<>(List.of(new Point(3, 1), new Point(1, 5), new Point(1, 2)));
        Collections.sort(sorted);
        System.out.println(sorted);
        sorted.sort((a, b) -> b.y - a.y);
        System.out.println(sorted);
        int[][] grid = new int[3][4];
        for (int i = 0; i < 3; i++) for (int j = 0; j < 4; j++) grid[i][j] = i * j;
        System.out.println(Arrays.toString(grid[2]) + " " + Arrays.deepToString(new int[][]{{1, 2}, {3}}));
        int[][] dp = new int[5][5];
        for (int[] row : dp) Arrays.fill(row, -1);
        dp[0][0] = 0;
        System.out.println(dp[0][0] + " " + dp[4][4]);
        Object o = "str";
        String kind = o instanceof String ? "string" : "other";
        System.out.println(kind);
        int day = 3;
        switch (day) {
            case 1: System.out.println("one"); break;
            case 2:
            case 3: System.out.println("two or three");
            case 4: System.out.println("fall through"); break;
            default: System.out.println("other");
        }
        outer:
        for (int i = 0; i < 5; i++) {
            for (int j = 0; j < 5; j++) {
                if (i * j == 6) { System.out.println("found " + i + " " + j); break outer; }
            }
        }
        int k = 0;
        do { k += 3; } while (k < 10);
        System.out.println(k);
        try {
            int[] a = new int[2];
            a[2] = 1;
        } catch (ArrayIndexOutOfBoundsException e) {
            System.out.println("caught " + e.getMessage());
        }
        try {
            throw new IllegalStateException("bad state");
        } catch (RuntimeException e) {
            System.out.println(e.getMessage());
        } finally {
            System.out.println("finally");
        }
        Integer boxed = null;
        try {
            int v = boxed;
            System.out.println(v);
        } catch (NullPointerException e) {
            System.out.println("NPE");
        }
        List<Integer> nums = new ArrayList<>(List.of(1, 2, 3, 4));
        try {
            for (int v : nums) if (v == 2) nums.remove(Integer.valueOf(v));
        } catch (ConcurrentModificationException e) {
            System.out.println("CME");
        }
        Iterator<Integer> it = nums.iterator();
        while (it.hasNext()) if (it.next() % 2 == 1) it.remove();
        System.out.println(nums);
    }

    public static void main(String[] args) { run(); }
}
