class TrieNode:
    def __init__(self):
        self.children = {}
        self.is_end = False


def search(root, word):  # @step enter
    node = root  # @step init
    for ch in word:  # @step chars
        if ch not in node.children:  # @step check-child
            return False  # @step return-missing
        node = node.children[ch]  # @step descend
    return node.is_end  # @step return-end
