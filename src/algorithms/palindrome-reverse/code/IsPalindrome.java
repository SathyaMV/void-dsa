public class IsPalindrome {

    public static boolean isPalindrome(String s) { // @step enter
        String rev = new StringBuilder(s).reverse().toString(); // @step reverse
        return s.equals(rev); // @step compare
    }
}
