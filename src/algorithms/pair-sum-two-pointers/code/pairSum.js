function pairSum(arr, target) { // @step enter
  let left = 0; // @step init-left
  let right = arr.length - 1; // @step init-right
  while (left < right) { // @step loop
    const total = arr[left] + arr[right]; // @step total
    if (total === target) { // @step check-equal
      return [left, right]; // @step return-found
    } else if (total < target) { // @step check-less
      left++; // @step move-left
    } else {
      right--; // @step move-right
    }
  }
  return []; // @step return-none
}
