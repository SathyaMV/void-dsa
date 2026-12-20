class Entry:
    def __init__(self, key):
        self.key = key
        self.count = 0


def hash_of(key, size):  # @step hash-enter
    h = 0  # @step hash-init
    for ch in key:  # @step hash-loop
        h = (h * 31 + ord(ch)) % size  # @step hash-mix
    return h  # @step hash-return


def count_words(words, size):  # @step enter
    buckets = []  # @step init-buckets
    for i in range(size):  # @step make-loop
        buckets.append([])  # @step make-bucket
    for word in words:  # @step loop
        b = hash_of(word, size)  # @step hash-call
        entry = None  # @step init-entry
        for e in buckets[b]:  # @step scan
            if e.key == word:  # @step scan-check
                entry = e  # @step scan-hit
        if entry is None:  # @step check-new
            entry = Entry(word)  # @step create
            buckets[b].append(entry)  # @step append
        entry.count += 1  # @step increment
    return buckets  # @step return
