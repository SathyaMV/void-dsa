function factorial(n) { // @step enter
  let result = 1; // @step init
  for (let i = 2; i <= n; i++) { // @step loop
    result *= i; // @step multiply
  }
  return result; // @step return
}
