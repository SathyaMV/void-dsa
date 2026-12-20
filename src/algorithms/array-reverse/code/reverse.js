function reverse(arr) { // @step enter
  let left = 0; // @step init-left
  let right = arr.length - 1; // @step init-right
  while (left < right) { // @step loop
    [arr[left], arr[right]] = [arr[right], arr[left]]; // @step swap
    left++; // @step move-left
    right--; // @step move-right
  }
  return arr; // @step return
}
