export interface SeedCareerDomain {
  slug: string;
  name: string;
  description: string;
  sortOrder: number;
}

export interface SeedCareerRole {
  slug: string;
  title: string;
  domainSlug: string;
  family: string;
  summary: string;
  dayToDay: string;
  overview: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  estimatedWeeks: number;
  languages: string[];
  frameworks: string[];
  tools: string[];
  softSkills: string[];
  mathRequirements: string[];
  csPrerequisites: string[];
  industryApplications: string[];
  careerProgression: string[];
  relatedRoleSlugs: string[];
  coreSkillSlugs: string[];
  supportingSkillSlugs: string[];
  curriculumLevels?: Array<{
    levelNumber: 1 | 2 | 3 | 4 | 5;
    title: string;
    purpose: string;
    courseSlugs: Array<{ slug: string; rationale: string; isRequired?: boolean }>;
  }>;
}

export const CAREER_DOMAINS: SeedCareerDomain[] = [
  {
    slug: "software-engineering",
    name: "Software Engineering",
    description:
      "Design, build, test, and maintain web, mobile, backend, desktop, game, and distributed applications.",
    sortOrder: 1,
  },
  {
    slug: "ai-and-ml",
    name: "Artificial Intelligence and Machine Learning",
    description:
      "Build predictive models, neural architectures, LLM systems, NLP pipelines, and autonomous agents.",
    sortOrder: 2,
  },
  {
    slug: "data-science-and-analytics",
    name: "Data Science and Analytics",
    description:
      "Transform raw data into reliable pipelines, warehouses, analytical insights, and statistical models.",
    sortOrder: 3,
  },
  {
    slug: "cybersecurity",
    name: "Cybersecurity",
    description:
      "Defend applications, networks, cloud infrastructure, and identities against threats and vulnerabilities.",
    sortOrder: 4,
  },
  {
    slug: "cloud-and-devops",
    name: "Cloud Computing and DevOps",
    description:
      "Automate deployments, container orchestration, infrastructure-as-code, and site reliability.",
    sortOrder: 5,
  },
  {
    slug: "networking-and-systems",
    name: "Networking and Systems",
    description:
      "Architect and administer enterprise networks, operating systems, servers, and core IT infrastructure.",
    sortOrder: 6,
  },
  {
    slug: "hardware-embedded-iot",
    name: "Hardware, Embedded Systems and IoT",
    description:
      "Develop firmware, real-time embedded systems, silicon/VLSI designs, and connected IoT devices.",
    sortOrder: 7,
  },
  {
    slug: "product-architecture-management",
    name: "Product, Architecture and Engineering Management",
    description:
      "Lead technical strategy, product engineering, quality assurance, developer advocacy, and enterprise architecture.",
    sortOrder: 8,
  },
  {
    slug: "emerging-specialized-tech",
    name: "Emerging and Specialized Technology Roles",
    description:
      "Innovate across spatial computing, quantum engineering, FinTech, bioinformatics, and scientific computing.",
    sortOrder: 9,
  },
];

