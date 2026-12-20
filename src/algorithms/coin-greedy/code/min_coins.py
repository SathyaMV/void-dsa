def min_coins(coins, amount):  # @step enter
    ordered = sorted(coins)  # @step sort
    count = 0  # @step init-count
    remaining = amount  # @step init-remaining
    for k in range(len(ordered) - 1, -1, -1):  # @step loop
        while remaining >= ordered[k]:  # @step fit
            remaining -= ordered[k]  # @step take
            count += 1  # @step count
    return count if remaining == 0 else -1  # @step return
