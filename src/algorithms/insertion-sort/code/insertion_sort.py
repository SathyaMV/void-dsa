def insertion_sort(arr):  # @step enter
    for i in range(1, len(arr)):  # @step outer
        key = arr[i]  # @step take-key
        j = i - 1  # @step init-j
        while j >= 0 and arr[j] > key:  # @step check
            arr[j + 1] = arr[j]  # @step shift
            j -= 1  # @step dec-j
        arr[j + 1] = key  # @step insert
    return arr  # @step return
