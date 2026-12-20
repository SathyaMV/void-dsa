function isPalindrome(s) { // @step enter
  const rev = s.split("").reverse().join(""); // @step reverse
  return s === rev; // @step compare
}
