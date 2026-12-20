/**
 * The learning map. Each topic has a lesson and links to the visualizations that
 * demonstrate it. Adding a topic = adding an entry here (and, optionally, an approach).
 */

export type CategoryId = "foundations" | "data-structures" | "algorithms" | "techniques";

export interface Lesson {
  /** What it is, in plain words. */
  readonly concept: string;
  /** Real-world analogy. */
  readonly analogy: string;
  /** How it works, step by step. */
  readonly how: readonly string[];
  readonly mistakes: readonly string[];
  readonly practice: readonly { readonly title: string; readonly hint: string }[];
}

export interface TopicLink {
  readonly problemId: string;
  readonly approachId: string;
}

export interface Topic {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  /** First link is the default visualization. Empty for concept-only topics. */
  readonly links: readonly TopicLink[];
  readonly lesson: Lesson;
  /** Extra interactive widget shown in the lesson. */
  readonly widget?: "growth";
}

const L = (problemId: string, approachId: string): TopicLink => ({ problemId, approachId });

export const TOPICS: Record<string, Topic> = {
  // ------------------------------------------------------------ Foundations
  "time-complexity": {
    id: "time-complexity",
    title: "Time Complexity",
    summary: "How the amount of work grows as the input grows.",
    links: [L("searching", "linear-search"), L("searching", "binary-search"), L("sorting", "bubble-sort"), L("sorting", "merge-sort")],
    widget: "growth",
    lesson: {
      concept: "Time complexity describes how the number of basic steps an algorithm takes grows with the size of its input, usually called n. We don't measure seconds (those depend on the computer); we count operations such as comparisons, and look at how that count scales.",
      analogy: "Finding a name in a phone book. Reading every page from the start takes longer the thicker the book (linear). Opening in the middle and halving each time barely gets slower even if the book doubles in size (logarithmic).",
      how: [
        "Pick the operation that dominates the work (a comparison, a swap, an addition).",
        "Count how many times it runs as a function of n, for example n, n², or log₂ n.",
        "Keep only the fastest-growing term and drop constants: 3n² + 5n + 2 becomes O(n²).",
        "Look at best, average and worst cases separately: linear search is O(1) if the target is first, O(n) if it's last.",
        "Every visualization in this app counts its operations live, and the Complexity card charts them across input sizes.",
      ],
      mistakes: [
        "Timing code once and calling that its complexity. Timings are noisy; growth rates aren't.",
        "Forgetting hidden loops: `includes`, `indexOf`, slicing and string concatenation all cost O(n).",
        "Assuming two nested loops always mean O(n²). If the inner loop's bound shrinks fast (like halving), the total can be much less.",
      ],
      practice: [
        { title: "Count the steps", hint: "Run Linear Search and Binary Search on random arrays of size 4, 8 and 16. Watch the Comparisons counter." },
        { title: "Best vs worst", hint: "Give Bubble Sort an already sorted array, then a reversed one. Compare the comparison counts." },
        { title: "Spot the dominant term", hint: "What is the complexity of a loop over n that calls an O(n) function inside?" },
      ],
    },
  },
  "space-complexity": {
    id: "space-complexity",
    title: "Space Complexity",
    summary: "How much extra memory an algorithm needs as the input grows.",
    links: [L("fibonacci", "tabulation"), L("fibonacci", "space-optimized"), L("palindrome", "reverse"), L("palindrome", "two-pointers")],
    widget: "growth",
    lesson: {
      concept: "Space complexity measures the extra memory an algorithm uses beyond its input: new arrays, hash maps, and the call stack for recursion. It uses the same Big O notation as time.",
      analogy: "Sorting papers on your desk. Sorting them in one pile, swapping as you go, needs no extra room (O(1)). Laying out a second copy of every page needs a second desk (O(n)).",
      how: [
        "Count memory that grows with n: copies of the input, tables, sets, maps.",
        "Recursion costs memory too: every pending call is a frame on the call stack, so recursion depth d means O(d) space.",
        "Variables that don't depend on n (a few counters) are O(1).",
        "There's often a trade-off: Two Sum with a hash map uses O(n) memory to drop from O(n²) to O(n) time.",
      ],
      mistakes: [
        "Ignoring the call stack of recursive solutions.",
        "Counting the output as extra space (usually it's reported separately).",
        "Assuming slicing or `[...arr]` is free. It copies.",
      ],
      practice: [
        { title: "Same time, different memory", hint: "Compare Fibonacci Tabulation and Space Optimized: both O(n) time; how much do they store?" },
        { title: "Watch the stack", hint: "Run Factorial with recursion for n = 8 and open the Call stack tab." },
        { title: "Trade memory for speed", hint: "Contains Duplicate: what does the hash set cost, and what does it save?" },
      ],
    },
  },
  "big-o": {
    id: "big-o",
    title: "Big O Notation",
    summary: "The shorthand for growth rates: O(1), O(log n), O(n), O(n log n), O(n²), O(2ⁿ).",
    links: [L("searching", "binary-search"), L("sorting", "merge-sort"), L("fibonacci", "recursion")],
    widget: "growth",
    lesson: {
      concept: "Big O gives an upper bound on how a cost grows, ignoring constants and smaller terms. It lets us compare algorithms independently of hardware: an O(n log n) sort beats an O(n²) sort for big enough inputs, whatever the machine.",
      analogy: "Speed limits for growth. A car limited to 60 km/h might drive slower, but never faster. O(n²) means \"grows no faster than n² (times some constant)\".",
      how: [
        "O(1): constant. Array access by index, a hash lookup on average.",
        "O(log n): halving each step. Binary search, balanced tree operations.",
        "O(n): one pass. Linear search, summing an array.",
        "O(n log n): divide and conquer with linear merging. Merge sort, heap sort.",
        "O(n²): every pair. Bubble sort, brute-force Two Sum.",
        "O(2ⁿ): doubling with each extra element. Plain recursive Fibonacci, all subsets.",
      ],
      mistakes: [
        "Treating O(n) and O(2n) as different. Constants are dropped.",
        "Adding when you should multiply: a loop inside a loop multiplies.",
        "Using Big O for small inputs where constants dominate: for n = 10, O(n²) might be faster in practice.",
      ],
      practice: [
        { title: "Classify these", hint: "Halving a number until it reaches 1; printing all pairs; printing all subsets." },
        { title: "Read the chart", hint: "Use the growth chart below. At what n does n² overtake n log n by 10×?" },
        { title: "Exponential in action", hint: "Run Fibonacci recursion for n = 7 and count the calls in the tree." },
      ],
    },
  },
  recursion: {
    id: "recursion",
    title: "Recursion",
    summary: "A function that solves a problem by calling itself on smaller versions of it.",
    links: [L("factorial", "recursive"), L("fibonacci", "recursion"), L("bst", "inorder"), L("sorting", "merge-sort")],
    lesson: {
      concept: "A recursive function calls itself with a smaller input until it reaches a base case it can answer directly. Each call waits on the call stack until the calls it made return, then combines their answers.",
      analogy: "Russian nesting dolls: to reach the smallest doll you open one doll, then do the same thing to the doll inside, until there's nothing left to open (the base case). Then you put them back together in reverse order.",
      how: [
        "Define the base case: the smallest input with a direct answer (n ≤ 1).",
        "Define the recursive case: express the answer using the same function on a smaller input (n × factorial(n - 1)).",
        "Make sure every call moves toward the base case, or it never stops.",
        "Each call gets its own variables, stored in a frame on the call stack (see the inspector's Call stack tab).",
        "The answer is built as the calls return, from the deepest call back up.",
      ],
      mistakes: [
        "Missing or wrong base case → infinite recursion and a stack overflow.",
        "Recomputing the same subproblem many times (see Fibonacci). Fix it with memoization.",
        "Forgetting that deep recursion uses O(depth) memory.",
      ],
      practice: [
        { title: "Sum of a list", hint: "sum(list) = first element + sum(rest). What's the base case?" },
        { title: "Power", hint: "Compute xⁿ by recursion. Can you make it O(log n) using x^(n/2)?" },
        { title: "Count the calls", hint: "Run Fibonacci recursion for n = 5, 6, 7. How does the call count grow?" },
      ],
    },
  },
  iteration: {
    id: "iteration",
    title: "Iteration",
    summary: "Repeating work with loops: for, while and for-each.",
    links: [L("factorial", "iterative"), L("fibonacci", "space-optimized"), L("searching", "linear-search")],
    lesson: {
      concept: "Iteration repeats a block of code with a loop. A loop has a condition that decides whether to run again, and something that changes each time (a counter or a pointer) so the loop eventually ends.",
      analogy: "Climbing stairs: repeat \"step up\" while there are steps left. You keep only one piece of state (which step you're on).",
      how: [
        "A for loop has three parts: start (i = 0), condition (i < n) and update (i++).",
        "A while loop only has a condition; you update the state inside the body.",
        "A for-each loop visits every element of a collection.",
        "Any recursion can be rewritten as a loop, often with an explicit stack.",
        "Python's `for i in range(...)` differs from C-style loops: after the loop, i keeps its last value, and if the range is empty, i is never assigned. Switch languages in the app to see it.",
      ],
      mistakes: [
        "Off-by-one errors: < vs <=, starting at 0 vs 1.",
        "Forgetting to update the loop variable in a while loop → infinite loop.",
        "Changing a collection while iterating over it.",
      ],
      practice: [
        { title: "Factorial both ways", hint: "Compare the iterative and recursive factorial: same multiplications, different memory." },
        { title: "Loop bounds", hint: "In Bubble Sort, why does the inner loop stop at n - 1 - i?" },
        { title: "Python vs JavaScript", hint: "Step to the end of Linear Search in Python and JavaScript and compare the value of i." },
      ],
    },
  },

  // ------------------------------------------------------------ Data structures
  arrays: {
    id: "arrays",
    title: "Arrays",
    summary: "Elements stored side by side, reachable instantly by index.",
    links: [L("array-ops", "insert"), L("array-ops", "delete"), L("array-ops", "reverse")],
    lesson: {
      concept: "An array stores elements in one continuous block of memory. Because every slot is the same size, the address of element i is start + i × size, so reading or writing by index is O(1). The price is that inserting or deleting in the middle shifts everything after it.",
      analogy: "A row of numbered lockers. Going straight to locker 37 is instant. Squeezing a new locker in between 12 and 13 means moving every locker after 12 one place along.",
      how: [
        "Access arr[i]: O(1).",
        "Append at the end: O(1) on average (dynamic arrays occasionally grow by copying).",
        "Insert or delete at index i: shift n - i elements, O(n).",
        "Search an unsorted array: O(n); a sorted one: O(log n) with binary search.",
        "JavaScript arrays and Python lists grow automatically; Java `int[]` has a fixed size, so Java code uses `ArrayList` for growth.",
      ],
      mistakes: [
        "Reading past the end (index n).",
        "Shifting in the wrong direction and overwriting values before copying them.",
        "Inserting at the front in a loop: that's O(n²) overall.",
      ],
      practice: [
        { title: "Rotate an array", hint: "Rotate right by k using three reversals." },
        { title: "Remove duplicates from a sorted array", hint: "Two pointers: one reads, one writes." },
        { title: "Move zeros to the end", hint: "Keep a write pointer for the next non-zero." },
      ],
    },
  },
  strings: {
    id: "strings",
    title: "Strings",
    summary: "Sequences of characters, and the tricks for working with them.",
    links: [L("palindrome", "two-pointers"), L("palindrome", "reverse"), L("valid-parentheses", "stack")],
    lesson: {
      concept: "A string is a sequence of characters, and most string problems are array problems in disguise. In JavaScript, Java and Python, strings are immutable: \"changing\" one creates a new string, which costs O(n).",
      analogy: "A word written with letter tiles that are glued down. To change a letter you make a new row of tiles.",
      how: [
        "Read character i: s[i] (JS, Python) or s.charAt(i) (Java).",
        "Compare strings with === (JS), .equals() (Java) or == (Python).",
        "Build long strings with a list/array and join (or Java's StringBuilder), not repeated +.",
        "Two pointers, sliding windows and hash maps solve most string problems.",
      ],
      mistakes: [
        "Using == on Java strings (it compares references).",
        "Concatenating in a loop: O(n²) total.",
        "Forgetting about case and spaces when checking palindromes in real text.",
      ],
      practice: [
        { title: "Valid anagram", hint: "Count letters with a hash map (or an array of 26 counts)." },
        { title: "Longest substring without repeats", hint: "Sliding window plus a set." },
        { title: "Reverse words in a sentence", hint: "Split, reverse the list, join." },
      ],
    },
  },
  "linked-lists": {
    id: "linked-lists",
    title: "Linked Lists",
    summary: "Nodes connected by pointers: cheap to rewire, slow to index.",
    links: [L("linked-list", "search"), L("linked-list", "insert"), L("linked-list", "delete"), L("linked-list", "reverse")],
    lesson: {
      concept: "A linked list is a chain of nodes; each node holds a value and a pointer (next) to the following node. There are no indexes: to reach position k you follow k pointers from the head. But once you hold a node, inserting or deleting after it is just rewiring pointers, O(1).",
      analogy: "A treasure hunt: each clue tells you where the next clue is. To reach clue 5 you must visit clues 1 to 4. Adding a clue in the middle only means rewriting one clue.",
      how: [
        "The head points to the first node; the last node's next is null.",
        "Traverse with curr = head; curr = curr.next until null.",
        "Insert after prev: node.next = prev.next, then prev.next = node (that order!).",
        "Delete after prev: prev.next = prev.next.next.",
        "Reverse: flip each next pointer with prev, curr and nxt.",
      ],
      mistakes: [
        "Overwriting prev.next before saving it, which loses the rest of the list.",
        "Not handling the head specially (inserting at 0, deleting the first node).",
        "Following .next on null → null-pointer errors.",
      ],
      practice: [
        { title: "Find the middle node", hint: "Slow pointer moves 1, fast moves 2." },
        { title: "Detect a cycle", hint: "Floyd's tortoise and hare." },
        { title: "Merge two sorted lists", hint: "A dummy head node simplifies the edge cases." },
      ],
    },
  },
  stacks: {
    id: "stacks",
    title: "Stacks",
    summary: "Last in, first out: push and pop at the top.",
    links: [L("stack", "array-stack"), L("valid-parentheses", "stack"), L("graph-traversal", "dfs")],
    lesson: {
      concept: "A stack only lets you touch its top: push adds on top, pop removes the top, peek looks at it. The last item pushed is the first popped (LIFO). All three operations are O(1).",
      analogy: "A stack of plates: you put plates on top and take them from the top.",
      how: [
        "Implement with a dynamic array: push/pop at the end.",
        "Use stacks for \"most recent unfinished thing\": matching brackets, undo history, the call stack itself.",
        "DFS uses a stack (explicitly, or through recursion).",
      ],
      mistakes: [
        "Popping or peeking an empty stack.",
        "Using Java's legacy Stack class; prefer ArrayDeque.",
        "Forgetting leftover items at the end (unclosed brackets).",
      ],
      practice: [
        { title: "Min stack", hint: "Keep a second stack of minimums." },
        { title: "Evaluate postfix (3 4 + 2 *)", hint: "Push numbers; an operator pops two." },
        { title: "Next greater element", hint: "A stack of indexes still waiting for a bigger value." },
      ],
    },
  },
  queues: {
    id: "queues",
    title: "Queues",
    summary: "First in, first out: join at the rear, leave from the front.",
    links: [L("queue", "queue"), L("graph-traversal", "bfs")],
    lesson: {
      concept: "A queue serves items in arrival order (FIFO): enqueue adds at the rear, dequeue removes from the front. With a deque or a circular buffer both are O(1).",
      analogy: "A line at a ticket counter: newcomers join the back, the person at the front is served next.",
      how: [
        "Java: Queue<Integer> q = new ArrayDeque<>() with offer/poll/peek.",
        "Python: collections.deque with append/popleft.",
        "JavaScript arrays work, but shift() is O(n); big queues need a better structure.",
        "BFS uses a queue so vertices are explored in order of distance.",
      ],
      mistakes: [
        "Using list.pop(0) in Python or array.shift() in JS for large queues (O(n) each).",
        "Dequeuing from an empty queue.",
        "Mixing up stack and queue order.",
      ],
      practice: [
        { title: "Queue with two stacks", hint: "One stack for input, one for output; move items only when output is empty." },
        { title: "Recent calls counter", hint: "Drop timestamps older than the window from the front." },
        { title: "BFS shortest path", hint: "Store distance when you enqueue." },
      ],
    },
  },
  "hash-maps": {
    id: "hash-maps",
    title: "Hash Maps",
    summary: "Key → value storage with O(1) average lookups.",
    links: [L("hash-map", "separate-chaining"), L("two-sum", "hash-map")],
    lesson: {
      concept: "A hash map stores key/value pairs in an array of buckets. A hash function turns each key into a bucket number, so a lookup jumps straight to one bucket instead of scanning everything. Different keys can land in the same bucket (a collision); separate chaining keeps a small list per bucket.",
      analogy: "A coat check: your ticket number tells the attendant exactly which hook to go to. Two coats on the same hook (a collision) just means checking a couple of coats.",
      how: [
        "hash(key) → integer → % number of buckets → bucket index.",
        "Insert/lookup: hash, then scan that bucket's short chain.",
        "With a good hash and enough buckets, chains stay short: O(1) on average.",
        "Real maps grow (and rehash everything) when they get too full.",
        "Built-ins: JS Map, Java HashMap, Python dict.",
      ],
      mistakes: [
        "Assuming a particular order of keys (Java's HashMap has none).",
        "Using mutable objects as keys.",
        "Forgetting the worst case: all keys in one bucket means O(n).",
      ],
      practice: [
        { title: "Group anagrams", hint: "Key = the word's letters sorted." },
        { title: "First non-repeating character", hint: "Count, then scan again." },
        { title: "Force collisions", hint: "Use 2 buckets in the Hash Map demo and watch the chains grow." },
      ],
    },
  },
  sets: {
    id: "sets",
    title: "Sets",
    summary: "Collections of unique values with O(1) membership tests.",
    links: [L("contains-duplicate", "hash-set"), L("contains-duplicate", "brute-force")],
    lesson: {
      concept: "A set stores each value at most once and answers \"is x in here?\" quickly. A hash set is a hash map with keys only, so add, remove and contains are O(1) on average.",
      analogy: "A guest list at a door: names are either on it or not, and duplicates make no sense.",
      how: [
        "JS: new Set(), .has, .add. Java: HashSet with contains/add. Python: set(), in, add.",
        "Use a set to remember what you've already seen.",
        "Sets support union, intersection and difference.",
      ],
      mistakes: [
        "Writing {} for an empty set in Python (that's a dict). Use set().",
        "Expecting a hash set to keep insertion order (Python and JS do; Java's HashSet doesn't).",
      ],
      practice: [
        { title: "Intersection of two arrays", hint: "Put one array in a set, scan the other." },
        { title: "Longest consecutive sequence", hint: "Only start counting at numbers whose predecessor isn't in the set." },
        { title: "Happy number", hint: "Use a set to detect a repeating cycle." },
      ],
    },
  },
  trees: {
    id: "trees",
    title: "Trees",
    summary: "Hierarchies of nodes: a root, children, and no cycles.",
    links: [L("bst", "inorder"), L("bst", "insert")],
    lesson: {
      concept: "A tree is a set of nodes connected so there's exactly one path between any two. One node is the root; every other node has one parent. In a binary tree each node has at most two children: left and right.",
      analogy: "A family tree or a company org chart.",
      how: [
        "Depth = distance from the root; height = the longest root-to-leaf path.",
        "Traversals: pre-order (node, left, right), in-order (left, node, right), post-order (left, right, node), level-order (BFS).",
        "Recursion fits trees naturally: solve for the children, then combine.",
      ],
      mistakes: [
        "Forgetting the null (empty subtree) base case.",
        "Confusing depth and height.",
        "Using recursion on very deep (chain-like) trees: the call stack can overflow.",
      ],
      practice: [
        { title: "Maximum depth", hint: "1 + max(depth(left), depth(right))." },
        { title: "Invert a binary tree", hint: "Swap left and right at every node." },
        { title: "Level-order traversal", hint: "BFS with a queue." },
      ],
    },
  },
  bst: {
    id: "bst",
    title: "Binary Search Trees",
    summary: "Binary trees kept in sorted order for fast search.",
    links: [L("bst", "insert"), L("bst", "search"), L("bst", "delete"), L("bst", "inorder")],
    lesson: {
      concept: "A binary search tree keeps every value in a node's left subtree smaller than the node, and every value in its right subtree larger or equal. Each comparison discards one whole subtree, so a balanced BST answers search, insert and delete in O(log n).",
      analogy: "A guessing game: \"Is it less than 50?\" Each answer rules out half the possibilities.",
      how: [
        "Search: compare with the node, go left if smaller, right if larger.",
        "Insert: search for the value; put it where the search falls off the tree.",
        "Delete: a node with 0 or 1 child is spliced out; a node with 2 children takes its in-order successor's value.",
        "In-order traversal lists the values in sorted order.",
        "Inserting sorted values creates a chain: height n, O(n) operations. Self-balancing trees (AVL, red-black) prevent that.",
      ],
      mistakes: [
        "Only checking a node against its direct children when validating a BST (the whole subtree must respect the bound).",
        "Not re-linking the parent after deleting.",
        "Forgetting how duplicates are handled.",
      ],
      practice: [
        { title: "Degenerate tree", hint: "Insert 10, 20, 30, 40, 50 and look at the shape and comparison counts." },
        { title: "Validate a BST", hint: "Pass down (min, max) bounds." },
        { title: "kth smallest", hint: "In-order traversal, stop at k." },
      ],
    },
  },
  heaps: {
    id: "heaps",
    title: "Heaps",
    summary: "Trees that keep the smallest (or largest) item on top.",
    links: [L("heap", "insert"), L("heap", "extract")],
    lesson: {
      concept: "A binary min-heap is a complete binary tree where every parent is ≤ its children, so the minimum is always the root. It's stored compactly in an array: the children of index i are at 2i + 1 and 2i + 2, and its parent is at (i - 1) / 2.",
      analogy: "A hospital triage queue: the most urgent patient is always seen next, whoever arrived first.",
      how: [
        "Peek at the min: heap[0], O(1).",
        "Insert: append, then sift up while smaller than the parent, O(log n).",
        "Extract min: move the last element to the root, then sift down below the smaller child, O(log n).",
        "Used for priority queues, Dijkstra's algorithm, and heap sort.",
        "Built-ins: Java PriorityQueue, Python heapq.",
      ],
      mistakes: [
        "Expecting the heap array to be fully sorted (only the parent/child order is guaranteed).",
        "Comparing with the wrong child when sifting down (always use the smaller one).",
        "Off-by-one parent/child index formulas.",
      ],
      practice: [
        { title: "kth largest element", hint: "Keep a min-heap of size k." },
        { title: "Merge k sorted lists", hint: "A heap holds the current head of each list." },
        { title: "Heap sort", hint: "Extract all: see the Extract demo." },
      ],
    },
  },
  graphs: {
    id: "graphs",
    title: "Graphs",
    summary: "Vertices connected by edges: networks, maps, dependencies.",
    links: [L("graph-traversal", "bfs"), L("graph-traversal", "dfs")],
    lesson: {
      concept: "A graph is a set of vertices connected by edges. Edges can be directed (one-way) or undirected, weighted or not. Trees and linked lists are special kinds of graphs. Graphs are usually stored as adjacency lists: for each vertex, the list of its neighbours.",
      analogy: "A road map: cities are vertices, roads are edges.",
      how: [
        "Adjacency list: graph[v] = neighbours of v. O(V + E) memory.",
        "Traverse with BFS (queue, by distance) or DFS (stack or recursion, by depth).",
        "Keep a visited set, because graphs can have cycles.",
        "Many problems reduce to traversal: connected components, shortest paths, cycle detection.",
      ],
      mistakes: [
        "Forgetting visited and looping forever around a cycle.",
        "Marking visited too late in BFS, which queues the same vertex several times.",
        "Assuming the graph is connected.",
      ],
      practice: [
        { title: "Number of islands", hint: "Grid cells are vertices; run DFS/BFS from each unvisited land cell." },
        { title: "Shortest path (unweighted)", hint: "BFS, recording each vertex's distance." },
        { title: "Detect a cycle", hint: "DFS: in an undirected graph, a visited neighbour that isn't your parent means a cycle." },
      ],
    },
  },
  tries: {
    id: "tries",
    title: "Tries",
    summary: "Prefix trees for fast word and prefix lookups.",
    links: [L("trie", "insert"), L("trie", "search")],
    lesson: {
      concept: "A trie stores strings as paths from the root, one letter per edge. Words sharing a prefix share its path. Looking up a word of length L takes O(L) steps no matter how many words are stored.",
      analogy: "A phone's autocomplete: after \"ca\", only branches starting with \"ca\" remain.",
      how: [
        "Each node has children keyed by letter and an end-of-word flag.",
        "Insert: walk/create one child per letter, then set the flag.",
        "Search: walk the letters; the word exists if the path exists and the flag is set.",
        "Prefix search: just walk the prefix.",
      ],
      mistakes: [
        "Forgetting the end-of-word flag (\"ca\" vs \"cat\").",
        "Using a trie when a hash set would do (tries shine for prefix queries).",
        "Memory blow-up with large alphabets and fixed-size child arrays.",
      ],
      practice: [
        { title: "startsWith(prefix)", hint: "Like search, but ignore the end flag." },
        { title: "Autocomplete", hint: "Walk to the prefix node, then DFS to collect words." },
        { title: "Word search in a grid", hint: "DFS through the grid while walking the trie." },
      ],
    },
  },

  // ------------------------------------------------------------ Algorithms
  "linear-search": {
    id: "linear-search",
    title: "Linear Search",
    summary: "Check every element until you find the target.",
    links: [L("searching", "linear-search"), L("searching", "binary-search")],
    lesson: {
      concept: "Linear search looks at each element from left to right until it finds the target or runs out of elements. It needs no preparation and works on any array, sorted or not.",
      analogy: "Looking for your keys by checking every pocket in turn.",
      how: ["Start at index 0.", "Compare the element with the target.", "If equal, return the index; otherwise move to the next.", "If you reach the end, return -1."],
      mistakes: ["Returning -1 inside the loop after the first mismatch.", "Using it repeatedly on big sorted data, where binary search is far faster."],
      practice: [
        { title: "Find the last occurrence", hint: "Scan from the right, or keep updating." },
        { title: "Count occurrences", hint: "Don't stop at the first match." },
        { title: "Compare with binary search", hint: "Switch the approach and run the same input." },
      ],
    },
  },
  "binary-search": {
    id: "binary-search",
    title: "Binary Search",
    summary: "Halve a sorted search space with every comparison.",
    links: [L("searching", "binary-search"), L("searching", "linear-search")],
    lesson: {
      concept: "Binary search finds a target in a sorted array by checking the middle element. If the middle is too small, the target must be in the right half; if too big, the left half. Each step halves what's left, so 1,000,000 elements need only about 20 comparisons.",
      analogy: "Finding a word in a dictionary: open near the middle and decide which half to keep.",
      how: ["Keep left and right boundaries of the part still in play.", "mid = (left + right) / 2, rounded down.", "Equal → found. Too small → left = mid + 1. Too big → right = mid - 1.", "Stop when left > right: not found."],
      mistakes: ["Running it on unsorted data.", "Using left < right instead of <= and missing the last element.", "Writing left = mid instead of mid + 1, which can loop forever.", "Integer overflow in (left + right) in Java/C for huge arrays: use left + (right - left) / 2."],
      practice: [
        { title: "First and last position of a value", hint: "Keep searching left (or right) after finding it." },
        { title: "Search insert position", hint: "Return left when the loop ends." },
        { title: "Square root", hint: "Binary search over the answer." },
      ],
    },
  },
  "bubble-sort": {
    id: "bubble-sort",
    title: "Bubble Sort",
    summary: "Swap neighbours that are out of order until none are.",
    links: [L("sorting", "bubble-sort")],
    lesson: {
      concept: "Bubble sort walks through the array comparing neighbours and swapping them if they're out of order. After each pass, the largest remaining value has \"bubbled\" to its final place at the end.",
      analogy: "Bubbles rising in water: the biggest rises to the top first.",
      how: ["Pass i compares pairs (j, j + 1) for j up to n - 2 - i.", "Swap when arr[j] > arr[j + 1].", "If a pass makes no swaps, the array is sorted: stop early.", "Stable and in place, but O(n²)."],
      mistakes: ["Running the inner loop over the already-sorted tail.", "Forgetting the early-exit flag (losing the O(n) best case).", "Off-by-one: comparing arr[j + 1] when j = n - 1."],
      practice: [{ title: "Best case", hint: "Sort an already sorted array and count comparisons." }, { title: "Worst case", hint: "A reversed array: how many swaps?" }, { title: "Cocktail shaker sort", hint: "Alternate passes left-to-right and right-to-left." }],
    },
  },
  "selection-sort": {
    id: "selection-sort",
    title: "Selection Sort",
    summary: "Repeatedly select the smallest remaining value.",
    links: [L("sorting", "selection-sort")],
    lesson: {
      concept: "Selection sort grows a sorted prefix: each pass scans the unsorted part for the smallest value and swaps it into the next position. It always does about n²/2 comparisons but at most n - 1 swaps.",
      analogy: "Picking the shortest person out of a line, then the next shortest, and so on.",
      how: ["For each position i, assume arr[i] is the smallest.", "Scan j from i + 1 and remember any smaller value's index.", "Swap the smallest into position i.", "Not stable; O(n²) even on sorted input."],
      mistakes: ["Swapping inside the scan instead of after it.", "Expecting a faster best case (there isn't one)."],
      practice: [{ title: "Count swaps", hint: "Compare swaps with bubble sort on the same input." }, { title: "Sort descending", hint: "Select the largest instead." }, { title: "Stability", hint: "Find an input where equal values change order." }],
    },
  },
  "insertion-sort": {
    id: "insertion-sort",
    title: "Insertion Sort",
    summary: "Insert each value into its place in the sorted part.",
    links: [L("sorting", "insertion-sort")],
    lesson: {
      concept: "Insertion sort keeps the left part sorted and takes the next value (the key), shifting bigger values right until the key's spot opens. It's O(n²) in the worst case but O(n) on nearly sorted data, which is why real libraries use it for small pieces.",
      analogy: "Sorting playing cards in your hand: pick up a card and slide it left into place.",
      how: ["key = arr[i].", "While the value to the left is bigger, shift it right.", "Drop the key into the gap.", "Stable and in place."],
      mistakes: ["Losing the key by overwriting arr[i] before saving it.", "Reading arr[-1] when j goes below 0 (check j >= 0 first)."],
      practice: [{ title: "Nearly sorted input", hint: "Try 1, 2, 4, 3, 5, 6 and count comparisons." }, { title: "Binary insertion sort", hint: "Find the spot with binary search (shifting is still O(n))." }, { title: "Insertion into a linked list", hint: "No shifting needed." }],
    },
  },
  "merge-sort": {
    id: "merge-sort",
    title: "Merge Sort",
    summary: "Split in half, sort each half, merge.",
    links: [L("sorting", "merge-sort")],
    lesson: {
      concept: "Merge sort is divide and conquer: split the array in two, sort each half recursively, then merge the two sorted halves by repeatedly taking the smaller front element. It's always O(n log n) and stable, but needs O(n) extra memory.",
      analogy: "Two sorted piles of exam papers merged into one by always taking the top paper with the lower score.",
      how: ["Base case: 0 or 1 element is sorted.", "Split at mid, sort both halves.", "Merge with three pointers: i (left), j (right), k (output).", "Copy any leftovers."],
      mistakes: ["Forgetting to copy the leftovers after the main merge loop.", "Using < instead of <= in the merge, which loses stability.", "Off-by-one ranges (mid vs mid + 1)."],
      practice: [{ title: "Merge two sorted arrays", hint: "That's the merge step on its own." }, { title: "Count inversions", hint: "Count during merging when you take from the right." }, { title: "Sort a linked list", hint: "Merge sort needs no random access." }],
    },
  },
  "quick-sort": {
    id: "quick-sort",
    title: "Quick Sort",
    summary: "Partition around a pivot, then sort both sides.",
    links: [L("sorting", "quick-sort")],
    lesson: {
      concept: "Quick sort picks a pivot and partitions the array so smaller values come before it and larger after it; the pivot is then in its final place. It recursively sorts both sides. It's O(n log n) on average and very fast in practice, but O(n²) if pivots are consistently bad.",
      analogy: "Splitting a class into \"shorter than Sam\" and \"taller than Sam\", then doing the same inside each group.",
      how: ["Choose a pivot (here, the last element).", "Lomuto partition: i marks the end of the small group; j scans.", "Swap the pivot into position i.", "Recurse on the two sides."],
      mistakes: ["Already sorted input with a last-element pivot → O(n²). Use a random or median-of-three pivot.", "Infinite recursion when the partition doesn't exclude the pivot."],
      practice: [{ title: "Worst case", hint: "Sort 1, 2, 3, 4, 5, 6, 7 and watch the recursion depth." }, { title: "Quickselect", hint: "Find the kth smallest by recursing into one side only." }, { title: "Dutch national flag", hint: "Three-way partition for many duplicates." }],
    },
  },
  bfs: {
    id: "bfs",
    title: "Breadth-First Search",
    summary: "Explore a graph level by level with a queue.",
    links: [L("graph-traversal", "bfs"), L("graph-traversal", "dfs")],
    lesson: {
      concept: "BFS visits the start vertex, then all vertices one edge away, then two edges away, and so on. A queue keeps discovered vertices in that order. In unweighted graphs this finds shortest paths.",
      analogy: "Ripples spreading out from a stone dropped in a pond.",
      how: ["Mark the start visited and enqueue it.", "Dequeue a vertex; visit it.", "Enqueue each unvisited neighbour, marking it visited immediately.", "Repeat until the queue is empty."],
      mistakes: ["Marking visited on dequeue instead of enqueue (duplicates in the queue).", "Using a stack by accident (that's DFS)."],
      practice: [{ title: "Shortest path length", hint: "Track distance per vertex." }, { title: "Rotting oranges", hint: "Multi-source BFS: start with all rotten oranges in the queue." }, { title: "Word ladder", hint: "Vertices are words; edges join words that differ by one letter." }],
    },
  },
  dfs: {
    id: "dfs",
    title: "Depth-First Search",
    summary: "Explore as deep as possible, then backtrack.",
    links: [L("graph-traversal", "dfs"), L("graph-traversal", "bfs")],
    lesson: {
      concept: "DFS follows one path as far as it can before backing up to try alternatives. It uses a stack: either an explicit one, or the call stack through recursion.",
      analogy: "Exploring a maze by always taking the first unexplored corridor and backing up at dead ends.",
      how: ["Push the start.", "Pop a vertex; skip it if visited, otherwise visit it.", "Push its unvisited neighbours.", "Repeat until the stack is empty."],
      mistakes: ["Forgetting visited checks → infinite loops on cycles.", "Deep recursion overflowing the stack on large graphs; use an explicit stack."],
      practice: [{ title: "Connected components", hint: "Start a DFS from every unvisited vertex." }, { title: "Path exists?", hint: "Stop when you pop the target." }, { title: "Recursive DFS", hint: "Rewrite this version with recursion instead of a stack." }],
    },
  },

  // ------------------------------------------------------------ Techniques
  "two-pointers": {
    id: "two-pointers",
    title: "Two Pointers",
    summary: "Two indexes moving through the data to avoid nested loops.",
    links: [L("pair-sum", "two-pointers"), L("pair-sum", "brute-force"), L("palindrome", "two-pointers"), L("array-ops", "reverse")],
    lesson: {
      concept: "Two pointers replace an O(n²) pair search with a single O(n) pass. Often they start at both ends and move inward (sorted pair sum, palindromes), or move in the same direction at different speeds (slow/fast).",
      analogy: "Two people searching a bookshelf from opposite ends until they meet.",
      how: ["Start left = 0, right = n - 1.", "Check the current pair.", "Move the pointer that rules out the most: in a sorted array, a too-small sum means move left.", "Stop when they meet."],
      mistakes: ["Using it on unsorted data when the logic relies on order.", "Moving both pointers when only one should move."],
      practice: [{ title: "3Sum", hint: "Fix one number, then two pointers on the rest." }, { title: "Container with most water", hint: "Move the shorter side inward." }, { title: "Remove duplicates in place", hint: "Slow writer, fast reader." }],
    },
  },
  "sliding-window": {
    id: "sliding-window",
    title: "Sliding Window",
    summary: "Reuse work by sliding a window instead of recomputing it.",
    links: [L("max-window", "sliding-window"), L("max-window", "brute-force")],
    lesson: {
      concept: "A sliding window keeps a running result for a contiguous range and updates it as the range moves: add what enters, remove what leaves. That turns O(n·k) into O(n).",
      analogy: "Reading a long banner through a window frame as you walk: one new letter appears and one disappears with each step.",
      how: ["Compute the first window.", "Slide: add arr[i], subtract arr[i - k].", "Update the best answer.", "Variable-size windows grow the right end and shrink the left end while a condition is violated."],
      mistakes: ["Off-by-one on window boundaries.", "Using it when the window's value can't be updated incrementally (like a max without extra structure)."],
      practice: [{ title: "Longest substring without repeats", hint: "Variable window with a set." }, { title: "Minimum window sum ≥ target", hint: "Shrink from the left while the sum is enough." }, { title: "Moving average", hint: "Window sum divided by k." }],
    },
  },
  "prefix-sum": {
    id: "prefix-sum",
    title: "Prefix Sum",
    summary: "Precompute running totals to answer range sums in O(1).",
    links: [L("range-sum", "prefix-sum"), L("range-sum", "brute-force")],
    lesson: {
      concept: "A prefix-sum array stores prefix[i] = sum of the first i values. The sum of any range l..r is then prefix[r + 1] - prefix[l]: one subtraction, however long the range.",
      analogy: "A car's odometer: the distance between two stops is the difference of the two readings.",
      how: ["prefix[0] = 0.", "prefix[i + 1] = prefix[i] + arr[i].", "sum(l..r) = prefix[r + 1] - prefix[l].", "Works in 2D too (summed-area tables)."],
      mistakes: ["Off-by-one: forgetting the leading 0 or using prefix[r] instead of prefix[r + 1].", "Rebuilding the prefix array for every query."],
      practice: [{ title: "Subarray sum equals k", hint: "Prefix sums plus a hash map of counts." }, { title: "Pivot index", hint: "Left sum equals total - left - arr[i]." }, { title: "2D range sum", hint: "Inclusion–exclusion." }],
    },
  },
  hashing: {
    id: "hashing",
    title: "Hashing",
    summary: "Remember what you've seen for O(1) lookups.",
    links: [L("two-sum", "hash-map"), L("two-sum", "brute-force"), L("contains-duplicate", "hash-set"), L("hash-map", "separate-chaining")],
    lesson: {
      concept: "Many brute-force searches ask \"have I seen X before?\". Storing what you've seen in a hash map or set answers that in O(1) on average, turning O(n²) into O(n) at the cost of O(n) memory.",
      analogy: "Keeping a notebook of everyone you've met instead of searching your memory each time.",
      how: ["Decide what to store: values, counts, or value → index.", "Check before storing, so an element doesn't match itself.", "Look up complements (target - x), counts or prefixes."],
      mistakes: ["Storing before checking (pairing an element with itself).", "Overwriting a key's value when you needed the first occurrence."],
      practice: [{ title: "Two Sum", hint: "Compare Brute Force and Hash Map on the same input." }, { title: "Valid anagram", hint: "Letter counts." }, { title: "Longest consecutive sequence", hint: "A set of all values." }],
    },
  },
  backtracking: {
    id: "backtracking",
    title: "Backtracking",
    summary: "Choose, explore, undo, and try the next choice.",
    links: [L("subsets", "backtracking")],
    lesson: {
      concept: "Backtracking explores all candidate solutions by building them one choice at a time. After exploring everything that follows a choice, it undoes the choice and tries the next. It explores a decision tree, often pruning branches that can't work.",
      analogy: "Trying combinations on a lock one digit at a time, stepping back when a path fails.",
      how: ["Record or check the current partial solution.", "For each available choice: make it, recurse, undo it.", "Prune: skip choices that can't lead to a valid answer.", "Copy results, because the shared path keeps changing."],
      mistakes: ["Forgetting to undo the choice.", "Saving a reference to the path instead of a copy.", "Generating duplicates by not restricting later choices."],
      practice: [{ title: "Permutations", hint: "Track used elements instead of a start index." }, { title: "Combination sum", hint: "Allow reusing the same element: recurse with i, not i + 1." }, { title: "N-Queens", hint: "Prune using column and diagonal sets." }],
    },
  },
  greedy: {
    id: "greedy",
    title: "Greedy Algorithms",
    summary: "Take the best-looking choice at each step.",
    links: [L("coin-change", "greedy"), L("coin-change", "dynamic-programming")],
    lesson: {
      concept: "A greedy algorithm makes the choice that looks best right now and never reconsiders. It's simple and fast, and it's correct for some problems (interval scheduling, Huffman coding, coins like 1, 5, 10, 25) but wrong for others. Proving greedy works is the hard part.",
      analogy: "Giving change by always handing over the biggest coin that fits. Works with real money, fails with coins 1, 3, 4 for 6.",
      how: ["Define the greedy choice (largest coin, earliest finishing interval…).", "Make it, shrink the problem, repeat.", "Check for counterexamples before trusting it."],
      mistakes: ["Assuming greedy is optimal without proof.", "Sorting by the wrong key (e.g. start time instead of end time for interval scheduling)."],
      practice: [{ title: "Find the counterexample", hint: "Coins 1, 3, 4, amount 6: compare Greedy with DP." }, { title: "Activity selection", hint: "Sort by end time." }, { title: "Jump game", hint: "Track the farthest reachable index." }],
    },
  },
  "dynamic-programming": {
    id: "dynamic-programming",
    title: "Dynamic Programming",
    summary: "Solve each subproblem once and reuse the answers.",
    links: [L("fibonacci", "tabulation"), L("fibonacci", "memoization"), L("coin-change", "dynamic-programming"), L("fibonacci", "space-optimized")],
    lesson: {
      concept: "Dynamic programming applies when a problem breaks into overlapping subproblems whose best answers combine into the best overall answer. Instead of recomputing them, store each answer: top-down with memoization (recursion + cache) or bottom-up with tabulation (fill a table).",
      analogy: "Writing intermediate results on a whiteboard so the next calculation can read them instead of redoing them.",
      how: ["Define the state: dp[i] = the answer for subproblem i.", "Write the recurrence: dp[i] from smaller states.", "Set base cases.", "Choose an order (bottom-up) or cache recursion (top-down).", "Often you only need the last few states, so memory can shrink."],
      mistakes: ["A wrong state definition, which makes the recurrence impossible.", "Filling the table in an order where dependencies aren't ready.", "Forgetting base cases or impossible states (∞)."],
      practice: [{ title: "Climbing stairs", hint: "It's Fibonacci in disguise." }, { title: "Longest increasing subsequence", hint: "dp[i] = longest ending at i." }, { title: "0/1 knapsack", hint: "dp[item][capacity]." }],
    },
  },
};

