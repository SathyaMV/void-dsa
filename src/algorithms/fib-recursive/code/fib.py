def fib(n):  # @step enter
    if n <= 1:  # @step base
        return n  # @step base-return
    a = fib(n - 1)  # @step call-left
    b = fib(n - 2)  # @step call-right
    return a + b  # @step combine
