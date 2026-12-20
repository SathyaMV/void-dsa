def contains_duplicate(nums):  # @step enter
    for i in range(len(nums)):  # @step outer
        for j in range(i + 1, len(nums)):  # @step inner
            if nums[i] == nums[j]:  # @step check
                return True  # @step return-true
    return False  # @step return-false
