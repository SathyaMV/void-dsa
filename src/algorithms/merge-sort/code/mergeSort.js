function mergeSort(arr) { // @step enter
  sort(arr, 0, arr.length - 1); // @step start
  return arr; // @step return
}

function sort(arr, lo, hi) { // @step sort-enter
  if (lo >= hi) { // @step base
    return; // @step base-return
  }
  const mid = Math.floor((lo + hi) / 2); // @step mid
  sort(arr, lo, mid); // @step sort-left
  sort(arr, mid + 1, hi); // @step sort-right
  merge(arr, lo, mid, hi); // @step merge-call
}

function merge(arr, lo, mid, hi) { // @step merge-enter
  const left = arr.slice(lo, mid + 1); // @step copy-left
  const right = arr.slice(mid + 1, hi + 1); // @step copy-right
  let i = 0, j = 0, k = lo; // @step init-ptrs
  while (i < left.length && j < right.length) { // @step merge-loop
    if (left[i] <= right[j]) { // @step merge-compare
      arr[k] = left[i]; // @step take-left
      i++; // @step+ take-left
    } else {
      arr[k] = right[j]; // @step take-right
      j++; // @step+ take-right
    }
    k++; // @step inc-k
  }
  while (i < left.length) { // @step rest-left
    arr[k] = left[i]; // @step copy-rest-left
    i++; // @step+ copy-rest-left
    k++; // @step+ copy-rest-left
  }
  while (j < right.length) { // @step rest-right
    arr[k] = right[j]; // @step copy-rest-right
    j++; // @step+ copy-rest-right
    k++; // @step+ copy-rest-right
  }
}
