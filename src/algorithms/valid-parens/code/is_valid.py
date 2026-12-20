def is_valid(s):  # @step enter
    stack = []  # @step init
    pairs = {")": "(", "]": "[", "}": "{"}  # @step init-pairs
    for ch in s:  # @step loop
        if ch == "(" or ch == "[" or ch == "{":  # @step is-open
            stack.append(ch)  # @step push
        elif not stack or stack.pop() != pairs[ch]:  # @step check-close
            return False  # @step return-false
    return not stack  # @step return-end
