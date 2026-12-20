def merge_sort(arr):  # @step enter
    sort(arr, 0, len(arr) - 1)  # @step start
    return arr  # @step return


def sort(arr, lo, hi):  # @step sort-enter
    if lo >= hi:  # @step base
        return  # @step base-return
    mid = (lo + hi) // 2  # @step mid
    sort(arr, lo, mid)  # @step sort-left
    sort(arr, mid + 1, hi)  # @step sort-right
    merge(arr, lo, mid, hi)  # @step merge-call


def merge(arr, lo, mid, hi):  # @step merge-enter
    left = arr[lo:mid + 1]  # @step copy-left
    right = arr[mid + 1:hi + 1]  # @step copy-right
    i, j, k = 0, 0, lo  # @step init-ptrs
    while i < len(left) and j < len(right):  # @step merge-loop
        if left[i] <= right[j]:  # @step merge-compare
            arr[k] = left[i]  # @step take-left
            i += 1  # @step+ take-left
        else:
            arr[k] = right[j]  # @step take-right
            j += 1  # @step+ take-right
        k += 1  # @step inc-k
    while i < len(left):  # @step rest-left
        arr[k] = left[i]  # @step copy-rest-left
        i += 1  # @step+ copy-rest-left
        k += 1  # @step+ copy-rest-left
    while j < len(right):  # @step rest-right
        arr[k] = right[j]  # @step copy-rest-right
        j += 1  # @step+ copy-rest-right
        k += 1  # @step+ copy-rest-right
