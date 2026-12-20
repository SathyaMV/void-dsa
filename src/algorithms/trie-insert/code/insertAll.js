class TrieNode {
  constructor() {
    this.children = new Map();
    this.isEnd = false;
  }
}

function insertAll(words) { // @step enter
  const root = new TrieNode(); // @step init-root
  for (const word of words) { // @step loop
    let node = root; // @step start-word
    for (const ch of word) { // @step chars
      if (!node.children.has(ch)) { // @step check-child
        node.children.set(ch, new TrieNode()); // @step create
      }
      node = node.children.get(ch); // @step descend
    }
    node.isEnd = true; // @step mark-end
  }
  return root; // @step return
}
