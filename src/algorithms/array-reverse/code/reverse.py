def reverse(arr):  # @step enter
    left = 0  # @step init-left
    right = len(arr) - 1  # @step init-right
    while left < right:  # @step loop
        arr[left], arr[right] = arr[right], arr[left]  # @step swap
        left += 1  # @step move-left
        right -= 1  # @step move-right
    return arr  # @step return
