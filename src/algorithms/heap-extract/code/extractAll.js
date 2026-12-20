function extractAll(heap) { // @step enter
  const out = []; // @step init-out
  while (heap.length > 0) { // @step loop
    out.push(heap[0]); // @step take-min
    const last = heap.pop(); // @step pop-last
    if (heap.length > 0) { // @step check-empty
      heap[0] = last; // @step move-last
      let i = 0; // @step init-i
      while (2 * i + 1 < heap.length) { // @step down-loop
        const l = 2 * i + 1, r = 2 * i + 2; // @step children
        let smallest = i; // @step init-smallest
        if (heap[l] < heap[smallest]) { // @step check-left
          smallest = l; // @step pick-left
        }
        if (r < heap.length && heap[r] < heap[smallest]) { // @step check-right
          smallest = r; // @step pick-right
        }
        if (smallest === i) { // @step check-done
          break; // @step stop
        }
        [heap[i], heap[smallest]] = [heap[smallest], heap[i]]; // @step swap
        i = smallest; // @step move-down
      }
    }
  }
  return out; // @step return
}
