def fib(n):  # @step enter
    if n <= 1:  # @step base
        return n  # @step base-return
    prev = 0  # @step init-prev
    curr = 1  # @step init-curr
    for i in range(2, n + 1):  # @step loop
        nxt = prev + curr  # @step compute
        prev = curr  # @step shift-prev
        curr = nxt  # @step shift-curr
    return curr  # @step return
