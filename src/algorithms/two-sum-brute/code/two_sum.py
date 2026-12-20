def two_sum(nums, target):  # @step enter
    for i in range(len(nums)):  # @step outer
        for j in range(i + 1, len(nums)):  # @step inner
            if nums[i] + nums[j] == target:  # @step check
                return [i, j]  # @step return-found
    return []  # @step return-none
