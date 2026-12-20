def build_heap(values):  # @step enter
    heap = []  # @step init
    for x in values:  # @step loop
        heap.append(x)  # @step push
        i = len(heap) - 1  # @step init-i
        while i > 0:  # @step up-loop
            parent = (i - 1) // 2  # @step parent
            if heap[parent] <= heap[i]:  # @step check-order
                break  # @step stop
            heap[parent], heap[i] = heap[i], heap[parent]  # @step swap
            i = parent  # @step move-up
    return heap  # @step return
