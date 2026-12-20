class TreeNode:
    def __init__(self, val):
        self.val = val
        self.left = None
        self.right = None


def search(root, target):  # @step enter
    curr = root  # @step init
    while curr is not None:  # @step loop
        if target == curr.val:  # @step check-equal
            return True  # @step return-true
        if target < curr.val:  # @step check-less
            curr = curr.left  # @step go-left
        else:
            curr = curr.right  # @step go-right
    return False  # @step return-false
