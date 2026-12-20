class TreeNode {
  constructor(val) {
    this.val = val;
    this.left = null;
    this.right = null;
  }
}

function search(root, target) { // @step enter
  let curr = root; // @step init
  while (curr !== null) { // @step loop
    if (target === curr.val) { // @step check-equal
      return true; // @step return-true
    }
    if (target < curr.val) { // @step check-less
      curr = curr.left; // @step go-left
    } else {
      curr = curr.right; // @step go-right
    }
  }
  return false; // @step return-false
}
