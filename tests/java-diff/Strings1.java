public class Strings1 {
    static boolean isPalindrome(String s) {
        int i = 0, j = s.length() - 1;
        while (i < j) {
            if (s.charAt(i) != s.charAt(j)) return false;
            i++;
            j--;
        }
        return true;
    }

    public static void run() {
        String s = "Hello, World";
        System.out.println(s.length() + " " + s.charAt(4) + " " + s.indexOf('o') + " " + s.indexOf("World") + " " + s.substring(7) + " " + s.substring(0, 5));
        System.out.println(s.toUpperCase() + s.toLowerCase() + s.replace('l', 'L') + s.contains("lo,"));
        String[] parts = "a,b,,c,,".split(",");
        System.out.println(parts.length + " " + String.join("|", parts));
        System.out.println("  trim me ".trim() + "|" + "abc".compareTo("abd") + " " + "b".compareTo("a") + " " + "apple".compareTo("app"));
        System.out.println(isPalindrome("racecar") + " " + isPalindrome("ab"));
        StringBuilder sb = new StringBuilder("abc");
        sb.reverse();
        sb.insert(0, 'x').append(1).append(2.5).append(true);
        sb.setCharAt(1, 'Z');
        sb.deleteCharAt(2);
        System.out.println(sb + " " + sb.length());
        char[] cs = {'d', 'a', 'c', 'b'};
        java.util.Arrays.sort(cs);
        System.out.println(new String(cs) + String.valueOf(cs) + cs.length);
        System.out.println("x" + 1 + 2 + " " + (1 + 2) + "x" + 'a' + 'b' + " " + ('a' + 'b'));
        String n = null;
        System.out.println("null concat: " + n);
        System.out.println(String.valueOf(3.0) + String.valueOf(true) + String.valueOf('c') + Integer.toString(42));
        System.out.println("Hi %s, you are %d (%.2f)".formatted("Al", 30, 1.5).length());
        System.out.printf("%5d|%-5s|%05.1f|%c|%b%n", 42, "ab", 3.14159, 'q', true);
        System.out.println(String.format("%,d", 1234567));
        System.out.println("a-b-c".lastIndexOf('-') + " " + "abc".repeat(2) + " " + "".isEmpty() + " " + "AbC".equalsIgnoreCase("aBc"));
    }

    public static void main(String[] args) { run(); }
}
