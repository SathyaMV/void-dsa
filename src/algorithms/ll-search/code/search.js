class ListNode {
  constructor(val, next = null) {
    this.val = val;
    this.next = next;
  }
}

function search(head, target) { // @step enter
  let curr = head; // @step init-curr
  let index = 0; // @step init-index
  while (curr !== null) { // @step loop
    if (curr.val === target) { // @step check
      return index; // @step return-found
    }
    curr = curr.next; // @step advance
    index++; // @step inc-index
  }
  return -1; // @step return-not-found
}
