class ListNode:
    def __init__(self, val, next=None):
        self.val = val
        self.next = next


def search(head, target):  # @step enter
    curr = head  # @step init-curr
    index = 0  # @step init-index
    while curr is not None:  # @step loop
        if curr.val == target:  # @step check
            return index  # @step return-found
        curr = curr.next  # @step advance
        index += 1  # @step inc-index
    return -1  # @step return-not-found
