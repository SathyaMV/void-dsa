def pair_sum(arr, target):  # @step enter
    left = 0  # @step init-left
    right = len(arr) - 1  # @step init-right
    while left < right:  # @step loop
        total = arr[left] + arr[right]  # @step total
        if total == target:  # @step check-equal
            return [left, right]  # @step return-found
        elif total < target:  # @step check-less
            left += 1  # @step move-left
        else:
            right -= 1  # @step move-right
    return []  # @step return-none
