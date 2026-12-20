function binarySearch(arr, target) { // @step enter
  let left = 0; // @step init-left
  let right = arr.length - 1; // @step init-right

  while (left <= right) { // @step loop-check
    const mid = Math.floor((left + right) / 2); // @step compute-mid

    if (arr[mid] === target) { // @step check-found
      return mid; // @step return-found
    } else if (arr[mid] < target) { // @step check-less
      left = mid + 1; // @step move-left
    } else {
      right = mid - 1; // @step move-right
    }
  }

  return -1; // @step return-not-found
}
