class TrieNode {
  constructor() {
    this.children = new Map();
    this.isEnd = false;
  }
}

function search(root, word) { // @step enter
  let node = root; // @step init
  for (const ch of word) { // @step chars
    if (!node.children.has(ch)) { // @step check-child
      return false; // @step return-missing
    }
    node = node.children.get(ch); // @step descend
  }
  return node.isEnd; // @step return-end
}
