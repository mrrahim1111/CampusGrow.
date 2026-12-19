import type { ExtraCourseSeed } from "./extra-courses";

function q(
  id: string,
  prompt: string,
  options: [string, string, string, string],
  correctIndex: 0 | 1 | 2 | 3,
  explanation: string,
) {
  const keys = ["a", "b", "c", "d"] as const;
  return {
    id,
    prompt,
    options: options.map((label, idx) => ({ key: keys[idx]!, label })),
    correctOptionKey: keys[correctIndex]!,
    explanation,
  };
}

export const SHARED_CSE_COURSES_PART_2: ExtraCourseSeed[] = [
  {
    trackSlug: "systems-and-hardware",
    trackTitle: "Systems, Hardware, Robotics & Emerging Tech",
    trackDescription:
      "Low-level C/C++/Rust systems, OS, compilers, IoT, robotics, VLSI, graphics/XR, blockchain, and quantum computing.",
    trackOrder: 4,
    course: {
      slug: "robotics-kinematics-and-ros2",
      title: "Robotics Kinematics, Control Loops & ROS2",
      description:
        "Implement PID feedback control, coordinate frame transforms (TF2), ROS2 pub/sub nodes, and sensor fusion.",
      difficulty: "advanced",
      estimatedMinutes: 130,
      sortOrder: 3,
      objectives: [
        "Tune proportional-integral-derivative (PID) controllers cleanly.",
        "Represent 3D pose frames and publish deterministic ROS2 topics.",
      ],
      skillsCovered: ["robotics-control", "c-cpp", "python"],
      technologies: ["ROS2", "C++", "Python", "TF2"],
      prerequisites: ["python-programming", "embedded-c-and-rtos"],
      subCourses: [
        {
          slug: "control-and-ros2-nodes",
          title: "Feedback Control & ROS2 Autonomy",
          description: "Control theory, frames, and SLAM pipelines.",
          sortOrder: 1,
          modules: [
            {
              slug: "pid-and-ros2-module",
              title: "PID Control & ROS2 Topics",
              sortOrder: 1,
              topics: [
                {
                  slug: "pid-feedback-loops",
                  title: "PID Feedback Control & Anti-Windup",
                  description: "Stabilizing actuators without integral windup or oscillation.",
                  sortOrder: 1,
                  lesson: {
                    slug: "robotics-pid-control",
                    title: "PID Control Loops & Integral Anti-Windup",
                    sortOrder: 1,
                    resources: [
                      {
                        kind: "docs",
                        title: "ROS2 Documentation — Concepts & Nodes",
                        url: "https://docs.ros.org/en/jazzy/Concepts.html",
                      },
                    ],
                    content: {
                      whatItIs:
                        "A PID controller computes actuator effort from proportional error (`Kp * e`), accumulated error (`Ki * integral(e)`), and rate of change (`Kd * de/dt`).",
                      whyItExists:
                        "Open-loop motor commands fail whenever battery voltage, friction, or payload weight shifts.",
                      analogy:
                        "Driving into a parking spot: P brakes proportionally to distance, D dampens speed so you don't overshoot, and I corrects steady slope creep.",
                      howItIsUsed:
                        "Run PID loops at fixed timer intervals (`dt`), clamp integral terms when actuators saturate (anti-windup), and bridge sensor readings over ROS2 QoS-matched topics.",
                      productionContext:
                        "Without derivative filtering or anti-windup clamping, actuator saturation causes severe overshoot and physical safety hazards.",
                      learningObjectives: [
                        "Explain P, I, and D gain effects on rise time and overshoot.",
                        "Prevent integral windup during actuator saturation.",
                      ],
                      commonMistakes: [
                        "Updating PID with variable unmeasured `dt` timing.",
                        "Allowing the integral accumulator to grow unbounded when motors hit 100%.",
                      ],
                      bestPractices: [
                        "Enforce deterministic loop timing and actuator output clamping.",
                        "Always include hardware e-stop / watchdog timeouts.",
                      ],
                      keyTakeaways: [
                        "PID stabilizes real-world dynamic systems despite external disturbances.",
                        "Watchdogs and output clamping keep physical robots safe.",
                      ],
                      practiceExercises: [
                        "Add output clamping (`[-1.0, 1.0]`) and conditional integration anti-windup to a PID step.",
                      ],
                      relatedTopics: ["Embedded Static Buffers & Interrupts", "Matrix Transforms"],
                      estimatedMinutes: 25,
                      codeExamples: [
                        {
                          language: "python",
                          title: "Clamped PID Step with Anti-Windup",
                          code: `def pid_step(err, prev_err, integral, dt, kp, ki, kd):\n    deriv = (err - prev_err) / dt\n    raw = kp * err + ki * integral + kd * deriv\n    out = max(-1.0, min(1.0, raw))\n    if raw == out:\n        integral += err * dt\n    return out, integral`,
                        },
                      ],
                      knowledgeCheck: [
                        q("q1", "Which PID term eliminates steady-state offset under constant load?", ["Integral (I)", "Derivative (D)", "Frame rate", "Compiler flag"], 0, "The integral term accumulates persistent small errors."),
                        q("q2", "What is integral windup?", ["Unbounded integral accumulation while actuators are already saturated", "Fast CPU boost", "Packet loss in DNS", "Static buffer overflow"], 0, "Anti-windup stops integrating when output hits limits."),
                        q("q3", "Which term dampens rapid oscillation and reduces overshoot?", ["Derivative (D)", "Base URL", "Schema key", "Hash collision"], 0, "D reacts to error velocity."),
                        q("q4", "Why enforce fixed `dt` in control loops?", ["Integral and derivative terms scale with elapsed time", "To color buttons green", "To avoid Git branches", "To speed up HTML"], 0, "Consistent `dt` keeps gain behavior predictable."),
                        q("q5", "What safeguards a robot if the ROS2 planner node crashes mid-motion?", ["Motor watchdog timeout that zeroes velocity commands", "Infinite retry loop", "Increasing Kp", "Removing logs"], 0, "Hardware/firmware watchdogs halt actuators if heartbeats stop."),
                      ],
                    },
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  {
    trackSlug: "systems-and-hardware",
    trackTitle: "Systems, Hardware, Robotics & Emerging Tech",
    trackDescription:
      "Low-level C/C++/Rust systems, OS, compilers, IoT, robotics, VLSI, graphics/XR, blockchain, and quantum computing.",
    trackOrder: 4,
    course: {
      slug: "vlsi-rtl-and-hardware-design",
      title: "VLSI, SystemVerilog RTL & Hardware Verification",
      description:
        "Design synchronous finite-state machines, avoid latch inference, verify setup/hold timing, and write SystemVerilog testbenches.",
      difficulty: "advanced",
      estimatedMinutes: 135,
      sortOrder: 4,
      objectives: [
        "Distinguish blocking (`=`) vs non-blocking (`<=`) assignments in Verilog/SystemVerilog.",
        "Prevent unintended combinational latches and clock-domain metastability.",
      ],
      skillsCovered: ["vlsi-rtl", "c-cpp"],
      technologies: ["SystemVerilog", "Verilog", "FPGA", "UVM"],
      prerequisites: ["data-structures-and-algorithms"],
      subCourses: [
        {
          slug: "synchronous-rtl-design",
          title: "Synchronous RTL & Timing",
          description: "Flip-flops, FSMs, and self-checking testbenches.",
          sortOrder: 1,
          modules: [
            {
              slug: "rtl-fsm-and-timing",
              title: "Non-Blocking Assignments & Timing Closure",
              sortOrder: 1,
              topics: [
                {
                  slug: "blocking-vs-nonblocking-rtl",
                  title: "Blocking vs Non-Blocking RTL & Latch Prevention",
                  description: "Model flip-flops accurately in simulation and synthesis.",
                  sortOrder: 1,
                  lesson: {
                    slug: "vlsi-rtl-assignments",
                    title: "SystemVerilog RTL: Blocking vs Non-Blocking & Timing",
                    sortOrder: 1,
                    resources: [
                      {
                        kind: "docs",
                        title: "Verification Academy — RTL Design Foundations",
                        url: "https://verificationacademy.com/",
                      },
                    ],
                    content: {
                      whatItIs:
                        "In SystemVerilog, sequential `always_ff` blocks use non-blocking (`<=`) assignments to update flip-flops simultaneously on clock edges, while `always_comb` combinational blocks use blocking (`=`) assignments.",
                      whyItExists:
                        "Using blocking `=` inside clocked flip-flop chains creates race conditions between simulator evaluation order and physical silicon gates.",
                      analogy:
                        "Non-blocking `<=` works like everyone taking their next step together on the conductor's baton beat (`posedge clk`), rather than bumping into the person ahead.",
                      howItIsUsed:
                        "Assign default values at the top of `always_comb` to avoid inferred latches, synchronize async inputs through 2-flop CDC synchronizers, and verify setup/hold slack in Static Timing Analysis.",
                      productionContext:
                        "Missing an `else` branch in combinational logic infers unintended transparent latches that break FPGA/ASIC timing closure.",
                      learningObjectives: [
                        "Use `<=` in `always_ff` and `=` in `always_comb` consistently.",
                        "Eliminate inferred latches and CDC metastability.",
                      ],
                      commonMistakes: [
                        "Mixing `=` and `<=` in the same `always_ff` block.",
                        "Leaving outputs unassigned in some `if/case` paths inside `always_comb`.",
                      ],
                      bestPractices: [
                        "Use SystemVerilog `always_ff`, `always_comb`, and assertions (`assert property`).",
                        "Pass signals across clock domains using 2-FF synchronizers or async FIFOs.",
                      ],
                      keyTakeaways: [
                        "`<=` for sequential flip-flops; `=` for combinational logic.",
                        "Two-flop synchronizers mitigate metastability across unrelated clocks.",
                      ],
                      practiceExercises: [
                        "Write a synchronous resettable 4-bit counter module and self-checking testbench.",
                      ],
                      relatedTopics: ["Embedded Static Buffers & Interrupts", "OS Memory & Concurrency"],
                      estimatedMinutes: 30,
                      codeExamples: [
                        {
                          language: "systemverilog",
                          title: "Synchronous Counter in SystemVerilog",
                          code: `module counter4 (\n  input  logic clk, rst_n,\n  output logic [3:0] count\n);\n  always_ff @(posedge clk or negedge rst_n) begin\n    if (!rst_n) count <= 4'd0;\n    else        count <= count + 4'd1;\n  end\nendmodule`,
                        },
                      ],
                      knowledgeCheck: [
                        q("q1", "Which assignment operator belongs inside sequential `always_ff` blocks?", ["Non-blocking (`<=`)", "Blocking (`=`)", "String concat", "Pointer deref"], 0, "Non-blocking schedules flip-flop updates cleanly at clock edges."),
                        q("q2", "What hardware defect happens if an `always_comb` branch forgets to assign an output?", ["An unintended transparent latch is inferred", "Clock frequency doubles", "DRAM clears", "Tests auto-pass"], 0, "Holding previous state without clock infers a latch."),
                        q("q3", "How do designers pass a 1-bit control flag across asynchronous clock domains?", ["A two-flip-flop synchronizer", "Direct wire without clocking", "String JSON", "CSS media query"], 0, "2-FF synchronizers exponentially reduce metastability failure."),
                        q("q4", "What does Static Timing Analysis (STA) check across all paths?", ["Setup and hold timing constraints", "CSS contrast", "HTTP status codes", "Git commits"], 0, "STA proves signals arrive cleanly within clock setup/hold windows."),
                        q("q5", "Why use SystemVerilog `always_ff` over plain Verilog `always`?", ["Compiler/linter enforces flip-flop synthesis intent", "To disable clocks", "To skip reset", "To run in browsers"], 0, "`always_ff` catches accidental combinational latch mistakes early."),
                      ],
                    },
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  {
    trackSlug: "systems-and-hardware",
    trackTitle: "Systems, Hardware, Robotics & Emerging Tech",
    trackDescription:
      "Low-level C/C++/Rust systems, OS, compilers, IoT, robotics, VLSI, graphics/XR, blockchain, and quantum computing.",
    trackOrder: 4,
    course: {
      slug: "graphics-shaders-and-game-engines",
      title: "3D Graphics, GLSL Shaders & Game Engine Loops",
      description:
        "Master fixed-timestep physics loops, 3D matrix transforms (Model-View-Projection), PBR fragment shaders, and OpenXR frame pacing.",
      difficulty: "intermediate",
      estimatedMinutes: 125,
      sortOrder: 5,
      objectives: [
        "Decouple fixed physics ticks from variable display frame rates.",
        "Trace vertices through Model, View, and Projection coordinate spaces.",
      ],
      skillsCovered: ["game-graphics", "c-cpp"],
      technologies: ["GLSL", "WebGL", "C++", "OpenXR"],
      prerequisites: ["data-structures-and-algorithms"],
      subCourses: [
        {
          slug: "real-time-rendering-loop",
          title: "Engine Architecture & Shaders",
          description: "MVP transforms, shaders, and deterministic simulation.",
          sortOrder: 1,
          modules: [
            {
              slug: "game-loop-and-shaders",
              title: "Fixed Timestep Loops & GPU Shaders",
              sortOrder: 1,
              topics: [
                {
                  slug: "fixed-timestep-physics-loop",
                  title: "Fixed-Timestep Simulation & Frame Interpolation",
                  description: "Why variable `deltaTime` physics breaks jumps and collisions.",
                  sortOrder: 1,
                  lesson: {
                    slug: "graphics-fixed-timestep-loop",
                    title: "Fixed-Timestep Physics & Shader Pipelines",
                    sortOrder: 1,
                    resources: [
                      {
                        kind: "docs",
                        title: "Khronos OpenGL / GLSL Reference",
                        url: "https://www.khronos.org/opengl/wiki/Core_Language_(GLSL)",
                      },
                    ],
                    content: {
                      whatItIs:
                        "A fixed-timestep engine loop accumulates elapsed wall-clock time (`dt`) and steps physics in constant chunks (`FIXED_DT = 1/60s`) while rendering interpolated poses at monitor or headset refresh rates.",
                      whyItExists:
                        "If jump heights or collisions depend directly on frame rate, players at 144 FPS behave differently from players at 30 FPS and fast objects tunnel through walls.",
                      analogy:
                        "Fixed-timestep simulation is a metronome keeping strict time in the physics room while a camera snaps smooth photos in between beats.",
                      howItIsUsed:
                        "Clamp huge frame spikes (`min(frameDt, 0.25)`), drain the accumulator in fixed `1/60s` steps, transform vertices via `projection * view * model * vec4(pos, 1.0)`, and maintain sub-11ms frame times in VR/OpenXR to prevent motion sickness.",
                      productionContext:
                        "Dropping frames in AR/VR Spatial Computing breaks stereopsis comfort; GPU draw-call batching and shader simplicity keep latencies predictable.",
                      learningObjectives: [
                        "Implement an accumulator-driven fixed physics loop.",
                        "Explain Model-View-Projection vertex transformation.",
                      ],
                      commonMistakes: [
                        "Multiplying nonlinear velocity/gravity updates by raw variable `frameDt`.",
                        "Forgetting to clamp `frameDt` after window pause (spiral of death).",
                      ],
                      bestPractices: [
                        "Separate deterministic simulation step from GPU interpolation.",
                        "Profile GPU vs CPU bottlenecks per frame budget (16.6ms @ 60Hz, 11.1ms @ 90Hz VR).",
                      ],
                      keyTakeaways: [
                        "Constant `FIXED_DT` guarantees deterministic physics and multiplayer replay parity.",
                        "Model -> View -> Projection transforms local meshes into screen clip space.",
                      ],
                      practiceExercises: [
                        "Implement an accumulator loop with frame-spike clamping in TypeScript or C++.",
                      ],
                      relatedTopics: ["PID Control Loops", "Virtual Memory & Deadlocks"],
                      estimatedMinutes: 25,
                      codeExamples: [
                        {
                          language: "typescript",
                          title: "Fixed-Timestep Accumulator Loop",
                          code: `const FIXED_DT = 1 / 60;\nlet accumulator = 0;\n\nexport function tickEngine(rawFrameDt: number, stepPhysics: (dt: number) => void) {\n  accumulator += Math.min(rawFrameDt, 0.25);\n  while (accumulator >= FIXED_DT) {\n    stepPhysics(FIXED_DT);\n    accumulator -= FIXED_DT;\n  }\n  return accumulator / FIXED_DT; // interpolation alpha\n}`,
                        },
                      ],
                      knowledgeCheck: [
                        q("q1", "Why decouple physics updates from variable display FPS?", ["Determinism and stable collision resolution across frame rates", "To increase CSS width", "To disable GPU culling", "To randomize gravity"], 0, "Fixed steps prevent tunneling and frame-rate-dependent gameplay."),
                        q("q2", "What prevents the 'spiral of death' if a window resumes after a 5-second pause?", ["Clamping incoming `frameDt` before adding to accumulator", "Removing locks", "Setting dt = 0 forever", "Dropping depth buffer"], 0, "Clamping caps catch-up physics ticks per frame."),
                        q("q3", "In GLSL, what matrix order maps object-local vertices to clip space?", ["projection * view * model * pos", "model * pos * view", "view + model", "pos / projection"], 0, "Model transforms to world, View to camera, Projection to clip space."),
                        q("q4", "What frame budget is required for smooth 90Hz VR headsets?", ["~11.1 milliseconds per frame", "100 milliseconds", "500 milliseconds", "1 second"], 0, "1000ms / 90 ≈ 11.1ms."),
                        q("q5", "Which shader stage outputs the final pixel color?", ["Fragment shader", "Vertex shader", "SQL planner", "DNS resolver"], 0, "Fragment shaders compute per-pixel shading."),
                      ],
                    },
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  {
    trackSlug: "systems-and-hardware",
    trackTitle: "Systems, Hardware, Robotics & Emerging Tech",
    trackDescription:
      "Low-level C/C++/Rust systems, OS, compilers, IoT, robotics, VLSI, graphics/XR, blockchain, and quantum computing.",
    trackOrder: 4,
    course: {
      slug: "blockchain-cryptography-and-web3",
      title: "Blockchain Cryptography & Smart Contract Security",
      description:
        "Understand hash pointers, Merkle proofs, ECDSA signatures, EVM state, and preventing reentrancy attacks in smart contracts.",
      difficulty: "advanced",
      estimatedMinutes: 120,
      sortOrder: 6,
      objectives: [
        "Verify Merkle inclusion proofs and cryptographic signatures.",
        "Prevent reentrancy and integer/access-control flaws in contracts.",
      ],
      skillsCovered: ["blockchain-web3", "app-security"],
      technologies: ["Solidity", "Foundry", "EVM", "Merkle Trees"],
      prerequisites: ["data-structures-and-algorithms", "cybersecurity-and-network-defense"],
      subCourses: [
        {
          slug: "smart-contract-security-core",
          title: "Cryptographic Proofs & Safe Contracts",
          description: "Merkle trees, CEI pattern, and invariant testing.",
          sortOrder: 1,
          modules: [
            {
              slug: "cei-and-reentrancy",
              title: "Checks-Effects-Interactions & Merkle Verification",
              sortOrder: 1,
              topics: [
                {
                  slug: "reentrancy-and-cei-pattern",
                  title: "Preventing Reentrancy via Checks-Effects-Interactions",
                  description: "Why state updates must precede external calls on shared ledgers.",
                  sortOrder: 1,
                  lesson: {
                    slug: "web3-reentrancy-cei",
                    title: "Smart Contract Security: Checks-Effects-Interactions",
                    sortOrder: 1,
                    resources: [
                      {
                        kind: "docs",
                        title: "Solidity Official Docs — Security Considerations",
                        url: "https://docs.soliditylang.org/en/latest/security-considerations.html",
                      },
                    ],
                    content: {
                      whatItIs:
                        "Checks-Effects-Interactions (CEI) orders contract functions to (1) validate preconditions, (2) mutate contract balances/state, and only last (3) make external calls.",
                      whyItExists:
                        "An external call hands control flow to untrusted recipient code, which can re-enter `withdraw()` before balances are decremented and drain funds.",
                      analogy:
                        "Always deduct the withdrawal amount from the ledger *before* handing cash through the window.",
                      howItIsUsed:
                        "Follow CEI strictly, pair critical functions with a `nonReentrant` mutex guard, and verify invariants with Foundry fuzz/invariant tests before any deployment.",
                      productionContext:
                        "Once deployed to an immutable public chain, contract bugs cannot simply be patched unless upgrade/pause controls were audited upfront.",
                      learningObjectives: [
                        "Spot vulnerable interaction-before-effect code.",
                        "Apply CEI + ReentrancyGuard cleanly.",
                      ],
                      commonMistakes: [
                        "Zeroing `balances[msg.sender] = 0` after transferring ETH.",
                        "Using `tx.origin` instead of `msg.sender` for authorization.",
                      ],
                      bestPractices: [
                        "Apply Checks -> Effects -> Interactions universally.",
                        "Write adversarial reentrancy test contracts in Foundry.",
                      ],
                      keyTakeaways: [
                        "Update balances before external calls.",
                        "Never authorize sensitive actions via `tx.origin`.",
                      ],
                      practiceExercises: [
                        "Reorder a vulnerable `withdraw()` snippet into CEI order with `msg.sender` checks.",
                      ],
                      relatedTopics: ["STRIDE Threat Modeling", "SQL Indexing & Transactions"],
                      estimatedMinutes: 25,
                      codeExamples: [
                        {
                          language: "solidity",
                          title: "CEI-Safe Withdraw Pattern",
                          code: `function withdraw() external nonReentrant {\n  uint256 amount = balances[msg.sender];\n  require(amount > 0, "Empty balance"); // 1. Check\n  balances[msg.sender] = 0;               // 2. Effect\n  (bool ok, ) = msg.sender.call{value: amount}(""); // 3. Interaction\n  require(ok, "Transfer failed");\n}`,
                        },
                      ],
                      knowledgeCheck: [
                        q("q1", "What is the correct execution order in the CEI pattern?", ["Checks -> Effects -> Interactions", "Interactions -> Effects -> Checks", "Effects -> Interactions -> Checks", "Random order"], 0, "Validate first, update state second, call external code last."),
                        q("q2", "Why did classic DAO-style reentrancy succeed?", ["External ETH transfer happened before zeroing caller's balance", "Hashes collided", "Gas was free", "HTTPS expired"], 0, "The attacker re-entered while balance was still positive."),
                        q("q3", "Why avoid `tx.origin` for contract ownership checks?", ["Phishing contracts can forward a victim's `tx.origin`", "It costs too much RAM", "It disables Solidity", "It breaks CSS"], 0, "Use `msg.sender` for immediate caller verification."),
                        q("q4", "What data structure lets light clients prove block/tx inclusion in O(log n) hashes?", ["Merkle tree", "Linked list", "Bubble sort", "HTML table"], 0, "Merkle sibling paths verify inclusion in logarithmic size."),
                        q("q5", "What extra defense pairs well with CEI against cross-function reentrancy?", ["A `nonReentrant` mutex modifier", "Disabling tests", "Hardcoding passwords", "Ignoring return values"], 0, "Reentrancy locks block nested re-entry paths."),
                      ],
                    },
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  {
    trackSlug: "systems-and-hardware",
    trackTitle: "Systems, Hardware, Robotics & Emerging Tech",
    trackDescription:
      "Low-level C/C++/Rust systems, OS, compilers, IoT, robotics, VLSI, graphics/XR, blockchain, and quantum computing.",
    trackOrder: 4,
    course: {
      slug: "quantum-computing-fundamentals",
      title: "Quantum Computing, Circuits & Qiskit Simulation",
      description:
        "Learn qubits, superposition, Hadamard and CNOT entanglement circuits, measurement collapse, and Grover search intuition.",
      difficulty: "advanced",
      estimatedMinutes: 110,
      sortOrder: 7,
      objectives: [
        "Explain Bloch sphere amplitudes, superposition, and entanglement.",
        "Build and simulate a Bell-state circuit in Python/Qiskit.",
      ],
      skillsCovered: ["quantum-computing", "python"],
      technologies: ["Qiskit", "Python", "Linear Algebra"],
      prerequisites: ["python-programming", "data-structures-and-algorithms"],
      subCourses: [
        {
          slug: "quantum-circuits-core",
          title: "Qubits, Gates & Entanglement",
          description: "State vectors, gates, and Bell state measurement.",
          sortOrder: 1,
          modules: [
            {
              slug: "qubits-hadamard-cnot",
              title: "Hadamard Superposition & Bell Entanglement",
              sortOrder: 1,
              topics: [
                {
                  slug: "bell-state-quantum-circuits",
                  title: "Qubits, Hadamard Gates & Bell Entanglement",
                  description: "Constructing maximally entangled two-qubit states.",
                  sortOrder: 1,
                  lesson: {
                    slug: "quantum-bell-state-circuits",
                    title: "Quantum Circuits: Superposition & Bell States",
                    sortOrder: 1,
                    resources: [
                      {
                        kind: "docs",
                        title: "IBM Quantum Learning & Qiskit Documentation",
                        url: "https://learning.quantum.ibm.com/",
                      },
                    ],
                    content: {
                      whatItIs:
                        "A qubit state `|ψ⟩ = α|0⟩ + β|1⟩` holds complex probability amplitudes (`|α|² + |β|² = 1`); applying Hadamard (`H`) then `CNOT` turns `|00⟩` into the entangled Bell state `(|00⟩ + |11⟩)/√2`.",
                      whyItExists:
                        "Interference of quantum amplitudes unlocks exponential speedups for structured problems like Hamiltonian simulation, Shor factoring, and unstructured search (`O(√N)`).",
                      analogy:
                        "Entangled qubits behave like a pair of linked magic coins that always land matching (`00` or `11`) whenever measured, though each appears 50/50 alone.",
                      howItIsUsed:
                        "Express quantum algorithms as unitary gate sequences in Qiskit, run multi-shot statevector or noisy hardware simulations, and read empirical shot histograms.",
                      productionContext:
                        "Noisy Intermediate-Scale Quantum (NISQ) hardware experiences decoherence and gate errors—circuit depth must stay compact.",
                      learningObjectives: [
                        "Compute measurement probabilities from state-vector amplitudes.",
                        "Build a 2-qubit Bell circuit and interpret shot counts.",
                      ],
                      commonMistakes: [
                        "Confusing classical probabilistic mixtures with coherent superposition & phase.",
                        "Expecting deterministic single-shot readouts instead of sampling histograms.",
                      ],
                      bestPractices: [
                        "Test circuits on ideal statevector simulators before noisy runs.",
                        "Minimize two-qubit CNOT gate depth.",
                      ],
                      keyTakeaways: [
                        "Amplitudes can interfere constructively and destructively before measurement.",
                        "`H` + `CNOT` creates fundamental two-qubit entanglement.",
                      ],
                      practiceExercises: [
                        "Verify `(1/√2)² + (1/√2)² = 1` and predict Bell state shot outcomes.",
                      ],
                      relatedTopics: ["Applied ML Evaluation", "Systems Programming & Concurrency"],
                      estimatedMinutes: 25,
                      codeExamples: [
                        {
                          language: "python",
                          title: "Bell State Circuit in Qiskit",
                          code: `from qiskit import QuantumCircuit\n\nqc = QuantumCircuit(2, 2)\nqc.h(0)        # Superposition on qubit 0\nqc.cx(0, 1)    # Entangle qubit 0 -> qubit 1\nqc.measure([0, 1], [0, 1])`,
                        },
                      ],
                      knowledgeCheck: [
                        q("q1", "What condition must qubit amplitudes α and β satisfy?", ["|α|² + |β|² = 1", "α + β = 0 always", "α = 2", "β = ∞"], 0, "Squared magnitudes give total measurement probability 1."),
                        q("q2", "What gate maps `|0⟩` into equal superposition `(|0⟩ + |1⟩)/√2`?", ["Hadamard (H)", "NOT (X)", "Swap", "SQL"], 0, "Hadamard creates uniform superposition."),
                        q("q3", "What outcomes appear when measuring a `(|00⟩ + |11⟩)/√2` Bell state?", ["Only `00` and `11` (~50% each)", "Only `01`", "Only `10`", "Equal 25% of all 4"], 0, "Entanglement correlates both qubits identically."),
                        q("q4", "Why minimize CNOT depth on NISQ quantum devices?", ["Two-qubit gates introduce higher noise and decoherence risk", "To make CSS smaller", "To bypass Python", "To add latency"], 0, "Short circuits preserve coherence before noise dominates."),
                        q("q5", "What time complexity improvement does Grover's algorithm offer for unstructured search?", ["O(√N) vs classical O(N)", "O(N²)", "O(N!)", "No difference"], 0, "Amplitude amplification achieves quadratic speedup."),
                      ],
                    },
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  {
    trackSlug: "applied-engineering",
    trackTitle: "Applied Engineering, Design & Product",
    trackDescription:
      "Modern React/Next.js UI, UI/UX design systems & accessibility, QA, product architecture, and isolated execution.",
    trackOrder: 5,
    course: {
      slug: "uiux-design-systems-and-a11y",
      title: "UI/UX Design Systems & WCAG Accessibility",
      description:
        "Design semantic color/typography tokens, keyboard navigation, WCAG 2.2 AA contrast pairs, and screen-reader semantics.",
      difficulty: "beginner",
      estimatedMinutes: 90,
      sortOrder: 4,
      objectives: [
        "Build dual light/dark themes using centralized semantic CSS tokens.",
        "Ensure WCAG AA contrast, visible focus rings, and reduced-motion compliance.",
      ],
      skillsCovered: ["uiux-a11y", "react-nextjs"],
      technologies: ["CSS Variables", "WCAG 2.2", "ARIA", "Figma"],
      prerequisites: ["git-and-engineering-workflows"],
      subCourses: [
        {
          slug: "design-tokens-and-accessibility",
          title: "Tokens & Inclusive Interfaces",
          description: "Semantic theming, contrast math, and keyboard ergonomics.",
          sortOrder: 1,
          modules: [
            {
              slug: "tokens-and-wcag-module",
              title: "Semantic Tokens & Keyboard Accessibility",
              sortOrder: 1,
              topics: [
                {
                  slug: "semantic-tokens-and-wcag-contrast",
                  title: "Semantic Design Tokens & WCAG AA Accessibility",
                  description: "Why components should consume semantic tokens rather than raw hex values.",
                  sortOrder: 1,
                  lesson: {
                    slug: "uiux-tokens-and-wcag",
                    title: "Semantic Tokens, Reduced Motion & WCAG AA",
                    sortOrder: 1,
                    resources: [
                      {
                        kind: "docs",
                        title: "W3C WCAG 2.2 Contrast & Focus Guidelines",
                        url: "https://www.w3.org/WAI/WCAG22/quickref/",
                      },
                    ],
                    content: {
                      whatItIs:
                        "Design tokens map visual intent (`--cg-surface`, `--cg-text`, `--cg-primary`) to theme-specific palettes so light and dark themes remain independently legible.",
                      whyItExists:
                        "Simply inverting colors or hardcoding `bg-white` breaks dark mode readability and fails WCAG 4.5:1 text contrast.",
                      analogy:
                        "Semantic tokens work like sheet music roles ('lead melody') instead of instrument-specific valve numbers—both piano and violin play the right pitch cleanly.",
                      howItIsUsed:
                        "Define `:root` and `[data-theme='dark']` semantic tokens in `styles/tokens.css`, keep visible `:focus-visible` outlines, label icon-only buttons with `aria-label`, and disable long transitions under `@media (prefers-reduced-motion: reduce)`.",
                      productionContext:
                        "Screen-reader and keyboard testing guarantees every interactive flow remains usable across phones, laptops, and assistive hardware.",
                      learningObjectives: [
                        "Apply 4.5:1 normal-text WCAG AA contrast across both light and dark modes.",
                        "Use semantic `<button>` / `<a>` elements rather than clickable `<div>` tags.",
                      ],
                      commonMistakes: [
                        "Using clickable `<div onClick=...>` without keyboard support or role.",
                        "Removing focus outlines (`outline-none`) without a replacement focus indicator.",
                      ],
                      bestPractices: [
                        "Honor `prefers-reduced-motion: reduce` globally in CSS.",
                        "Test both `data-theme='light'` and `data-theme='dark'` at `390px` width.",
                      ],
                      keyTakeaways: [
                        "Semantic tokens keep dual themes intentional and maintainable.",
                        "Keyboard focus and semantic landmarks are foundational usability.",
                      ],
                      practiceExercises: [
                        "Audit a form card to ensure every `<input>` has a `<label>` and icon buttons have `aria-label`.",
                      ],
                      relatedTopics: ["Modern React & Next.js Component Boundaries", "Deterministic Unit Testing"],
                      estimatedMinutes: 20,
                      codeExamples: [
                        {
                          language: "css",
                          title: "Semantic Theme Token Contract",
                          code: `[data-theme="dark"] {\n  --cg-background: #101214;\n  --cg-surface: #191C1F;\n  --cg-text: #F0F3F1;\n  --cg-primary: #75C99A;\n}`,
                        },
                      ],
                      knowledgeCheck: [
                        q("q1", "What is the minimum WCAG AA contrast ratio for normal body text?", ["4.5:1", "1.2:1", "100:1", "2.0:1"], 0, "WCAG AA requires at least 4.5:1 for normal text and 3:1 for large text."),
                        q("q2", "Why use semantic tokens (`--cg-surface`) instead of hardcoded hex codes?", ["Components adapt cleanly across light and dark themes", "To break CSS", "To increase bundle size", "To block keyboards"], 0, "Centralized semantic variables guarantee consistent theme contrast."),
                        q("q3", "What media query disables continuous animations for motion-sensitive users?", ["prefers-reduced-motion: reduce", "max-width: 100px", "hover: none", "pointer: fine"], 0, "Honoring `prefers-reduced-motion` protects vestibular comfort."),
                        q("q4", "Which HTML element should trigger navigation to another route?", ["`<a href=...>` (or Next.js `<Link>`)", "`<div>`", "`<span>`", "`<p>`"], 0, "Links provide native keyboard, middle-click, and screen-reader navigation."),
                        q("q5", "Why must icon-only buttons include `aria-label`?", ["Screen readers cannot read pure SVG icons without an accessible name", "It speeds up SQL queries", "It compresses images", "It adds dropshadows"], 0, "Accessible names announce button purpose cleanly."),
                      ],
                    },
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  {
    trackSlug: "applied-engineering",
    trackTitle: "Applied Engineering, Design & Product",
    trackDescription:
      "Modern React/Next.js UI, UI/UX design systems & accessibility, QA, product architecture, and isolated execution.",
    trackOrder: 5,
    course: {
      slug: "product-engineering-and-architecture",
      title: "Technical Product Strategy, ADRs & System Tradeoffs",
      description:
        "Author Architecture Decision Records (ADRs), define measurable SLOs, align product roadmaps, and balance latency vs consistency tradeoffs.",
      difficulty: "intermediate",
      estimatedMinutes: 95,
      sortOrder: 5,
      objectives: [
        "Write concise Architecture Decision Records (Context, Decision, Consequences).",
        "Translate product goals into honest, measurable engineering milestones.",
      ],
      skillsCovered: ["product-architecture", "system-design"],
      technologies: ["ADRs", "C4 Diagrams", "SLOs", "Metrics"],
      prerequisites: ["http-and-backend-foundations"],
      subCourses: [
        {
          slug: "architecture-and-delivery",
          title: "Technical Decisions & Delivery",
          description: "ADRs, error budgets, and architecture boundaries.",
          sortOrder: 1,
          modules: [
            {
              slug: "adr-and-slo-module",
              title: "ADRs, Tradeoffs & Service Level Objectives",
              sortOrder: 1,
              topics: [
                {
                  slug: "adrs-and-system-tradeoffs",
                  title: "Writing ADRs & Defining Engineering SLOs",
                  description: "Document architectural tradeoffs clearly without hand-waving risks.",
                  sortOrder: 1,
                  lesson: {
                    slug: "product-adrs-and-slos",
                    title: "Architecture Decision Records (ADRs) & SLOs",
                    sortOrder: 1,
                    resources: [
                      {
                        kind: "docs",
                        title: "Google SRE Workbook — Implementing SLOs",
                        url: "https://sre.google/workbook/implementing-slos/",
                      },
                    ],
                    content: {
                      whatItIs:
                        "An Architecture Decision Record (ADR) captures a significant technical choice—its context, considered alternatives, decision, and known consequences—alongside measurable Service Level Objectives (SLOs).",
                      whyItExists:
                        "Months later, new engineers forget *why* a boundary or stack was chosen, leading to costly reversals or undocumented technical debt.",
                      analogy:
                        "An ADR is an aircraft flight plan filed before takeoff, while an SLO is the altitude and fuel reserve dashboard you fly by.",
                      howItIsUsed:
                        "Store numbered ADRs in `docs/decisions/` (like `0001-tech-stack.md`), define honest error budgets (`99.5%` API success over 28 days), and require measurable acceptance criteria before marking milestones done.",
                      productionContext:
                        "When error budgets burn fast during a release, Product and Engineering pause feature rollouts to stabilize reliability.",
                      learningObjectives: [
                        "Draft a 1-page ADR comparing two realistic alternatives.",
                        "Relate SLI (latency/availability) -> SLO (target) -> Error Budget.",
                      ],
                      commonMistakes: [
                        "Promising '100% uptime' without redundancy or cost planning.",
                        "Writing ambiguous specs that conflate UI appearance with backend truth.",
                      ],
                      bestPractices: [
                        "Keep ADRs immutable once accepted; supersede with a newer ADR when context shifts.",
                        "Pair product metrics with privacy boundaries and no fake telemetry.",
                      ],
                      keyTakeaways: [
                        "Every architecture choice has tradeoffs—document them explicitly.",
                        "Error budgets balance feature velocity with reliability.",
                      ],
                      practiceExercises: [
                        "Write a short ADR explaining why student code runs in isolated sandboxes instead of the Next.js server.",
                      ],
                      relatedTopics: ["Architecture Decisions & Verification", "System Design"],
                      estimatedMinutes: 25,
                      codeExamples: [
                        {
                          language: "markdown",
                          title: "Minimal ADR Template",
                          code: `# 0002: Isolated Code Execution Boundary\n## Context\nStudent code is untrusted input.\n## Decision\nExecute exclusively in E2B / remote sandbox adapters, returning 503 if unconfigured.\n## Consequences\nWeb process stays isolated; offline sandboxes degrade honestly.`,
                        },
                      ],
                      knowledgeCheck: [
                        q("q1", "What sections belong in a concise ADR?", ["Context, Decision, Consequences (and alternatives)", "Only hex colors", "Raw passwords", "Marketing slogans"], 0, "ADRs explain why a choice was made and what tradeoffs follow."),
                        q("q2", "What is the relationship between an SLI and an SLO?", ["An SLI measures a metric; an SLO sets the reliability target for it", "They are SQL tables", "They disable tests", "They replace authentication"], 0, "Indicator = measurement; Objective = target threshold."),
                        q("q3", "What happens when an error budget is exhausted?", ["Prioritize stability & bug fixes over risky launches", "Delete logs", "Ignore 500 errors", "Remove rate limits"], 0, "Error budgets align product speed with reliability."),
                        q("q4", "Why supersede old ADRs instead of silently rewriting history?", ["Preserves why earlier constraints led to past code decisions", "Saves disk bytes", "Disables TypeScript", "Skips migrations"], 0, "Historical context prevents repeating discarded approaches."),
                        q("q5", "Why distinguish generated UI states from verified backend completion?", ["Honest engineering prevents silent failures and misleading metrics", "For darker borders", "To slow down pages", "To remove Zod"], 0, "Truthful status builds user and system trust."),
                      ],
                    },
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  },
];
