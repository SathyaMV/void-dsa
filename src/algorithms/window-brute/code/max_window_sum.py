def max_window_sum(arr, k):  # @step enter
    best = 0  # @step init-best
    for start in range(len(arr) - k + 1):  # @step outer
        total = 0  # @step init-total
        for i in range(start, start + k):  # @step inner
            total += arr[i]  # @step add
        best = max(best, total)  # @step update-best
    return best  # @step return
