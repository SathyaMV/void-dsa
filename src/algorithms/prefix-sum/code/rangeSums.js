function rangeSums(arr, queries) { // @step enter
  const prefix = new Array(arr.length + 1).fill(0); // @step init-prefix
  for (let i = 0; i < arr.length; i++) { // @step build-loop
    prefix[i + 1] = prefix[i] + arr[i]; // @step build
  }
  const answers = []; // @step init-answers
  for (const [l, r] of queries) { // @step loop
    answers.push(prefix[r + 1] - prefix[l]); // @step answer
  }
  return answers; // @step return
}
