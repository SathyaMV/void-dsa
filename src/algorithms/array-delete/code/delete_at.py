def delete_at(arr, index):  # @step enter
    for i in range(index, len(arr) - 1):  # @step loop
        arr[i] = arr[i + 1]  # @step shift
    arr.pop()  # @step shrink
    return arr  # @step return
