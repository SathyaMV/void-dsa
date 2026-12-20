def run_stack(ops, vals):  # @step enter
    stack = []  # @step init
    out = []  # @step init-out
    for k in range(len(ops)):  # @step loop
        if ops[k] == "push":  # @step is-push
            stack.append(vals[k])  # @step push
        elif ops[k] == "pop":  # @step is-pop
            out.append(stack.pop())  # @step pop
        else:
            out.append(stack[-1])  # @step peek
    return out  # @step return
