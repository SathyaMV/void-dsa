class ListNode {
  constructor(val, next = null) {
    this.val = val;
    this.next = next;
  }
}

function deleteValue(head, target) { // @step enter
  if (head.val === target) { // @step check-head
    return head.next; // @step return-next
  }
  let prev = head; // @step init-prev
  while (prev.next !== null) { // @step loop
    if (prev.next.val === target) { // @step check
      prev.next = prev.next.next; // @step unlink
      return head; // @step return-head
    }
    prev = prev.next; // @step advance
  }
  return head; // @step return-unchanged
}
