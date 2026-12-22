public class Numbers1 {
    static int gcd(int a, int b) { return b == 0 ? a : gcd(b, a % b); }

    public static void run() {
        int big = Integer.MAX_VALUE;
        big++;
        System.out.println(big + " " + (Integer.MAX_VALUE + 1) + " " + Integer.MIN_VALUE / -1);
        System.out.println(7 / 2 + " " + (-7 / 2) + " " + (-7 % 3) + " " + 7.0 / 2 + " " + 1 / 3.0);
        long l = 1L << 40;
        System.out.println(l + " " + (l * 3) + " " + Long.MAX_VALUE);
        char c = 'a';
        c += 2;
        int code = c;
        char next = (char) (c + 1);
        System.out.println(c + " " + code + " " + next + " " + (char) 65 + ('a' + 1) + " " + (int) 'z');
        double d = 10;
        System.out.println(d + " " + (int) 3.99 + " " + (int) -3.99 + " " + Math.round(2.5) + " " + Math.round(-2.5) + " " + Math.abs(-4));
        System.out.println(gcd(84, 36) + " " + Integer.toBinaryString(10) + " " + Integer.parseInt("-123") + " " + Integer.compare(3, 7));
        System.out.println(0.1 + 0.2);
        System.out.println(100.0 / 3);
        System.out.println(1e10 + " " + 1.0e-5 + " " + 12345678.9);
        int x = 5;
        x += 3.7;
        System.out.println(x);
        int[] counts = new int[26];
        for (char ch : "hello".toCharArray()) counts[ch - 'a']++;
        System.out.println(counts['l' - 'a'] + " " + counts[7]);
        System.out.println(5 & 3 | 8 ^ 2);
        System.out.println(-17 >> 2);
        System.out.println(-17 >>> 28);
        System.out.println(Math.max(3, 7.5) + " " + Math.min(-1, 2) + " " + Math.pow(2, 10) + " " + Math.sqrt(16));
    }

    public static void main(String[] args) { run(); }
}
