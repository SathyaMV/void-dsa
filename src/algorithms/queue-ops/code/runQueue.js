function runQueue(ops, vals) { // @step enter
  const queue = []; // @step init
  const out = []; // @step init-out
  for (let k = 0; k < ops.length; k++) { // @step loop
    if (ops[k] === "enqueue") { // @step is-enqueue
      queue.push(vals[k]); // @step enqueue
    } else if (ops[k] === "dequeue") { // @step is-dequeue
      out.push(queue.shift()); // @step dequeue
    } else {
      out.push(queue[0]); // @step front
    }
  }
  return out; // @step return
}
