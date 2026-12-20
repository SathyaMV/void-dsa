class TreeNode:
    def __init__(self, val):
        self.val = val
        self.left = None
        self.right = None


def inorder(root):  # @step start
    out = []  # @step init-out
    visit(root, out)  # @step call
    return out  # @step return


def visit(node, out):  # @step enter
    if node is None:  # @step check-null
        return  # @step return-null
    visit(node.left, out)  # @step go-left
    out.append(node.val)  # @step record
    visit(node.right, out)  # @step go-right
