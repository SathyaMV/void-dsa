class ListNode:
    def __init__(self, val, next=None):
        self.val = val
        self.next = next


def delete_value(head, target):  # @step enter
    if head.val == target:  # @step check-head
        return head.next  # @step return-next
    prev = head  # @step init-prev
    while prev.next is not None:  # @step loop
        if prev.next.val == target:  # @step check
            prev.next = prev.next.next  # @step unlink
            return head  # @step return-head
        prev = prev.next  # @step advance
    return head  # @step return-unchanged
