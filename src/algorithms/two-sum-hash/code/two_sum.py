def two_sum(nums, target):  # @step enter
    seen = {}  # @step init-map
    for i in range(len(nums)):  # @step loop
        need = target - nums[i]  # @step need
        if need in seen:  # @step check
            return [seen[need], i]  # @step return-found
        seen[nums[i]] = i  # @step store
    return []  # @step return-none
