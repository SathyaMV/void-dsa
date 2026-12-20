function factorial(n) { // @step enter
  if (n <= 1) { // @step base
    return 1; // @step base-return
  }
  const sub = factorial(n - 1); // @step recurse
  return n * sub; // @step combine
}
