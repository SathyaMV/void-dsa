function insertionSort(arr) { // @step enter
  for (let i = 1; i < arr.length; i++) { // @step outer
    const key = arr[i]; // @step take-key
    let j = i - 1; // @step init-j
    while (j >= 0 && arr[j] > key) { // @step check
      arr[j + 1] = arr[j]; // @step shift
      j--; // @step dec-j
    }
    arr[j + 1] = key; // @step insert
  }
  return arr; // @step return
}
