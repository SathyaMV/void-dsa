class ListNode:
    def __init__(self, val, next=None):
        self.val = val
        self.next = next


def reverse(head):  # @step enter
    prev = None  # @step init-prev
    curr = head  # @step init-curr
    while curr is not None:  # @step loop
        nxt = curr.next  # @step save-next
        curr.next = prev  # @step flip
        prev = curr  # @step move-prev
        curr = nxt  # @step move-curr
    return prev  # @step return
