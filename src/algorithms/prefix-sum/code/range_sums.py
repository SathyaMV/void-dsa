def range_sums(arr, queries):  # @step enter
    prefix = [0] * (len(arr) + 1)  # @step init-prefix
    for i in range(len(arr)):  # @step build-loop
        prefix[i + 1] = prefix[i] + arr[i]  # @step build
    answers = []  # @step init-answers
    for l, r in queries:  # @step loop
        answers.append(prefix[r + 1] - prefix[l])  # @step answer
    return answers  # @step return
