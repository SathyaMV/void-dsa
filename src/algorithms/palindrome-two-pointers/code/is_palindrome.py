def is_palindrome(s):  # @step enter
    left = 0  # @step init-left
    right = len(s) - 1  # @step init-right
    while left < right:  # @step loop
        if s[left] != s[right]:  # @step check
            return False  # @step return-false
        left += 1  # @step move-left
        right -= 1  # @step move-right
    return True  # @step return-true
