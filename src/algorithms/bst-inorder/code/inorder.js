class TreeNode {
  constructor(val) {
    this.val = val;
    this.left = null;
    this.right = null;
  }
}

function inorder(root) { // @step start
  const out = []; // @step init-out
  visit(root, out); // @step call
  return out; // @step return
}

function visit(node, out) { // @step enter
  if (node === null) { // @step check-null
    return; // @step return-null
  }
  visit(node.left, out); // @step go-left
  out.push(node.val); // @step record
  visit(node.right, out); // @step go-right
}
