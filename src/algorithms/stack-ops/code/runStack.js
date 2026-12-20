function runStack(ops, vals) { // @step enter
  const stack = []; // @step init
  const out = []; // @step init-out
  for (let k = 0; k < ops.length; k++) { // @step loop
    if (ops[k] === "push") { // @step is-push
      stack.push(vals[k]); // @step push
    } else if (ops[k] === "pop") { // @step is-pop
      out.push(stack.pop()); // @step pop
    } else {
      out.push(stack[stack.length - 1]); // @step peek
    }
  }
  return out; // @step return
}
