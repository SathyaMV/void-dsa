function insertAt(arr, index, value) { // @step enter
  arr.push(0); // @step grow
  for (let i = arr.length - 1; i > index; i--) { // @step loop
    arr[i] = arr[i - 1]; // @step shift
  }
  arr[index] = value; // @step place
  return arr; // @step return
}
