def max_window_sum(arr, k):  # @step enter
    window = 0  # @step init-window
    for i in range(k):  # @step first-loop
        window += arr[i]  # @step first-add
    best = window  # @step init-best
    for i in range(k, len(arr)):  # @step slide
        window += arr[i] - arr[i - k]  # @step move
        best = max(best, window)  # @step update-best
    return best  # @step return
