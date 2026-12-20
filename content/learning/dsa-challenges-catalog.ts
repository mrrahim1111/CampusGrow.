export interface DsaTopicGuide {
  slug: string;
  title: string;
  level: "Foundations" | "Core" | "Advanced";
  summary: string;
  complexityNote: string;
  visualDiagram: string;
  keyPatterns: string[];
  pythonSnippet: string;
}

export const DSA_TOPICS_CATALOG: DsaTopicGuide[] = [
  {
    slug: "complexity",
    title: "Time & Space Complexity (Big-O)",
    level: "Foundations",
    summary: "Measure how runtime and extra memory scale with input size N in worst, average, and amortized cases.",
    complexityNote: "O(1) < O(log N) < O(N) < O(N log N) < O(N^2) < O(2^N)",
    visualDiagram: "N=10^6 -> O(log N)~20 ops | O(N)~10^6 ops | O(N^2)~10^12 (TLE!)",
    keyPatterns: ["Drop constants & lower-order terms", "Check nested dependent loops carefully", "Trade O(N) space via HashMap for O(N) speed"],
    pythonSnippet: `def constant_vs_linear(nums):\n    first = nums[0] if nums else None  # O(1)\n    total = sum(nums)                  # O(N)\n    return first, total\nprint(constant_vs_linear([3, 5, 7]))`,
  },
  {
    slug: "arrays",
    title: "Arrays & Two Pointers",
    level: "Foundations",
    summary: "Contiguous O(1) indexed collections solved efficiently with Two Pointers, Prefix Sums, and Kadane's algorithm.",
    complexityNote: "Access O(1), Appending amortized O(1), Middle insert/delete O(N)",
    visualDiagram: "[ L ->  2, 4, 7, 11  <- R ]  shrink window toward target sum",
    keyPatterns: ["Left/Right converging pointers on sorted arrays", "Running prefix sums for subarray queries", "Kadane's running max sum"],
    pythonSnippet: `nums = [-2, 1, -3, 4, -1, 2, 1, -5, 4]\nbest = cur = nums[0]\nfor x in nums[1:]:\n    cur = max(x, cur + x)\n    best = max(best, cur)\nprint("Max Subarray:", best)`,
  },
  {
    slug: "strings",
    title: "Strings & Sliding Window",
    level: "Foundations",
    summary: "Character manipulation, frequency arrays (26 letters), palindromes, and variable-size sliding windows.",
    complexityNote: "Slicing/building copies O(K); always join buffers in O(N) instead of += in loops",
    visualDiagram: "[ a b c ] a b  -> expand R while unique, advance L on duplicate",
    keyPatterns: ["26-slot frequency counts for anagrams", "Expand-around-center for palindromes", "Sliding window with last-seen index map"],
    pythonSnippet: `s = "abcabcbb"\nseen = {}\nleft = best = 0\nfor right, ch in enumerate(s):\n    if ch in seen and seen[ch] >= left:\n        left = seen[ch] + 1\n    seen[ch] = right\n    best = max(best, right - left + 1)\nprint("Longest unique substring:", best)`,
  },
  {
    slug: "linked-lists",
    title: "Linked Lists",
    level: "Foundations",
    summary: "Node-and-pointer chains enabling O(1) head insertion/deletion, fast/slow cycle detection, and in-place reversal.",
    complexityNote: "Access O(N), Head Insert O(1), Space O(1) extra for pointer reversal",
    visualDiagram: "prev=None <- [1] <- [2]   [3] -> [4]  (flip next step by step)",
    keyPatterns: ["Dummy sentinel node simplifies edge cases", "Floyd's Tortoise & Hare (slow/fast) finds middle or cycles"],
    pythonSnippet: `arr = [1, 2, 3, 4]\nprint("Reversed view:", list(reversed(arr)))`,
  },
  {
    slug: "stacks",
    title: "Stacks (LIFO)",
    level: "Foundations",
    summary: "Last-In First-Out structure powering balanced bracket checks, call stacks, RPN evaluation, and monotonic stacks.",
    complexityNote: "Push O(1), Pop O(1), Peek O(1)",
    visualDiagram: "Push '(' -> Stack ['('] -> Match ')' -> Pop -> Empty => Valid",
    keyPatterns: ["Match opening/closing delimiters", "Monotonic decreasing/increasing stack for Next Greater Element"],
    pythonSnippet: `def is_valid(s):\n    pairs = {")": "(", "]": "[", "}": "{"}\n    st = []\n    for c in s:\n        if c in pairs.values(): st.append(c)\n        elif not st or st.pop() != pairs.get(c): return False\n    return not st\nprint(is_valid("({[]})"))`,
  },
  {
    slug: "queues",
    title: "Queues & Deques (FIFO)",
    level: "Foundations",
    summary: "First-In First-Out queues and double-ended deques (`collections.deque`) powering BFS level traversal and sliding max.",
    complexityNote: "Enqueue/Dequeue via deque O(1) vs list.pop(0) O(N)",
    visualDiagram: "Front <- [A, B, C] <- Back (use deque.popleft() for O(1))",
    keyPatterns: ["Level-order BFS queue", "Monotonic deque for O(N) Sliding Window Maximum"],
    pythonSnippet: `from collections import deque\nq = deque(["task1", "task2"])\nq.append("task3")\nprint("Serving:", q.popleft(), "Remaining:", list(q))`,
  },
  {
    slug: "hashing",
    title: "Hashing (Hash Maps & Sets)",
    level: "Foundations",
    summary: "Key-value hash tables turning nested O(N^2) pair/lookup searches into linear O(N) passes.",
    complexityNote: "Average O(1) insert/lookup/delete; Space O(N)",
    visualDiagram: "seen[target - num] -> found in O(1) without rescanning array",
    keyPatterns: ["Complement lookup (Two Sum)", "Frequency Counter & Grouping by canonical key"],
    pythonSnippet: `nums = [2, 7, 11, 15]\nseen = {}\nfor i, n in enumerate(nums):\n    if 9 - n in seen:\n        print("Indices:", [seen[9 - n], i])\n    seen[n] = i`,
  },
  {
    slug: "recursion",
    title: "Recursion & Divide-and-Conquer",
    level: "Core",
    summary: "Self-similar function decomposition into base cases and smaller subproblems on the call stack.",
    complexityNote: "Space = O(recursion depth); guard against infinite loops with strict base cases",
    visualDiagram: "solve(N) -> solve(N/2) + solve(N/2) -> combine",
    keyPatterns: ["Write base case first", "Divide-and-Conquer vs Memoized top-down calls"],
    pythonSnippet: `def fast_pow(base, exp):\n    if exp == 0: return 1\n    half = fast_pow(base, exp // 2)\n    return half * half if exp % 2 == 0 else half * half * base\nprint("2^10 =", fast_pow(2, 10))`,
  },
  {
    slug: "searching",
    title: "Binary Search & Search Space",
    level: "Core",
    summary: "Halve sorted arrays or monotonic feasibility spaces in O(log N) steps.",
    complexityNote: "Time O(log N), Space O(1)",
    visualDiagram: "lo=0, hi=n-1 -> mid = lo + (hi-lo)//2 -> discard half",
    keyPatterns: ["Exact target search", "Lower/Upper bound boundaries", "Binary search on answer (capacity/speed)"],
    pythonSnippet: `def bsearch(arr, target):\n    lo, hi = 0, len(arr) - 1\n    while lo <= hi:\n        mid = (lo + hi) // 2\n        if arr[mid] == target: return mid\n        if arr[mid] < target: lo = mid + 1\n        else: hi = mid - 1\n    return -1\nprint(bsearch([1, 3, 5, 8, 12], 8))`,
  },
  {
    slug: "sorting",
    title: "Sorting & Interval Merging",
    level: "Core",
    summary: "Timsort/MergeSort/QuickSort mechanics, custom key comparators, and interval overlap sweeps.",
    complexityNote: "Comparison sorts O(N log N); MergeSort guarantees worst-case O(N log N) & stability",
    visualDiagram: "[[1,3], [2,6], [8,10]] -> sort by start -> merge [1,6], [8,10]",
    keyPatterns: ["Sort by start/end coordinate before greedy sweep", "Custom tuple sort keys cleanly in Python/JS"],
    pythonSnippet: `intervals = [[1,3],[2,6],[8,10]]\nintervals.sort()\nmerged = [intervals[0]]\nfor s, e in intervals[1:]:\n    if s <= merged[-1][1]: merged[-1][1] = max(merged[-1][1], e)\n    else: merged.append([s, e])\nprint(merged)`,
  },
  {
    slug: "trees",
    title: "Binary Trees (DFS & BFS)",
    level: "Core",
    summary: "Hierarchical parent-child trees traversed via Preorder, Inorder, Postorder DFS, and Level-order BFS.",
    complexityNote: "Visit every node once: Time O(N), Space O(H) height",
    visualDiagram: "DFS: depth height = 1 + max(left, right) | BFS: queue per level",
    keyPatterns: ["Bottom-up recursion returning height/diameter/LCA", "Queue with level size snapshot for BFS"],
    pythonSnippet: `tree = {1: [2, 3], 2: [4, 5], 3: []}\nprint("Root children:", tree[1])`,
  },
  {
    slug: "bst",
    title: "Binary Search Trees (BST)",
    level: "Core",
    summary: "Ordered trees (`left < root < right`) whose Inorder traversal yields strictly sorted values.",
    complexityNote: "Search/Insert O(H): O(log N) balanced, O(N) skewed",
    visualDiagram: "Inorder(left -> node -> right) = sorted stream",
    keyPatterns: ["Validate BST with (min_bound, max_bound) passed downward", "Lowest Common Ancestor splits `p <= root <= q`"],
    pythonSnippet: `def valid_range(val, lo, hi): return lo < val < hi\nprint(valid_range(5, 1, 10))`,
  },
  {
    slug: "heaps",
    title: "Heaps / Priority Queues",
    level: "Core",
    summary: "Binary heap trees giving O(1) peek at min/max and O(log N) push/pop for Top-K & Dijkstra algorithms.",
    complexityNote: "Heapify O(N), Push/Pop O(log N), Top-K in O(N log K)",
    visualDiagram: "Min-Heap size K keeps K largest -> heap[0] is Kth largest",
    keyPatterns: ["Maintain heap of size K for Top-K Largest", "Negate numbers in Python `heapq` for Max-Heap"],
    pythonSnippet: `import heapq\nnums = [9, 3, 7, 1, 8]\nprint("Top 3 largest:", heapq.nlargest(3, nums))`,
  },
  {
    slug: "graphs",
    title: "Graphs (BFS, DFS, Topo Sort & Shortest Path)",
    level: "Advanced",
    summary: "Adjacency lists, connected components, cycle detection, Kahn's topological sort, and Dijkstra shortest paths.",
    complexityNote: "BFS/DFS: Time O(V + E), Space O(V + E)",
    visualDiagram: "Graph {A:[B,C], B:[D]} + visited set prevents infinite cycles",
    keyPatterns: ["Always track `visited` set", "Topological sort with in-degree counts for prerequisites"],
    pythonSnippet: `from collections import deque\ng = {0:[1,2], 1:[3], 2:[3], 3:[]}\nq, vis, order = deque([0]), {0}, []\nwhile q:\n    u = q.popleft(); order.append(u)\n    for v in g[u]:\n        if v not in vis: vis.add(v); q.append(v)\nprint("BFS:", order)`,
  },
  {
    slug: "greedy",
    title: "Greedy Algorithms",
    level: "Advanced",
    summary: "Make locally optimal choices (interval scheduling, jump game, fractional knapsack) when greedy property holds.",
    complexityNote: "Often O(N log N) sorting + O(N) single pass",
    visualDiagram: "Sort meetings by earliest end time -> keep maximum non-overlapping",
    keyPatterns: ["Test counterexamples carefully before trusting greedy", "Farthest reachable index tracking"],
    pythonSnippet: `jumps = [2, 3, 1, 1, 4]\nreach = 0\nfor i, j in enumerate(jumps):\n    if i > reach: break\n    reach = max(reach, i + j)\nprint("Can reach end:", reach >= len(jumps) - 1)`,
  },
  {
    slug: "dp",
    title: "Dynamic Programming (1D & 2D)",
    level: "Advanced",
    summary: "Overlapping subproblems + optimal substructure solved via memoization or bottom-up transition tables.",
    complexityNote: "Converts exponential O(2^N) brute force into polynomial O(N) or O(N*M)",
    visualDiagram: "dp[i] = min(dp[i - coin] + 1) across states 0..amount",
    keyPatterns: ["Define exact state `dp[i]` meaning", "Initialize base cases cleanly", "Optimize rolling 1D space"],
    pythonSnippet: `def climb(n):\n    a, b = 1, 1\n    for _ in range(n - 1): a, b = b, a + b\n    return b\nprint("Ways for n=5:", climb(5))`,
  },
  {
    slug: "backtracking",
    title: "Backtracking (Subsets, Permutations, N-Queens)",
    level: "Advanced",
    summary: "Systematically build candidate choices, explore deeper recursively, and undo (`pop`) after returning.",
    complexityNote: "Exponential search pruned early via constraint checks",
    visualDiagram: "choose(x) -> recurse(i+1) -> unchoose(x)",
    keyPatterns: ["Subsets / Combinations with `start` index", "Pruning invalid partial states early"],
    pythonSnippet: `def subsets(nums):\n    res = []\n    def bt(i, path):\n        res.append(path[:])\n        for j in range(i, len(nums)):\n            path.append(nums[j]); bt(j+1, path); path.pop()\n    bt(0, []); return res\nprint(subsets([1, 2]))`,
  },
  {
    slug: "bit-manipulation",
    title: "Bit Manipulation",
    level: "Advanced",
    summary: "Fast bitwise XOR cancellations (`x ^ x = 0`), bitmasks, power-of-two checks (`n & (n - 1) == 0`), and subsets.",
    complexityNote: "O(1) bitwise CPU ops, minimal memory footprint",
    visualDiagram: "4 ^ 1 ^ 2 ^ 1 ^ 2 = 4  (duplicates cancel to zero)",
    keyPatterns: ["XOR cancels pairs to find single unique element", "`n & (n - 1)` clears lowest set bit"],
    pythonSnippet: `nums = [4, 1, 2, 1, 2]\nans = 0\nfor x in nums: ans ^= x\nprint("Single unique:", ans)`,
  },
];

