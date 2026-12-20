function quickSort(arr) { // @step enter
  sort(arr, 0, arr.length - 1); // @step start
  return arr; // @step return
}

function sort(arr, lo, hi) { // @step sort-enter
  if (lo >= hi) { // @step base
    return; // @step base-return
  }
  const p = partition(arr, lo, hi); // @step partition-call
  sort(arr, lo, p - 1); // @step sort-left
  sort(arr, p + 1, hi); // @step sort-right
}

function partition(arr, lo, hi) { // @step part-enter
  const pivot = arr[hi]; // @step pick-pivot
  let i = lo; // @step init-i
  for (let j = lo; j < hi; j++) { // @step loop
    if (arr[j] < pivot) { // @step compare
      [arr[i], arr[j]] = [arr[j], arr[i]]; // @step swap
      i++; // @step inc-i
    }
  }
  [arr[i], arr[hi]] = [arr[hi], arr[i]]; // @step place-pivot
  return i; // @step part-return
}
