def factorial(n):  # @step enter
    if n <= 1:  # @step base
        return 1  # @step base-return
    sub = factorial(n - 1)  # @step recurse
    return n * sub  # @step combine
