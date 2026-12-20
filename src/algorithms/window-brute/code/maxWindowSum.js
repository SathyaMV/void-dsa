function maxWindowSum(arr, k) { // @step enter
  let best = 0; // @step init-best
  for (let start = 0; start <= arr.length - k; start++) { // @step outer
    let total = 0; // @step init-total
    for (let i = start; i < start + k; i++) { // @step inner
      total += arr[i]; // @step add
    }
    best = Math.max(best, total); // @step update-best
  }
  return best; // @step return
}
