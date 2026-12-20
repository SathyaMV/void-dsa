function isValid(s) { // @step enter
  const stack = []; // @step init
  const pairs = { ")": "(", "]": "[", "}": "{" }; // @step init-pairs
  for (const ch of s) { // @step loop
    if (ch === "(" || ch === "[" || ch === "{") { // @step is-open
      stack.push(ch); // @step push
    } else if (stack.length === 0 || stack.pop() !== pairs[ch]) { // @step check-close
      return false; // @step return-false
    }
  }
  return stack.length === 0; // @step return-end
}
