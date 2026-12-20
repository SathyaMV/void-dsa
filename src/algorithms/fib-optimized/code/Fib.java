public class Fib {

    public static int fib(int n) { // @step enter
        if (n <= 1) { // @step base
            return n; // @step base-return
        }
        int prev = 0; // @step init-prev
        int curr = 1; // @step init-curr
        for (int i = 2; i <= n; i++) { // @step loop
            int nxt = prev + curr; // @step compute
            prev = curr; // @step shift-prev
            curr = nxt; // @step shift-curr
        }
        return curr; // @step return
    }
}
