function linearSearch(arr, target) { // @step enter
  for (let i = 0; i < arr.length; i++) { // @step loop
    if (arr[i] === target) { // @step check
      return i; // @step return-found
    }
  }
  return -1; // @step return-not-found
}
