class Entry {
  constructor(key) {
    this.key = key;
    this.count = 0;
  }
}

function hashOf(key, size) { // @step hash-enter
  let h = 0; // @step hash-init
  for (const ch of key) { // @step hash-loop
    h = (h * 31 + ch.charCodeAt(0)) % size; // @step hash-mix
  }
  return h; // @step hash-return
}

function countWords(words, size) { // @step enter
  const buckets = []; // @step init-buckets
  for (let i = 0; i < size; i++) { // @step make-loop
    buckets.push([]); // @step make-bucket
  }
  for (const word of words) { // @step loop
    const b = hashOf(word, size); // @step hash-call
    let entry = null; // @step init-entry
    for (const e of buckets[b]) { // @step scan
      if (e.key === word) { // @step scan-check
        entry = e; // @step scan-hit
      }
    }
    if (entry === null) { // @step check-new
      entry = new Entry(word); // @step create
      buckets[b].push(entry); // @step append
    }
    entry.count++; // @step increment
  }
  return buckets; // @step return
}
