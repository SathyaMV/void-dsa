def selection_sort(arr):  # @step enter
    n = len(arr)  # @step init-n
    for i in range(n - 1):  # @step outer
        smallest = i  # @step init-smallest
        for j in range(i + 1, n):  # @step inner
            if arr[j] < arr[smallest]:  # @step compare
                smallest = j  # @step new-smallest
        if smallest != i:  # @step check-swap
            arr[i], arr[smallest] = arr[smallest], arr[i]  # @step swap
    return arr  # @step return
