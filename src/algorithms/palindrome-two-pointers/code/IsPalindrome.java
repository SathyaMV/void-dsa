public class IsPalindrome {

    public static boolean isPalindrome(String s) { // @step enter
        int left = 0; // @step init-left
        int right = s.length() - 1; // @step init-right
        while (left < right) { // @step loop
            if (s.charAt(left) != s.charAt(right)) { // @step check
                return false; // @step return-false
            }
            left++; // @step move-left
            right--; // @step move-right
        }
        return true; // @step return-true
    }
}