export interface Category {
  readonly id: CategoryId;
  readonly title: string;
  readonly topics: readonly string[];
}

/** Display order. A topic may appear in more than one category (Recursion). */
export const CATEGORIES: readonly Category[] = [
  { id: "foundations", title: "Foundations", topics: ["time-complexity", "space-complexity", "big-o", "recursion", "iteration"] },
  { id: "data-structures", title: "Data Structures", topics: ["arrays", "strings", "linked-lists", "stacks", "queues", "hash-maps", "sets", "trees", "bst", "heaps", "graphs", "tries"] },
  { id: "algorithms", title: "Algorithms", topics: ["linear-search", "binary-search", "bubble-sort", "selection-sort", "insertion-sort", "merge-sort", "quick-sort", "bfs", "dfs"] },
  { id: "techniques", title: "Problem-Solving Techniques", topics: ["two-pointers", "sliding-window", "prefix-sum", "hashing", "recursion", "backtracking", "greedy", "dynamic-programming"] },
];

export const topicFor = (problemId: string, approachId: string): Topic | undefined =>
  Object.values(TOPICS).find((t) => t.links[0]?.problemId === problemId && t.links[0]?.approachId === approachId) ??
  Object.values(TOPICS).find((t) => t.links.some((l) => l.problemId === problemId && l.approachId === approachId));
