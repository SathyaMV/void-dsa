public class Fib {

    public static int fib(int n) { // @step enter
        if (n <= 1) { // @step base
            return n; // @step base-return
        }
        int a = fib(n - 1); // @step call-left
        int b = fib(n - 2); // @step call-right
        return a + b; // @step combine
    }
}