function slugify(title: string): string {
  return title
    .toLowerCase()
    .replace(/\./g, "dot")
    .replace(/\+\+/g, "pp")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function makeRole(
  title: string,
  domainSlug: string,
  family: string,
  overrides: Partial<SeedCareerRole> = {},
): SeedCareerRole {
  const slug = overrides.slug ?? slugify(title);
  return {
    slug,
    title,
    domainSlug,
    family,
    summary:
      overrides.summary ??
      `Specializes in ${title} engineering, delivering reliable systems and maintainable technical solutions.`,
    dayToDay:
      overrides.dayToDay ??
      `Designs, builds, tests, documents, and collaborates on ${title.toLowerCase()} workflows and production systems.`,
    overview:
      overrides.overview ??
      `${title} professionals apply computer science foundations, modern tooling, and engineering rigor in ${family}.`,
    difficulty: overrides.difficulty ?? "intermediate",
    estimatedWeeks: overrides.estimatedWeeks ?? 20,
    languages: overrides.languages ?? ["Python", "TypeScript", "SQL"],
    frameworks: overrides.frameworks ?? ["Git", "Linux"],
    tools: overrides.tools ?? ["Git", "Docker", "CI/CD"],
    softSkills: overrides.softSkills ?? [
      "Technical communication",
      "Problem decomposition",
      "Code review collaboration",
    ],
    mathRequirements: overrides.mathRequirements ?? [
      "Discrete mathematics",
      "Boolean logic",
    ],
    csPrerequisites: overrides.csPrerequisites ?? [
      "Data Structures & Algorithms",
      "Operating Systems basics",
    ],
    industryApplications: overrides.industryApplications ?? [
      "SaaS platforms",
      "Enterprise technology",
      "Developer tooling",
    ],
    careerProgression: overrides.careerProgression ?? [
      `Junior ${title}`,
      title,
      `Senior ${title}`,
      `Staff / Lead Architect`,
    ],
    relatedRoleSlugs: overrides.relatedRoleSlugs ?? [],
    coreSkillSlugs: overrides.coreSkillSlugs ?? ["data-structures", "git-workflow"],
    supportingSkillSlugs: overrides.supportingSkillSlugs ?? ["app-security"],
    curriculumLevels: overrides.curriculumLevels,
  };
}

const DOMAIN_ROLE_TITLES: Array<{
  domainSlug: string;
  family: string;
  defaults: Partial<SeedCareerRole>;
  titles: string[];
}> = [
  {
    domainSlug: "software-engineering",
    family: "Software Engineering",
    defaults: {
      languages: ["TypeScript", "JavaScript", "Python", "SQL"],
      frameworks: ["React", "Next.js", "Node.js"],
      coreSkillSlugs: ["typescript", "data-structures", "http-apis"],
      supportingSkillSlugs: ["sql-postgres", "git-workflow"],
    },
    titles: [
      "Software Engineer",
      "Full Stack Engineer",
      "Backend Systems Engineer",
      "Frontend Developer",
      "Backend Developer",
      "Web Developer",
      "Web Performance Engineer",
      "Mobile Application Developer",
      "Android Developer",
      "iOS Developer",
      "Cross-Platform Mobile Developer",
      "React Developer",
      "Next.js Developer",
      "Java Developer",
      "Python Developer",
      "JavaScript Developer",
      "TypeScript Developer",
      "C++ Developer",
      ".NET Developer",
      "Software Architect",
      "Application Developer",
      "API Developer",
      "Embedded Software Developer",
      "Systems Programmer",
      "Operating Systems Engineer",
      "Compiler Engineer",
      "Distributed Systems Engineer",
      "High-Performance Computing Engineer",
      "Game Developer",
      "Gameplay Engineer",
      "Game Engine Programmer",
      "Computer Graphics Engineer",
      "Rendering & Shader Engineer",
      "Blockchain Developer",
    ],
  },
  {
    domainSlug: "ai-and-ml",
    family: "AI & Machine Learning",
    defaults: {
      languages: ["Python", "SQL"],
      frameworks: ["PyTorch", "scikit-learn", "Hugging Face"],
      mathRequirements: ["Linear algebra", "Probability & statistics", "Multivariable calculus"],
      coreSkillSlugs: ["python", "machine-learning", "data-structures"],
      supportingSkillSlugs: ["sql-postgres", "llm-systems"],
      difficulty: "advanced",
      estimatedWeeks: 28,
    },
    titles: [
      "AI & ML Engineer",
      "Machine Learning Engineer",
      "Deep Learning Engineer",
      "Generative AI Engineer",
      "LLM Engineer",
      "AI Application Developer",
      "AI Agent Engineer",
      "AI Safety & Evaluation Engineer",
      "NLP Engineer",
      "Computer Vision Engineer",
      "Reinforcement Learning Engineer",
      "ML Systems Engineer",
      "Robotics AI Engineer",
      "MLOps Engineer",
      "AI Research Engineer",
      "Applied AI Engineer",
      "Prompt Engineer",
      "Multimodal AI Engineer",
    ],
  },
  {
    domainSlug: "data-science-and-analytics",
    family: "Data Science & Analytics",
    defaults: {
      languages: ["SQL", "Python"],
      frameworks: ["pandas", "dbt", "Apache Spark"],
      mathRequirements: ["Statistics", "Probability", "Linear algebra"],
      coreSkillSlugs: ["sql-postgres", "python", "data-modeling"],
      supportingSkillSlugs: ["data-structures", "etl-pipelines"],
    },
    titles: [
      "Data Analyst",
      "Business Analyst",
      "Data Scientist",
      "Decision Scientist",
      "Analytics Engineer",
      "Big Data Engineer",
      "Streaming Data Engineer",
      "Business Intelligence Developer",
      "Database Engineer",
      "Database Developer",
      "Database Administrator",
      "Database Reliability Engineer",
      "Storage Engine Engineer",
      "Data Architect",
      "Data Warehouse Engineer",
      "Data Platform Engineer",
      "Research Data Scientist",
    ],
  },
  {
    domainSlug: "cybersecurity",
    family: "Cybersecurity",
    defaults: {
      languages: ["Python", "Bash", "Go"],
      frameworks: ["OWASP", "OpenSSL", "WireGuard"],
      tools: ["Wireshark", "Burp Suite", "Nmap", "SIEM"],
      coreSkillSlugs: ["app-security", "networking-core", "docker-linux"],
      supportingSkillSlugs: ["http-apis", "python"],
    },
    titles: [
      "Cybersecurity Analyst",
      "Cybersecurity Engineer",
      "Security Engineer",
      "Application Security Engineer",
      "Cloud Security Engineer",
      "Network Security Engineer",
      "Cryptography Engineer",
      "SOC Analyst",
      "Penetration Tester",
      "Ethical Hacker",
      "Security Researcher",
      "Digital Forensics Analyst",
      "Incident Response Analyst",
      "Malware Analyst",
      "Security Architect",
      "DevSecOps Engineer",
      "GRC Analyst",
    ],
  },
  {
    domainSlug: "cloud-and-devops",
    family: "Cloud & DevOps",
    defaults: {
      languages: ["Bash", "Python", "Go", "YAML"],
      frameworks: ["Terraform", "Kubernetes", "Docker"],
      tools: ["AWS/GCP/Azure", "GitHub Actions", "Prometheus"],
      coreSkillSlugs: ["docker-linux", "cloud-infra", "ci-cd"],
      supportingSkillSlugs: ["app-security", "networking-core"],
    },
    titles: [
      "Cloud Engineer",
      "Cloud & DevOps Engineer",
      "Cloud Architect",
      "AWS Engineer",
      "Azure Engineer",
      "Google Cloud Engineer",
      "DevOps Engineer",
      "Site Reliability Engineer",
      "Platform Engineer",
      "Infrastructure Engineer",
      "Kubernetes Engineer",
      "Observability Engineer",
      "Cloud Administrator",
      "Release Engineer",
      "Build and Automation Engineer",
    ],
  },
  {
    domainSlug: "networking-and-systems",
    family: "Networking & Systems",
    defaults: {
      languages: ["Bash", "PowerShell", "Python"],
      tools: ["Linux", "TCP/IP", "DNS", "BGP", "systemd"],
      coreSkillSlugs: ["networking-core", "docker-linux"],
      supportingSkillSlugs: ["app-security"],
    },
    titles: [
      "Network Engineer",
      "Network Administrator",
      "SDN & Cloud Networking Engineer",
      "System Administrator",
      "Linux Administrator",
      "Windows Systems Administrator",
      "Network Architect",
      "Infrastructure Architect",
      "Systems Engineer",
      "IT Support Engineer",
      "Technical Support Engineer",
    ],
  },
  {
    domainSlug: "hardware-embedded-iot",
    family: "Hardware, Embedded & IoT",
    defaults: {
      languages: ["C", "C++", "Verilog", "Python"],
      tools: ["FreeRTOS", "JTAG", "Oscilloscope", "MQTT"],
      mathRequirements: ["Digital logic", "Signals & systems", "Linear algebra"],
      coreSkillSlugs: ["c-cpp", "data-structures"],
      supportingSkillSlugs: ["networking-core"],
      difficulty: "advanced",
    },
    titles: [
      "Embedded Systems Engineer",
      "Firmware Engineer",
      "RTOS Engineer",
      "Embedded Linux Engineer",
      "IoT Engineer",
      "Edge Computing Engineer",
      "Robotics Software Engineer",
      "Autonomous Systems Engineer",
      "VLSI Design Engineer",
      "ASIC Design Engineer",
      "FPGA Engineer",
      "Hardware Design Engineer",
      "RTL Verification UVM Engineer",
      "Computer Architecture Engineer",
      "Semiconductor Engineer",
      "Robotics Hardware Engineer",
      "Automotive Software Engineer",
    ],
  },
  {
    domainSlug: "product-architecture-management",
    family: "Product, Architecture & QA",
    defaults: {
      languages: ["TypeScript", "SQL", "Python"],
      tools: ["Playwright", "OpenAPI", "System Design", "Telemetry"],
      coreSkillSlugs: ["system-design", "http-apis", "testing-qa"],
      supportingSkillSlugs: ["sql-postgres", "git-workflow"],
    },
    titles: [
      "UI/UX Engineer",
      "Product Designer",
      "Design Systems Engineer",
      "Accessibility Engineer",
      "Technical Product Manager",
      "Product Engineer",
      "Solutions Architect",
      "Enterprise Architect",
      "Software Engineering Manager",
      "Technical Program Manager",
      "Engineering Project Manager",
      "Technical Consultant",
      "Developer Advocate",
      "Technical Writer",
      "Quality Assurance Engineer",
      "Software Test Engineer",
      "Automation Test Engineer",
      "Performance Engineer",
    ],
  },
  {
    domainSlug: "emerging-specialized-tech",
    family: "Emerging & Specialized Tech",
    defaults: {
      languages: ["Python", "TypeScript", "C++", "Rust"],
      coreSkillSlugs: ["data-structures", "python"],
      supportingSkillSlugs: ["system-design"],
      difficulty: "advanced",
    },
    titles: [
      "AR/VR Developer",
      "Spatial Computing Developer",
      "Mixed Reality Graphics Engineer",
      "Quantum Computing Engineer",
      "Quantum Algorithm Researcher",
      "Web3 Developer",
      "Smart Contract Developer",
      "Zero-Knowledge Protocol Engineer",
      "FinTech Software Engineer",
      "Bioinformatics Engineer",
      "Computational Scientist",
      "Research Software Engineer",
    ],
  },
];

// Three flagship roles with complete 19-point profiles and 5-level curricula
const FLAGSHIP_ROLES: SeedCareerRole[] = [
  {
    slug: "full-stack-developer",
    title: "Full Stack Developer",
    domainSlug: "software-engineering",
    family: "Software Engineering",
    summary:
      "Designs and builds complete web applications spanning accessible frontend interfaces, typed backend APIs, relational databases, and production deployments.",
    dayToDay:
      "Architects React/Next.js components, builds validated REST/RPC APIs, models PostgreSQL schemas, writes automated tests, and ships features safely.",
    overview:
      "Full Stack Developers bridge user experience and backend reliability. They understand how HTTP requests move from browser UI to database transactions and back, ensuring accessibility, security, and maintainability end to end.",
    difficulty: "intermediate",
    estimatedWeeks: 24,
    languages: ["TypeScript", "JavaScript", "SQL", "HTML/CSS"],
    frameworks: ["React", "Next.js", "Tailwind CSS", "Node.js", "Drizzle ORM"],
    tools: ["PostgreSQL", "Git", "Docker", "Vitest", "Playwright"],
    softSkills: [
      "Product empathy",
      "Clear API & UI communication",
      "Iterative debugging",
      "Code review hygiene",
    ],
    mathRequirements: [
      "Boolean logic & set theory",
      "Asymptotic complexity (Big-O)",
    ],
    csPrerequisites: [
      "Programming fundamentals",
      "HTTP & web architecture",
      "Data structures & relational modeling",
    ],
    industryApplications: [
      "EdTech & SaaS platforms",
      "FinTech & e-commerce products",
      "Internal developer portals",
    ],
    careerProgression: [
      "Junior Full Stack Developer",
      "Full Stack Developer",
      "Senior Full Stack Engineer",
      "Staff Product Engineer / Solutions Architect",
    ],
    relatedRoleSlugs: [
      "frontend-developer",
      "backend-developer",
      "nextjs-developer",
      "product-engineer",
    ],
    coreSkillSlugs: [
      "typescript",
      "react-nextjs",
      "http-apis",
      "sql-postgres",
      "data-structures",
      "git-workflow",
    ],
    supportingSkillSlugs: ["docker-linux", "app-security", "system-design"],
    curriculumLevels: [
      {
        levelNumber: 1,
        title: "Level 1 — Foundations",
        purpose:
          "Build core computer science intuition, HTTP mechanics, and algorithmic problem-solving.",
        courseSlugs: [
          {
            slug: "http-and-backend-foundations",
            rationale: "Understand how requests, validation, sessions, and ownership protect every web app.",
          },
          {
            slug: "data-structures-and-algorithms",
            rationale: "Master arrays, hash maps, trees, and graphs used across frontend and backend code.",
          },
        ],
      },
      {
        levelNumber: 2,
        title: "Level 2 — Core Technologies",
        purpose:
          "Develop essential full-stack engineering depth across modern React, Next.js, and PostgreSQL.",
        courseSlugs: [
          {
            slug: "modern-react-nextjs",
            rationale: "Learn Server vs. Client Components, state boundaries, and accessible UI engineering.",
          },
          {
            slug: "relational-databases-postgresql",
            rationale: "Design normalized schemas, constraints, indexes, and ACID transactions.",
          },
        ],
      },
      {
        levelNumber: 3,
        title: "Level 3 — Advanced Technologies",
        purpose:
          "Combine Python/API automation and multi-layer service design for scalable applications.",
        courseSlugs: [
          {
            slug: "python-programming",
            rationale: "Broaden backend scripting, automation, and service tooling proficiency.",
            isRequired: false,
          },
        ],
      },
      {
        levelNumber: 4,
        title: "Level 4 — Professional Engineering",
        purpose:
          "Apply workload isolation, testing, security hardening, and production deployment practices.",
        courseSlugs: [
          {
            slug: "isolated-cloud-execution",
            rationale: "Learn sandboxing, resource caps, and production security boundaries.",
          },
        ],
      },
      {
        levelNumber: 5,
        title: "Level 5 — Career Preparation & Specialization",
        purpose:
          "Ship full-stack capstone systems, prepare your engineering portfolio, and verify career readiness.",
        courseSlugs: [
          {
            slug: "capstone-and-career-readiness",
            rationale: "Integrate architecture, testing, portfolio presentation, and system design review.",
          },
        ],
      },
    ],
  },
  {
    slug: "ai-engineer",
    title: "AI Engineer",
    domainSlug: "ai-and-ml",
    family: "AI & Machine Learning",
    summary:
      "Builds reliable AI applications, model evaluation pipelines, structured LLM workflows, and intelligent agent systems grounded in strong software engineering.",
    dayToDay:
      "Designs Python data & inference pipelines, validates structured LLM outputs, measures accuracy/latency tradeoffs, enforces quotas, and deploys production AI services.",
    overview:
      "AI Engineers turn machine learning models and foundation LLMs into trustworthy software products. Unlike pure research roles, AI Engineering combines Python, algorithms, API architecture, evaluation harnesses, and strict safety controls.",
    difficulty: "advanced",
    estimatedWeeks: 28,
    languages: ["Python", "TypeScript", "SQL"],
    frameworks: ["PyTorch", "Hugging Face", "Ollama", "Zod / Pydantic"],
    tools: ["PostgreSQL", "pgvector", "Docker", "Evaluation Harnesses"],
    softSkills: [
      "Scientific skepticism & verification",
      "Clear risk & failure-mode communication",
      "Cross-functional product collaboration",
    ],
    mathRequirements: [
      "Linear algebra (vectors, matrices, dot products)",
      "Probability & statistics",
      "Calculus gradients & optimization",
    ],
    csPrerequisites: [
      "Python fluency",
      "Data structures & graph/tree algorithms",
      "HTTP APIs & async services",
    ],
    industryApplications: [
      "Intelligent tutoring & developer copilots",
      "Semantic search & RAG knowledge systems",
      "Automated workflow extraction & triage",
    ],
    careerProgression: [
      "Junior AI Developer",
      "AI Engineer",
      "Senior Applied AI Engineer",
      "Principal AI Architect",
    ],
    relatedRoleSlugs: [
      "machine-learning-engineer",
      "llm-engineer",
      "ai-agent-engineer",
      "data-engineer",
    ],
    coreSkillSlugs: [
      "python",
      "data-structures",
      "llm-systems",
      "machine-learning",
      "http-apis",
    ],
    supportingSkillSlugs: ["sql-postgres", "docker-linux", "app-security"],
    curriculumLevels: [
      {
        levelNumber: 1,
        title: "Level 1 — Foundations",
        purpose:
          "Build fluency in Python, algorithmic thinking, and core HTTP API mechanics.",
        courseSlugs: [
          {
            slug: "python-programming",
            rationale: "Master Python functions, data structures, and clean modules used in every AI stack.",
          },
          {
            slug: "data-structures-and-algorithms",
            rationale: "Understand hash maps, trees, and graphs underlying embeddings and search.",
          },
        ],
      },
      {
        levelNumber: 2,
        title: "Level 2 — Core Technologies",
        purpose:
          "Build reliable APIs and relational/vector-ready data stores for AI workloads.",
        courseSlugs: [
          {
            slug: "http-and-backend-foundations",
            rationale: "Wrap model providers behind authenticated, rate-limited server endpoints.",
          },
          {
            slug: "relational-databases-postgresql",
            rationale: "Persist conversations, usage quotas, and evaluation records safely.",
          },
        ],
      },
      {
        levelNumber: 3,
        title: "Level 3 — Advanced Technologies",
        purpose:
          "Design structured LLM outputs, local model adapters (Ollama), and evaluation pipelines.",
        courseSlugs: [
          {
            slug: "applied-ai-and-llm-systems",
            rationale: "Build schema-validated AI pipelines, prompt boundaries, and failure handling.",
          },
        ],
      },
      {
        levelNumber: 4,
        title: "Level 4 — Professional Engineering",
        purpose:
          "Isolate AI-generated code execution, enforce quotas, and harden privacy controls.",
        courseSlugs: [
          {
            slug: "isolated-cloud-execution",
            rationale: "Never execute generated code without microVM/container isolation.",
          },
        ],
      },
      {
        levelNumber: 5,
        title: "Level 5 — Career Preparation & Specialization",
        purpose:
          "Deliver evaluated AI capstone projects and prepare for AI system design interviews.",
        courseSlugs: [
          {
            slug: "capstone-and-career-readiness",
            rationale: "Complete an end-to-end verified AI system and technical portfolio.",
          },
        ],
      },
    ],
  },
  {
    slug: "data-engineer",
    title: "Data Engineer",
    domainSlug: "data-science-and-analytics",
    family: "Data Science & Analytics",
    summary:
      "Architects reliable data pipelines, relational warehouses, schema governance, and high-throughput ETL/ELT workflows that power analytics and ML.",
    dayToDay:
      "Models star/normalized schemas, writes SQL & Python transformation jobs, optimizes query plans, ensures data quality, and monitors pipeline SLAs.",
    overview:
      "Data Engineers build the backbone of data-driven organizations. Before analysts or ML engineers can trust a metric or train a model, Data Engineers ingest, clean, validate, index, and govern the underlying datasets.",
    difficulty: "intermediate",
    estimatedWeeks: 22,
    languages: ["SQL", "Python", "Bash"],
    frameworks: ["PostgreSQL", "dbt", "Apache Spark", "Airflow"],
    tools: ["Docker", "Cloud Object Storage", "EXPLAIN ANALYZE", "Git"],
    softSkills: [
      "Data quality rigor",
      "Cross-team schema communication",
      "Root-cause debugging",
    ],
    mathRequirements: [
      "Set theory & relational algebra",
      "Descriptive statistics",
    ],
    csPrerequisites: [
      "Relational database theory",
      "Python scripting",
      "Algorithms & complexity",
    ],
    industryApplications: [
      "Enterprise analytics warehouses",
      "ML feature stores & training datasets",
      "Financial & operational reporting",
    ],
    careerProgression: [
      "Junior Data Engineer",
      "Data Engineer",
      "Senior Data Platform Engineer",
      "Data Architect",
    ],
    relatedRoleSlugs: [
      "analytics-engineer",
      "data-architect",
      "big-data-engineer",
      "ai-engineer",
    ],
    coreSkillSlugs: [
      "sql-postgres",
      "python",
      "data-modeling",
      "etl-pipelines",
      "data-structures",
    ],
    supportingSkillSlugs: ["docker-linux", "http-apis"],
    curriculumLevels: [
      {
        levelNumber: 1,
        title: "Level 1 — Foundations",
        purpose:
          "Build strong programming fundamentals in Python and algorithmic efficiency.",
        courseSlugs: [
          {
            slug: "python-programming",
            rationale: "Learn clean Python scripting for ingestion, parsing, and automation.",
          },
          {
            slug: "data-structures-and-algorithms",
            rationale: "Understand memory, hashing, and DAG dependency ordering used in pipelines.",
          },
        ],
      },
      {
        levelNumber: 2,
        title: "Level 2 — Core Technologies",
        purpose:
          "Master relational modeling, constraints, B-tree indexes, and ACID transactions.",
        courseSlugs: [
          {
            slug: "relational-databases-postgresql",
            rationale: "Core database modeling, query tuning, and transaction safety.",
          },
        ],
      },
      {
        levelNumber: 3,
        title: "Level 3 — Advanced Technologies",
        purpose:
          "Design scalable ETL/ELT pipelines, idempotent ingestion, and data quality checks.",
        courseSlugs: [
          {
            slug: "data-pipelines-and-warehousing",
            rationale: "Build idempotent transformations, schema contracts, and warehouse layers.",
          },
        ],
      },
      {
        levelNumber: 4,
        title: "Level 4 — Professional Engineering",
        purpose:
          "Harden pipeline execution, containerize jobs, and enforce data access boundaries.",
        courseSlugs: [
          {
            slug: "isolated-cloud-execution",
            rationale: "Run data jobs in isolated, resource-bounded environments.",
          },
        ],
      },
      {
        levelNumber: 5,
        title: "Level 5 — Career Preparation & Specialization",
        purpose:
          "Ship a production-grade data warehouse capstone and prepare for Data Engineering interviews.",
        courseSlugs: [
          {
            slug: "capstone-and-career-readiness",
            rationale: "Demonstrate end-to-end modeling, testing, and pipeline observability.",
          },
        ],
      },
    ],
  },
];

const generatedRoles: SeedCareerRole[] = [];
for (const group of DOMAIN_ROLE_TITLES) {
  for (const title of group.titles) {
    generatedRoles.push(
      makeRole(title, group.domainSlug, group.family, group.defaults),
    );
  }
}

export const CAREER_ROLES_CATALOG: SeedCareerRole[] = [
  ...FLAGSHIP_ROLES,
  ...generatedRoles,
];
