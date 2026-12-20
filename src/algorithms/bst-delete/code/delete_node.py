class TreeNode:
    def __init__(self, val):
        self.val = val
        self.left = None
        self.right = None


def delete_node(node, key):  # @step enter
    if node is None:  # @step check-null
        return None  # @step return-null
    if key < node.val:  # @step check-less
        node.left = delete_node(node.left, key)  # @step go-left
    elif key > node.val:  # @step check-greater
        node.right = delete_node(node.right, key)  # @step go-right
    else:
        if node.left is None:  # @step no-left
            return node.right  # @step return-right
        if node.right is None:  # @step no-right
            return node.left  # @step return-left
        succ = node.right  # @step find-succ
        while succ.left is not None:  # @step succ-loop
            succ = succ.left  # @step succ-step
        node.val = succ.val  # @step copy-succ
        node.right = delete_node(node.right, succ.val)  # @step delete-succ
    return node  # @step return-node
