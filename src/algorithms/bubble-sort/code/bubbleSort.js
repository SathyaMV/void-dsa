function bubbleSort(arr) { // @step enter
  const n = arr.length; // @step init-n
  for (let i = 0; i < n - 1; i++) { // @step outer
    let swapped = false; // @step reset-swapped
    for (let j = 0; j < n - 1 - i; j++) { // @step inner
      if (arr[j] > arr[j + 1]) { // @step compare
        [arr[j], arr[j + 1]] = [arr[j + 1], arr[j]]; // @step swap
        swapped = true; // @step mark-swapped
      }
    }
    if (!swapped) { // @step check-swapped
      break; // @step early-exit
    }
  }
  return arr; // @step return
}
