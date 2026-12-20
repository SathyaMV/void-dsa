function dfs(graph, start) { // @step enter
  const visited = new Set(); // @step init-visited
  const stack = [start]; // @step init-stack
  const order = []; // @step init-order
  while (stack.length > 0) { // @step loop
    const node = stack.pop(); // @step pop
    if (visited.has(node)) { // @step check-visited
      continue; // @step skip
    }
    visited.add(node); // @step mark
    order.push(node); // @step visit
    for (let k = graph[node].length - 1; k >= 0; k--) { // @step neighbors
      const nb = graph[node][k]; // @step pick
      if (!visited.has(nb)) { // @step check
        stack.push(nb); // @step push
      }
    }
  }
  return order; // @step return
}
