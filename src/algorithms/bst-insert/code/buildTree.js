class TreeNode {
  constructor(val) {
    this.val = val;
    this.left = null;
    this.right = null;
  }
}

function buildTree(values) { // @step build
  let root = null; // @step init-root
  for (const x of values) { // @step loop
    root = insert(root, x); // @step insert-call
  }
  return root; // @step return-root
}

function insert(node, val) { // @step enter
  if (node === null) { // @step check-null
    return new TreeNode(val); // @step create
  }
  if (val < node.val) { // @step check-less
    node.left = insert(node.left, val); // @step go-left
  } else {
    node.right = insert(node.right, val); // @step go-right
  }
  return node; // @step return-node
}
