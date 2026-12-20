class ListNode {
  constructor(val, next = null) {
    this.val = val;
    this.next = next;
  }
}

function insertAt(head, index, value) { // @step enter
  const node = new ListNode(value); // @step create
  if (index === 0) { // @step check-head
    node.next = head; // @step link-head
    return node; // @step return-new-head
  }
  let prev = head; // @step init-prev
  for (let i = 0; i < index - 1; i++) { // @step walk-loop
    prev = prev.next; // @step walk
  }
  node.next = prev.next; // @step link-next
  prev.next = node; // @step link-prev
  return head; // @step return-head
}
