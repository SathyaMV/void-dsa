def quick_sort(arr):  # @step enter
    sort(arr, 0, len(arr) - 1)  # @step start
    return arr  # @step return


def sort(arr, lo, hi):  # @step sort-enter
    if lo >= hi:  # @step base
        return  # @step base-return
    p = partition(arr, lo, hi)  # @step partition-call
    sort(arr, lo, p - 1)  # @step sort-left
    sort(arr, p + 1, hi)  # @step sort-right


def partition(arr, lo, hi):  # @step part-enter
    pivot = arr[hi]  # @step pick-pivot
    i = lo  # @step init-i
    for j in range(lo, hi):  # @step loop
        if arr[j] < pivot:  # @step compare
            arr[i], arr[j] = arr[j], arr[i]  # @step swap
            i += 1  # @step inc-i
    arr[i], arr[hi] = arr[hi], arr[i]  # @step place-pivot
    return i  # @step part-return
