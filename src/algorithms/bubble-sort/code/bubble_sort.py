def bubble_sort(arr):  # @step enter
    n = len(arr)  # @step init-n
    for i in range(n - 1):  # @step outer
        swapped = False  # @step reset-swapped
        for j in range(n - 1 - i):  # @step inner
            if arr[j] > arr[j + 1]:  # @step compare
                arr[j], arr[j + 1] = arr[j + 1], arr[j]  # @step swap
                swapped = True  # @step mark-swapped
        if not swapped:  # @step check-swapped
            break  # @step early-exit
    return arr  # @step return
