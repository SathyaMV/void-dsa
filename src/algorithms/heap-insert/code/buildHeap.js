function buildHeap(values) { // @step enter
  const heap = []; // @step init
  for (const x of values) { // @step loop
    heap.push(x); // @step push
    let i = heap.length - 1; // @step init-i
    while (i > 0) { // @step up-loop
      const parent = Math.floor((i - 1) / 2); // @step parent
      if (heap[parent] <= heap[i]) { // @step check-order
        break; // @step stop
      }
      [heap[parent], heap[i]] = [heap[i], heap[parent]]; // @step swap
      i = parent; // @step move-up
    }
  }
  return heap; // @step return
}
