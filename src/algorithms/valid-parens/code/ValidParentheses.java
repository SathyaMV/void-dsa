import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;

public class ValidParentheses {

    public static boolean isValid(String s) { // @step enter
        Deque<Character> stack = new ArrayDeque<>(); // @step init
        Map<Character, Character> pairs = Map.of(')', '(', ']', '[', '}', '{'); // @step init-pairs
        for (char ch : s.toCharArray()) { // @step loop
            if (ch == '(' || ch == '[' || ch == '{') { // @step is-open
                stack.push(ch); // @step push
            } else if (stack.isEmpty() || !stack.pop().equals(pairs.get(ch))) { // @step check-close
                return false; // @step return-false
            }
        }
        return stack.isEmpty(); // @step return-end
    }
}
