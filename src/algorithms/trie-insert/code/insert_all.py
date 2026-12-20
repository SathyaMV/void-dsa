class TrieNode:
    def __init__(self):
        self.children = {}
        self.is_end = False


def insert_all(words):  # @step enter
    root = TrieNode()  # @step init-root
    for word in words:  # @step loop
        node = root  # @step start-word
        for ch in word:  # @step chars
            if ch not in node.children:  # @step check-child
                node.children[ch] = TrieNode()  # @step create
            node = node.children[ch]  # @step descend
        node.is_end = True  # @step mark-end
    return root  # @step return
