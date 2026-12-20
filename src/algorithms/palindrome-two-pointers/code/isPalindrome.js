function isPalindrome(s) { // @step enter
  let left = 0; // @step init-left
  let right = s.length - 1; // @step init-right
  while (left < right) { // @step loop
    if (s[left] !== s[right]) { // @step check
      return false; // @step return-false
    }
    left++; // @step move-left
    right--; // @step move-right
  }
  return true; // @step return-true
}
