def dfs(graph, start):  # @step enter
    visited = set()  # @step init-visited
    stack = [start]  # @step init-stack
    order = []  # @step init-order
    while stack:  # @step loop
        node = stack.pop()  # @step pop
        if node in visited:  # @step check-visited
            continue  # @step skip
        visited.add(node)  # @step mark
        order.append(node)  # @step visit
        for k in range(len(graph[node]) - 1, -1, -1):  # @step neighbors
            nb = graph[node][k]  # @step pick
            if nb not in visited:  # @step check
                stack.append(nb)  # @step push
    return order  # @step return
