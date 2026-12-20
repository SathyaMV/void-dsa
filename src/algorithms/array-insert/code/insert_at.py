def insert_at(arr, index, value):  # @step enter
    arr.append(0)  # @step grow
    for i in range(len(arr) - 1, index, -1):  # @step loop
        arr[i] = arr[i - 1]  # @step shift
    arr[index] = value  # @step place
    return arr  # @step return
