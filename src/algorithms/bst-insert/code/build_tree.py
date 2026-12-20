class TreeNode:
    def __init__(self, val):
        self.val = val
        self.left = None
        self.right = None


def build_tree(values):  # @step build
    root = None  # @step init-root
    for x in values:  # @step loop
        root = insert(root, x)  # @step insert-call
    return root  # @step return-root


def insert(node, val):  # @step enter
    if node is None:  # @step check-null
        return TreeNode(val)  # @step create
    if val < node.val:  # @step check-less
        node.left = insert(node.left, val)  # @step go-left
    else:
        node.right = insert(node.right, val)  # @step go-right
    return node  # @step return-node
