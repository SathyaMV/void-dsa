def range_sums(arr, queries):  # @step enter
    answers = []  # @step init-answers
    for l, r in queries:  # @step loop
        total = 0  # @step init-total
        for i in range(l, r + 1):  # @step inner
            total += arr[i]  # @step add
        answers.append(total)  # @step push
    return answers  # @step return
