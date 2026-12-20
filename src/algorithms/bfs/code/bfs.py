from collections import deque


def bfs(graph, start):  # @step enter
    visited = {start}  # @step init-visited
    queue = deque([start])  # @step init-queue
    order = []  # @step init-order
    while queue:  # @step loop
        node = queue.popleft()  # @step dequeue
        order.append(node)  # @step visit
        for nb in graph[node]:  # @step neighbors
            if nb not in visited:  # @step check
                visited.add(nb)  # @step mark
                queue.append(nb)  # @step enqueue
    return order  # @step return
