class ListNode:
    def __init__(self, val, next=None):
        self.val = val
        self.next = next


def insert_at(head, index, value):  # @step enter
    node = ListNode(value)  # @step create
    if index == 0:  # @step check-head
        node.next = head  # @step link-head
        return node  # @step return-new-head
    prev = head  # @step init-prev
    for i in range(index - 1):  # @step walk-loop
        prev = prev.next  # @step walk
    node.next = prev.next  # @step link-next
    prev.next = node  # @step link-prev
    return head  # @step return-head
