def linear_search(arr, target):  # @step enter
    for i in range(len(arr)):  # @step loop
        if arr[i] == target:  # @step check
            return i  # @step return-found
    return -1  # @step return-not-found