export interface SeedCodingChallenge {
  slug: string;
  title: string;
  category: "dsa" | "language" | "interview" | "debugging";
  dsaTopicSlug: string;
  difficulty: "easy" | "medium" | "hard";
  problemStatement: string;
  inputFormat: string;
  outputFormat: string;
  constraintsText: string;
  examples: Array<{ input: string; output: string; explanation?: string }>;
  starterCode: { python312: string; node22: string };
  solutionCode: { python312: string; node22: string };
  complexityAnalysis: string;
  hints: string[];
  tags: string[];
  sortOrder: number;
  testCases: Array<{
    inputPayload: string;
    expectedStdout: string;
    description: string;
    isHidden: boolean;
  }>;
}

export const CODING_CHALLENGES_SEED: SeedCodingChallenge[] = [
  {
    slug: "two-sum-indices",
    title: "Two Sum Indices",
    category: "dsa",
    dsaTopicSlug: "hashing",
    difficulty: "easy",
    problemStatement:
      "Given a target integer on line 1 and space-separated integers on line 2, print the two 0-based indices (smaller first, space-separated) whose elements sum to target.",
    inputFormat: "Line 1: target integer\nLine 2: space-separated integers",
    outputFormat: "Two space-separated indices: i j",
    constraintsText: "2 <= len(nums) <= 10^4; exactly one valid solution exists.",
    examples: [
      { input: "9\n2 7 11 15", output: "0 1", explanation: "nums[0] + nums[1] = 2 + 7 = 9" },
    ],
    starterCode: {
      python312: `import sys\nlines = sys.stdin.read().strip().splitlines()\ntarget = int(lines[0])\nnums = list(map(int, lines[1].split()))\n\n# Print "i j" using a hash map in O(N)\nseen = {}\nfor i, x in enumerate(nums):\n    if target - x in seen:\n        print(f"{seen[target - x]} {i}")\n        break\n    seen[x] = i\n`,
      node22: `const lines = readInput().trim().split(/\\r?\\n/);\nconst target = Number(lines[0]);\nconst nums = lines[1].trim().split(/\\s+/).map(Number);\n\nconst seen = new Map();\nfor (let i = 0; i < nums.length; i++) {\n  const need = target - nums[i];\n  if (seen.has(need)) {\n    console.log(seen.get(need) + " " + i);\n    break;\n  }\n  seen.set(nums[i], i);\n}\n`,
    },
    solutionCode: {
      python312: `import sys\nlines = sys.stdin.read().strip().splitlines()\ntarget = int(lines[0])\nnums = list(map(int, lines[1].split()))\nseen = {}\nfor i, x in enumerate(nums):\n    if target - x in seen:\n        print(f"{seen[target - x]} {i}")\n        break\n    seen[x] = i`,
      node22: `const lines = readInput().trim().split(/\\r?\\n/);\nconst target = Number(lines[0]);\nconst nums = lines[1].trim().split(/\\s+/).map(Number);\nconst seen = new Map();\nfor (let i = 0; i < nums.length; i++) {\n  const need = target - nums[i];\n  if (seen.has(need)) { console.log(seen.get(need) + " " + i); break; }\n  seen.set(nums[i], i);\n}`,
    },
    complexityAnalysis: "Time O(N) average via hash map lookup; Space O(N).",
    hints: ["Store each seen number's index in a dictionary/Map as you iterate once."],
    tags: ["Hashing", "Arrays", "Interview Classic"],
    sortOrder: 1,
    testCases: [
      { inputPayload: "9\n2 7 11 15", expectedStdout: "0 1", description: "Basic pair at start", isHidden: false },
      { inputPayload: "6\n3 2 4", expectedStdout: "1 2", description: "Non-adjacent pair", isHidden: false },
      { inputPayload: "10\n5 3 2 5", expectedStdout: "0 3", description: "Duplicate value handling", isHidden: true },
    ],
  },
  {
    slug: "valid-parentheses-stack",
    title: "Valid Parentheses",
    category: "dsa",
    dsaTopicSlug: "stacks",
    difficulty: "easy",
    problemStatement:
      "Given a string of brackets (), [], {} on stdin, print VALID if every bracket opens and closes in proper order, or INVALID otherwise.",
    inputFormat: "Single line bracket string",
    outputFormat: "VALID or INVALID",
    constraintsText: "1 <= len(s) <= 10^4",
    examples: [
      { input: "({[]})", output: "VALID" },
      { input: "([)]", output: "INVALID" },
    ],
    starterCode: {
      python312: `import sys\ns = sys.stdin.read().strip()\npairs = {")": "(", "]": "[", "}": "{"}\nst = []\nok = True\nfor ch in s:\n    if ch in "([{":\n        st.append(ch)\n    elif not st or st.pop() != pairs.get(ch):\n        ok = False\n        break\nprint("VALID" if ok and not st else "INVALID")\n`,
      node22: `const s = readInput().trim();\nconst pairs = { ")": "(", "]": "[", "}": "{" };\nconst st = [];\nlet ok = true;\nfor (const ch of s) {\n  if (ch === "(" || ch === "[" || ch === "{") st.push(ch);\n  else if (st.length === 0 || st.pop() !== pairs[ch]) { ok = false; break; }\n}\nconsole.log(ok && st.length === 0 ? "VALID" : "INVALID");\n`,
    },
    solutionCode: {
      python312: `import sys\ns = sys.stdin.read().strip()\npairs = {")": "(", "]": "[", "}": "{"}\nst = []\nok = True\nfor ch in s:\n    if ch in "([{": st.append(ch)\n    elif not st or st.pop() != pairs.get(ch): ok = False; break\nprint("VALID" if ok and not st else "INVALID")`,
      node22: `const s = readInput().trim();\nconst pairs = { ")": "(", "]": "[", "}": "{" };\nconst st = [];\nlet ok = true;\nfor (const ch of s) {\n  if ("([{".includes(ch)) st.push(ch);\n  else if (!st.length || st.pop() !== pairs[ch]) { ok = false; break; }\n}\nconsole.log(ok && !st.length ? "VALID" : "INVALID");`,
    },
    complexityAnalysis: "Time O(N), Space O(N) stack depth.",
    hints: ["Push opening brackets onto a stack and verify every closing bracket matches stack top."],
    tags: ["Stacks", "Strings"],
    sortOrder: 2,
    testCases: [
      { inputPayload: "({[]})", expectedStdout: "VALID", description: "Nested valid brackets", isHidden: false },
      { inputPayload: "([)]", expectedStdout: "INVALID", description: "Crossed mismatch", isHidden: false },
      { inputPayload: "((((", expectedStdout: "INVALID", description: "Unclosed opening brackets", isHidden: true },
    ],
  },
  {
    slug: "binary-search-target",
    title: "Binary Search Target Index",
    category: "dsa",
    dsaTopicSlug: "searching",
    difficulty: "easy",
    problemStatement:
      "Line 1 gives target integer; Line 2 gives sorted ascending integers. Print the 0-based index of target or -1 if absent.",
    inputFormat: "Line 1: target\nLine 2: sorted space-separated ints",
    outputFormat: "Index integer or -1",
    constraintsText: "1 <= len(nums) <= 10^5, Time target O(log N)",
    examples: [{ input: "8\n1 3 5 8 12", output: "3" }],
    starterCode: {
      python312: `import sys\nlines = sys.stdin.read().strip().splitlines()\ntarget = int(lines[0])\narr = list(map(int, lines[1].split()))\nlo, hi, ans = 0, len(arr) - 1, -1\nwhile lo <= hi:\n    mid = (lo + hi) // 2\n    if arr[mid] == target:\n        ans = mid\n        break\n    if arr[mid] < target: lo = mid + 1\n    else: hi = mid - 1\nprint(ans)\n`,
      node22: `const lines = readInput().trim().split(/\\r?\\n/);\nconst target = Number(lines[0]);\nconst arr = lines[1].trim().split(/\\s+/).map(Number);\nlet lo = 0, hi = arr.length - 1, ans = -1;\nwhile (lo <= hi) {\n  const mid = (lo + hi) >> 1;\n  if (arr[mid] === target) { ans = mid; break; }\n  if (arr[mid] < target) lo = mid + 1;\n  else hi = mid - 1;\n}\nconsole.log(ans);\n`,
    },
    solutionCode: {
      python312: `import sys\nlines = sys.stdin.read().strip().splitlines()\ntarget = int(lines[0])\narr = list(map(int, lines[1].split()))\nlo, hi, ans = 0, len(arr) - 1, -1\nwhile lo <= hi:\n    mid = (lo + hi) // 2\n    if arr[mid] == target: ans = mid; break\n    if arr[mid] < target: lo = mid + 1\n    else: hi = mid - 1\nprint(ans)`,
      node22: `const lines = readInput().trim().split(/\\r?\\n/);\nconst target = Number(lines[0]);\nconst arr = lines[1].trim().split(/\\s+/).map(Number);\nlet lo = 0, hi = arr.length - 1, ans = -1;\nwhile (lo <= hi) {\n  const mid = (lo + hi) >> 1;\n  if (arr[mid] === target) { ans = mid; break; }\n  if (arr[mid] < target) lo = mid + 1; else hi = mid - 1;\n}\nconsole.log(ans);`,
    },
    complexityAnalysis: "Time O(log N), Space O(1).",
    hints: ["Compare arr[mid] with target and discard the impossible half each iteration."],
    tags: ["Binary Search", "Divide & Conquer"],
    sortOrder: 3,
    testCases: [
      { inputPayload: "8\n1 3 5 8 12", expectedStdout: "3", description: "Found in upper half", isHidden: false },
      { inputPayload: "4\n1 3 5 8 12", expectedStdout: "-1", description: "Not found", isHidden: false },
      { inputPayload: "1\n1", expectedStdout: "0", description: "Single element match", isHidden: true },
    ],
  },
  {
    slug: "kadane-max-subarray",
    title: "Maximum Subarray Sum (Kadane)",
    category: "dsa",
    dsaTopicSlug: "arrays",
    difficulty: "medium",
    problemStatement:
      "Given space-separated integers (may include negatives) on stdin, find the contiguous subarray with the largest sum and print that maximum sum.",
    inputFormat: "Single line of space-separated integers",
    outputFormat: "Single integer max sum",
    constraintsText: "1 <= len(nums) <= 10^5",
    examples: [{ input: "-2 1 -3 4 -1 2 1 -5 4", output: "6", explanation: "[4, -1, 2, 1] sums to 6" }],
    starterCode: {
      python312: `import sys\nnums = list(map(int, sys.stdin.read().strip().split()))\ncur = best = nums[0]\nfor x in nums[1:]:\n    cur = max(x, cur + x)\n    best = max(best, cur)\nprint(best)\n`,
      node22: `const nums = readInput().trim().split(/\\s+/).map(Number);\nlet cur = nums[0], best = nums[0];\nfor (let i = 1; i < nums.length; i++) {\n  cur = Math.max(nums[i], cur + nums[i]);\n  best = Math.max(best, cur);\n}\nconsole.log(best);\n`,
    },
    solutionCode: {
      python312: `import sys\nnums = list(map(int, sys.stdin.read().strip().split()))\ncur = best = nums[0]\nfor x in nums[1:]:\n    cur = max(x, cur + x)\n    best = max(best, cur)\nprint(best)`,
      node22: `const nums = readInput().trim().split(/\\s+/).map(Number);\nlet cur = nums[0], best = nums[0];\nfor (let i = 1; i < nums.length; i++) { cur = Math.max(nums[i], cur + nums[i]); best = Math.max(best, cur); }\nconsole.log(best);`,
    },
    complexityAnalysis: "Time O(N), Space O(1).",
    hints: ["Either extend the previous subarray (cur + x) or restart fresh at x when cur becomes detrimental."],
    tags: ["Arrays", "Dynamic Programming", "Kadane"],
    sortOrder: 4,
    testCases: [
      { inputPayload: "-2 1 -3 4 -1 2 1 -5 4", expectedStdout: "6", description: "Mixed array", isHidden: false },
      { inputPayload: "-5 -2 -9", expectedStdout: "-2", description: "All negatives edge case", isHidden: true },
    ],
  },
  {
    slug: "climbing-stairs-dp",
    title: "Climbing Stairs Ways (DP)",
    category: "dsa",
    dsaTopicSlug: "dp",
    difficulty: "easy",
    problemStatement:
      "You are climbing a staircase taking n steps (1 or 2 steps at a time). Given integer n on stdin, print the distinct ways to reach the top.",
    inputFormat: "Single integer n (1 <= n <= 45)",
    outputFormat: "Single integer count of ways",
    constraintsText: "1 <= n <= 45",
    examples: [{ input: "5", output: "8" }],
    starterCode: {
      python312: `import sys\nn = int(sys.stdin.read().strip())\na, b = 1, 1\nfor _ in range(n - 1):\n    a, b = b, a + b\nprint(b)\n`,
      node22: `const n = Number(readInput().trim());\nlet a = 1, b = 1;\nfor (let i = 1; i < n; i++) { [a, b] = [b, a + b]; }\nconsole.log(b);\n`,
    },
    solutionCode: {
      python312: `import sys\nn = int(sys.stdin.read().strip())\na, b = 1, 1\nfor _ in range(n - 1): a, b = b, a + b\nprint(b)`,
      node22: `const n = Number(readInput().trim());\nlet a = 1, b = 1;\nfor (let i = 1; i < n; i++) { [a, b] = [b, a + b]; }\nconsole.log(b);`,
    },
    complexityAnalysis: "Time O(N), Space O(1).",
    hints: ["ways(n) = ways(n-1) + ways(n-2) with base ways(1)=1, ways(2)=2."],
    tags: ["Dynamic Programming", "Fibonacci"],
    sortOrder: 5,
    testCases: [
      { inputPayload: "3", expectedStdout: "3", description: "n=3", isHidden: false },
      { inputPayload: "5", expectedStdout: "8", description: "n=5", isHidden: false },
      { inputPayload: "10", expectedStdout: "89", description: "n=10", isHidden: true },
    ],
  },
  {
    slug: "coin-change-min",
    title: "Coin Change — Minimum Coins",
    category: "dsa",
    dsaTopicSlug: "dp",
    difficulty: "medium",
    problemStatement:
      "Line 1 gives target amount; Line 2 gives coin denominations. Print minimum coins needed to reach amount, or -1 if impossible.",
    inputFormat: "Line 1: amount\nLine 2: space-separated coin values",
    outputFormat: "Minimum coin count or -1",
    constraintsText: "0 <= amount <= 10^4",
    examples: [{ input: "11\n1 2 5", output: "3", explanation: "5 + 5 + 1 = 11" }],
    starterCode: {
      python312: `import sys\nlines = sys.stdin.read().strip().splitlines()\namount = int(lines[0])\ncoins = list(map(int, lines[1].split()))\ndp = [amount + 1] * (amount + 1)\ndp[0] = 0\nfor a in range(1, amount + 1):\n    for c in coins:\n        if c <= a:\n            dp[a] = min(dp[a], dp[a - c] + 1)\nprint(dp[amount] if dp[amount] <= amount else -1)\n`,
      node22: `const lines = readInput().trim().split(/\\r?\\n/);\nconst amount = Number(lines[0]);\nconst coins = lines[1].trim().split(/\\s+/).map(Number);\nconst dp = Array(amount + 1).fill(amount + 1);\ndp[0] = 0;\nfor (let a = 1; a <= amount; a++) {\n  for (const c of coins) if (c <= a) dp[a] = Math.min(dp[a], dp[a - c] + 1);\n}\nconsole.log(dp[amount] <= amount ? dp[amount] : -1);\n`,
    },
    solutionCode: {
      python312: `import sys\nlines = sys.stdin.read().strip().splitlines()\namount = int(lines[0])\ncoins = list(map(int, lines[1].split()))\ndp = [amount + 1] * (amount + 1)\ndp[0] = 0\nfor a in range(1, amount + 1):\n    for c in coins:\n        if c <= a: dp[a] = min(dp[a], dp[a - c] + 1)\nprint(dp[amount] if dp[amount] <= amount else -1)`,
      node22: `const lines = readInput().trim().split(/\\r?\\n/);\nconst amount = Number(lines[0]);\nconst coins = lines[1].trim().split(/\\s+/).map(Number);\nconst dp = Array(amount + 1).fill(amount + 1);\ndp[0] = 0;\nfor (let a = 1; a <= amount; a++) { for (const c of coins) if (c <= a) dp[a] = Math.min(dp[a], dp[a - c] + 1); }\nconsole.log(dp[amount] <= amount ? dp[amount] : -1);`,
    },
    complexityAnalysis: "Time O(amount * len(coins)), Space O(amount).",
    hints: ["Use bottom-up dp[0..amount] initialized to amount + 1."],
    tags: ["Dynamic Programming", "Interview Favorite"],
    sortOrder: 6,
    testCases: [
      { inputPayload: "11\n1 2 5", expectedStdout: "3", description: "Standard coin set", isHidden: false },
      { inputPayload: "3\n2", expectedStdout: "-1", description: "Impossible amount", isHidden: false },
      { inputPayload: "0\n1 2 5", expectedStdout: "0", description: "Zero amount base case", isHidden: true },
    ],
  },
  {
    slug: "valid-anagram-strings",
    title: "Valid Anagram & Frequency Count",
    category: "language",
    dsaTopicSlug: "strings",
    difficulty: "easy",
    problemStatement:
      "Given two lowercase words on separate lines, print YES if they are exact anagrams (same character frequencies) else NO.",
    inputFormat: "Line 1: string s\nLine 2: string t",
    outputFormat: "YES or NO",
    constraintsText: "1 <= len(s), len(t) <= 10^4",
    examples: [{ input: "listen\nsilent", output: "YES" }],
    starterCode: {
      python312: `import sys\nfrom collections import Counter\ns, t = sys.stdin.read().strip().splitlines()\nprint("YES" if Counter(s) == Counter(t) else "NO")\n`,
      node22: `const [s, t] = readInput().trim().split(/\\r?\\n/);\nconst norm = (x) => x.split("").sort().join("");\nconsole.log(norm(s) === norm(t) ? "YES" : "NO");\n`,
    },
    solutionCode: {
      python312: `import sys\nfrom collections import Counter\ns, t = sys.stdin.read().strip().splitlines()\nprint("YES" if Counter(s) == Counter(t) else "NO")`,
      node22: `const [s, t] = readInput().trim().split(/\\r?\\n/);\nconst norm = (x) => x.split("").sort().join("");\nconsole.log(norm(s) === norm(t) ? "YES" : "NO");`,
    },
    complexityAnalysis: "Time O(N) with frequency map (or O(N log N) sorting).",
    hints: ["Count character occurrences or check length mismatch first in O(1)."],
    tags: ["Strings", "Hashing"],
    sortOrder: 7,
    testCases: [
      { inputPayload: "listen\nsilent", expectedStdout: "YES", description: "Exact anagram", isHidden: false },
      { inputPayload: "rat\ncar", expectedStdout: "NO", description: "Non-anagram", isHidden: true },
    ],
  },
  {
    slug: "debug-off-by-one-sum",
    title: "Debug Off-by-One Even Filter",
    category: "debugging",
    dsaTopicSlug: "arrays",
    difficulty: "easy",
    problemStatement:
      "The starter code skips the last element or prints wrong even sum. Fix the bug so it prints the sum of all EVEN integers in stdin.",
    inputFormat: "Space-separated integers",
    outputFormat: "Single integer even sum",
    constraintsText: "1 <= len(nums) <= 10^4",
    examples: [{ input: "1 2 3 4 6", output: "12" }],
    starterCode: {
      python312: `import sys\nnums = list(map(int, sys.stdin.read().strip().split()))\n# BUGGY: skips last item & checks odd instead of even\ntotal = 0\nfor i in range(len(nums) - 1):\n    if nums[i] % 2 == 1:\n        total += nums[i]\nprint(total)\n`,
      node22: `const nums = readInput().trim().split(/\\s+/).map(Number);\n// BUGGY: skips last item & checks odd instead of even\nlet total = 0;\nfor (let i = 0; i < nums.length - 1; i++) {\n  if (nums[i] % 2 === 1) total += nums[i];\n}\nconsole.log(total);\n`,
    },
    solutionCode: {
      python312: `import sys\nnums = list(map(int, sys.stdin.read().strip().split()))\nprint(sum(x for x in nums if x % 2 == 0))`,
      node22: `const nums = readInput().trim().split(/\\s+/).map(Number);\nconsole.log(nums.filter((x) => x % 2 === 0).reduce((a, b) => a + b, 0));`,
    },
    complexityAnalysis: "Time O(N), Space O(N) parsed list.",
    hints: ["Check loop upper bound and modulo `== 0` condition."],
    tags: ["Debugging", "Loops"],
    sortOrder: 8,
    testCases: [
      { inputPayload: "1 2 3 4 6", expectedStdout: "12", description: "Even at tail included", isHidden: false },
      { inputPayload: "2 8 10", expectedStdout: "20", description: "All even numbers", isHidden: true },
    ],
  },
];
