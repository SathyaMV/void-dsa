def extract_all(heap):  # @step enter
    out = []  # @step init-out
    while len(heap) > 0:  # @step loop
        out.append(heap[0])  # @step take-min
        last = heap.pop()  # @step pop-last
        if len(heap) > 0:  # @step check-empty
            heap[0] = last  # @step move-last
            i = 0  # @step init-i
            while 2 * i + 1 < len(heap):  # @step down-loop
                l, r = 2 * i + 1, 2 * i + 2  # @step children
                smallest = i  # @step init-smallest
                if heap[l] < heap[smallest]:  # @step check-left
                    smallest = l  # @step pick-left
                if r < len(heap) and heap[r] < heap[smallest]:  # @step check-right
                    smallest = r  # @step pick-right
                if smallest == i:  # @step check-done
                    break  # @step stop
                heap[i], heap[smallest] = heap[smallest], heap[i]  # @step swap
                i = smallest  # @step move-down
    return out  # @step return
