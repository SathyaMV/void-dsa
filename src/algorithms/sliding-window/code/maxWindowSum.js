function maxWindowSum(arr, k) { // @step enter
  let window = 0; // @step init-window
  for (let i = 0; i < k; i++) { // @step first-loop
    window += arr[i]; // @step first-add
  }
  let best = window; // @step init-best
  for (let i = k; i < arr.length; i++) { // @step slide
    window += arr[i] - arr[i - k]; // @step move
    best = Math.max(best, window); // @step update-best
  }
  return best; // @step return
}
