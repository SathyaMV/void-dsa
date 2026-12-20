def binary_search(arr, target):  # @step enter
    left = 0  # @step init-left
    right = len(arr) - 1  # @step init-right

    while left <= right:  # @step loop-check
        mid = (left + right) // 2  # @step compute-mid

        if arr[mid] == target:  # @step check-found
            return mid  # @step return-found
        elif arr[mid] < target:  # @step check-less
            left = mid + 1  # @step move-left
        else:
            right = mid - 1  # @step move-right

    return -1  # @step return-not-found
