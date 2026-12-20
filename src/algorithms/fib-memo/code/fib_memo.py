def fib_memo(n):  # @step start
    memo = {}  # @step init-memo
    answer = fib(n, memo)  # @step call
    return answer  # @step return


def fib(n, memo):  # @step enter
    if n <= 1:  # @step base
        return n  # @step base-return
    if n in memo:  # @step check-memo
        return memo[n]  # @step memo-hit
    a = fib(n - 1, memo)  # @step call-left
    b = fib(n - 2, memo)  # @step call-right
    memo[n] = a + b  # @step store
    return a + b  # @step combine
