import java.util.HashMap;
import java.util.Map;

public class FibMemo {

    public static int fibMemo(int n) { // @step start
        Map<Integer, Integer> memo = new HashMap<>(); // @step init-memo
        int answer = fib(n, memo); // @step call
        return answer; // @step return
    }

    static int fib(int n, Map<Integer, Integer> memo) { // @step enter
        if (n <= 1) { // @step base
            return n; // @step base-return
        }
        if (memo.containsKey(n)) { // @step check-memo
            return memo.get(n); // @step memo-hit
        }
        int a = fib(n - 1, memo); // @step call-left
        int b = fib(n - 2, memo); // @step call-right
        memo.put(n, a + b); // @step store
        return a + b; // @step combine
    }
}
