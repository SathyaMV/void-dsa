def contains_duplicate(nums):  # @step enter
    seen = set()  # @step init-set
    for x in nums:  # @step loop
        if x in seen:  # @step check
            return True  # @step return-true
        seen.add(x)  # @step add
    return False  # @step return-false
