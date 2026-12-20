function selectionSort(arr) { // @step enter
  const n = arr.length; // @step init-n
  for (let i = 0; i < n - 1; i++) { // @step outer
    let smallest = i; // @step init-smallest
    for (let j = i + 1; j < n; j++) { // @step inner
      if (arr[j] < arr[smallest]) { // @step compare
        smallest = j; // @step new-smallest
      }
    }
    if (smallest !== i) { // @step check-swap
      [arr[i], arr[smallest]] = [arr[smallest], arr[i]]; // @step swap
    }
  }
  return arr; // @step return
}
