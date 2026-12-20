function bfs(graph, start) { // @step enter
  const visited = new Set([start]); // @step init-visited
  const queue = [start]; // @step init-queue
  const order = []; // @step init-order
  while (queue.length > 0) { // @step loop
    const node = queue.shift(); // @step dequeue
    order.push(node); // @step visit
    for (const nb of graph[node]) { // @step neighbors
      if (!visited.has(nb)) { // @step check
        visited.add(nb); // @step mark
        queue.push(nb); // @step enqueue
      }
    }
  }
  return order; // @step return
}
