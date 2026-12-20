from collections import deque


def run_queue(ops, vals):  # @step enter
    queue = deque()  # @step init
    out = []  # @step init-out
    for k in range(len(ops)):  # @step loop
        if ops[k] == "enqueue":  # @step is-enqueue
            queue.append(vals[k])  # @step enqueue
        elif ops[k] == "dequeue":  # @step is-dequeue
            out.append(queue.popleft())  # @step dequeue
        else:
            out.append(queue[0])  # @step front
    return out  # @step return
