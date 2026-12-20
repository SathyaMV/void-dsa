class TreeNode {
  constructor(val) {
    this.val = val;
    this.left = null;
    this.right = null;
  }
}

function deleteNode(node, key) { // @step enter
  if (node === null) { // @step check-null
    return null; // @step return-null
  }
  if (key < node.val) { // @step check-less
    node.left = deleteNode(node.left, key); // @step go-left
  } else if (key > node.val) { // @step check-greater
    node.right = deleteNode(node.right, key); // @step go-right
  } else {
    if (node.left === null) { // @step no-left
      return node.right; // @step return-right
    }
    if (node.right === null) { // @step no-right
      return node.left; // @step return-left
    }
    let succ = node.right; // @step find-succ
    while (succ.left !== null) { // @step succ-loop
      succ = succ.left; // @step succ-step
    }
    node.val = succ.val; // @step copy-succ
    node.right = deleteNode(node.right, succ.val); // @step delete-succ
  }
  return node; // @step return-node
}
