public class Factorial {

    public static int factorial(int n) { // @step enter
        if (n <= 1) { // @step base
            return 1; // @step base-return
        }
        int sub = factorial(n - 1); // @step recurse
        return n * sub; // @step combine
    }
}
