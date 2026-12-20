function deleteAt(arr, index) { // @step enter
  for (let i = index; i < arr.length - 1; i++) { // @step loop
    arr[i] = arr[i + 1]; // @step shift
  }
  arr.pop(); // @step shrink
  return arr; // @step return
}
