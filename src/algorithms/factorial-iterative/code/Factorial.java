public class Factorial {

    public static int factorial(int n) { // @step enter
        int result = 1; // @step init
        for (int i = 2; i <= n; i++) { // @step loop
            result *= i; // @step multiply
        }
        return result; // @step return
    }
}
