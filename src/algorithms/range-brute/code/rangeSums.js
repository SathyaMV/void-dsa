function rangeSums(arr, queries) { // @step enter
  const answers = []; // @step init-answers
  for (const [l, r] of queries) { // @step loop
    let total = 0; // @step init-total
    for (let i = l; i <= r; i++) { // @step inner
      total += arr[i]; // @step add
    }
    answers.push(total); // @step push
  }
  return answers; // @step return
}
