def subsets(nums):  # @step enter
    result = []  # @step init-result
    path = []  # @step init-path
    backtrack(nums, 0, path, result)  # @step call
    return result  # @step return


def backtrack(nums, start, path, result):  # @step bt-enter
    result.append(path[:])  # @step record
    for i in range(start, len(nums)):  # @step loop
        path.append(nums[i])  # @step choose
        backtrack(nums, i + 1, path, result)  # @step explore
        path.pop()  # @step undo
