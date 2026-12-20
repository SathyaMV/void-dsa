class ListNode {
  constructor(val, next = null) {
    this.val = val;
    this.next = next;
  }
}

function reverse(head) { // @step enter
  let prev = null; // @step init-prev
  let curr = head; // @step init-curr
  while (curr !== null) { // @step loop
    const nxt = curr.next; // @step save-next
    curr.next = prev; // @step flip
    prev = curr; // @step move-prev
    curr = nxt; // @step move-curr
  }
  return prev; // @step return
}
