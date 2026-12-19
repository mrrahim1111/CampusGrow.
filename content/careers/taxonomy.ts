import type { SeedCareerDomain, SeedCareerRole } from "./catalog";

export const TAXONOMY_35_DOMAINS: SeedCareerDomain[] = [
  { slug: "software-development-engineering", name: "Software Development and Software Engineering", description: "General-purpose software design, testing, and application engineering.", sortOrder: 1 },
  { slug: "frontend-development", name: "Frontend Development", description: "Accessible, responsive browser user interfaces and client state architecture.", sortOrder: 2 },
  { slug: "backend-development", name: "Backend Development", description: "APIs, authentication, business services, and server-side reliability.", sortOrder: 3 },
  { slug: "full-stack-development", name: "Full Stack Development", description: "End-to-end web engineering across UI, APIs, databases, and deployments.", sortOrder: 4 },
  { slug: "mobile-application-development", name: "Mobile Application Development", description: "Native and cross-platform iOS and Android software engineering.", sortOrder: 5 },
  { slug: "ai-artificial-intelligence", name: "AI and Artificial Intelligence", description: "Intelligent software systems, reasoning pipelines, and applied AI.", sortOrder: 6 },
  { slug: "machine-learning", name: "Machine Learning", description: "Statistical learning, deep neural networks, training, and MLOps.", sortOrder: 7 },
  { slug: "generative-ai-llm-engineering", name: "Generative AI and LLM Engineering", description: "Foundation models, structured LLM outputs, agents, and evaluation.", sortOrder: 8 },
  { slug: "data-science-and-analytics", name: "Data Science and Analytics", description: "Statistical modeling, experimentation, and analytical insights.", sortOrder: 9 },
  { slug: "data-engineering-big-data", name: "Data Engineering and Big Data", description: "Ingestion pipelines, data warehouses, lakehouses, and batch/stream processing.", sortOrder: 10 },
  { slug: "cybersecurity", name: "Cybersecurity", description: "Defensive architecture, application security, SOC operations, and incident response.", sortOrder: 11 },
  { slug: "ethical-hacking-pentesting", name: "Ethical Hacking and Penetration Testing", description: "Authorized vulnerability assessment, offensive security, and red-team verification.", sortOrder: 12 },
  { slug: "cloud-computing", name: "Cloud Computing", description: "Cloud infrastructure architecture across AWS, Azure, and Google Cloud.", sortOrder: 13 },
  { slug: "devops-and-sre", name: "DevOps and Site Reliability Engineering", description: "CI/CD automation, observability, Kubernetes, and reliability engineering.", sortOrder: 14 },
  { slug: "networking-and-infrastructure", name: "Networking and Infrastructure", description: "TCP/IP routing, DNS, firewalls, and enterprise network architecture.", sortOrder: 15 },
  { slug: "database-engineering-admin", name: "Database Engineering and Administration", description: "Relational/NoSQL tuning, replication, backup/restore, and storage internals.", sortOrder: 16 },
  { slug: "embedded-systems", name: "Embedded Systems", description: "Bare-metal C/C++, RTOS firmware, and hardware-software interfaces.", sortOrder: 17 },
  { slug: "internet-of-things", name: "Internet of Things", description: "Connected edge devices, MQTT/CoAP telemetry, and cloud IoT pipelines.", sortOrder: 18 },
  { slug: "robotics-and-automation", name: "Robotics and Automation", description: "Kinematics, control loops, ROS2 autonomy, and industrial automation.", sortOrder: 19 },
  { slug: "vlsi-semiconductor-engineering", name: "VLSI and Semiconductor Engineering", description: "RTL Verilog/SystemVerilog, ASIC/FPGA verification, and chip design.", sortOrder: 20 },
  { slug: "game-development", name: "Game Development", description: "Real-time 3D rendering, physics engines, gameplay systems, and shaders.", sortOrder: 21 },
  { slug: "blockchain-and-web3", name: "Blockchain and Web3", description: "Distributed ledgers, cryptography, smart contracts, and protocol security.", sortOrder: 22 },
  { slug: "ar-vr-spatial-computing", name: "AR, VR and Spatial Computing", description: "Spatial UI, 3D tracking, OpenXR, and immersive mixed-reality systems.", sortOrder: 23 },
  { slug: "qa-and-software-testing", name: "Quality Assurance and Software Testing", description: "Test automation, E2E verification, performance testing, and release quality.", sortOrder: 24 },
  { slug: "ui-ux-and-product-design", name: "UI/UX and Product Design", description: "Design systems, accessibility, information architecture, and user research.", sortOrder: 25 },
  { slug: "software-architecture", name: "Software Architecture", description: "Enterprise/solutions architecture, distributed boundaries, and technical governance.", sortOrder: 26 },
  { slug: "technical-product-management", name: "Technical Product Management", description: "Product strategy, developer platforms, technical roadmaps, and delivery.", sortOrder: 27 },
  { slug: "systems-engineering", name: "Systems Engineering", description: "Large-scale hardware/software integration, reliability, and lifecycle design.", sortOrder: 28 },
  { slug: "operating-systems-programming", name: "Operating Systems and Systems Programming", description: "Kernels, memory allocators, concurrency, compilers, and Rust/C++.", sortOrder: 29 },
  { slug: "it-admin-technical-support", name: "IT Administration and Technical Support", description: "Linux/Windows fleet administration, identity ops, and technical escalation.", sortOrder: 30 },
  { slug: "business-intelligence", name: "Business Intelligence", description: "KPI semantic layers, BI dashboards, and decision analytics.", sortOrder: 31 },
  { slug: "enterprise-software-development", name: "Enterprise Software Development", description: "ERP/CRM integrations, high-compliance Java/.NET services, and IAM.", sortOrder: 32 },
  { slug: "fintech-engineering", name: "FinTech Engineering", description: "Payment ledgers, idempotent settlement, fraud controls, and regulatory compliance.", sortOrder: 33 },
  { slug: "bioinformatics-computational-science", name: "Bioinformatics and Computational Science", description: "Genomic pipelines, scientific simulation, and high-performance computing.", sortOrder: 34 },
  { slug: "research-emerging-technologies", name: "Research and Emerging Technologies", description: "Quantum computing, research software engineering, and next-gen CS.", sortOrder: 35 },
];

export type CurriculumTemplateKey =
  | "fullstack"
  | "frontend"
  | "backend"
  | "mobile"
  | "ai"
  | "ml"
  | "data_science"
  | "data_eng"
  | "security"
  | "cloud"
  | "networking"
  | "database"
  | "embedded_iot"
  | "robotics"
  | "vlsi"
  | "graphics_game_xr"
  | "blockchain"
  | "quantum_research"
  | "systems"
  | "qa"
  | "design"
  | "product_mgmt";

export interface ExtendedRoleMetadata {
  domainSlug: string;
  category: string;
  subcategory: string;
  aliases: string[];
  specializations: string[];
  sourceReferences: string[];
  curriculumTemplateKey: CurriculumTemplateKey;
}

export const DOMAIN_TO_METADATA: Record<string, ExtendedRoleMetadata> = {
  "software-engineering": {
    domainSlug: "software-development-engineering",
    category: "Core Software",
    subcategory: "Application Engineering",
    aliases: ["SDE", "Software Developer"],
    specializations: ["Platform APIs", "Distributed Systems"],
    sourceReferences: ["ACM/IEEE CS2023 Curriculum Guidelines"],
    curriculumTemplateKey: "fullstack",
  },
  "ai-and-ml": {
    domainSlug: "ai-artificial-intelligence",
    category: "Artificial Intelligence",
    subcategory: "Applied AI & ML",
    aliases: ["ML Developer", "Applied Scientist"],
    specializations: ["LLM Systems", "Computer Vision", "NLP", "MLOps"],
    sourceReferences: ["NIST AI RMF", "Stanford CS229/CS324 Syllabi"],
    curriculumTemplateKey: "ml",
  },
  "data-science-and-analytics": {
    domainSlug: "data-engineering-big-data",
    category: "Data & Analytics",
    subcategory: "Pipelines & Warehousing",
    aliases: ["Analytics Developer", "BI Engineer"],
    specializations: ["Streaming ETL", "Lakehouse Architecture", "Data Modeling"],
    sourceReferences: ["PostgreSQL Official Documentation"],
    curriculumTemplateKey: "data_eng",
  },
  cybersecurity: {
    domainSlug: "cybersecurity",
    category: "Security Operations & Engineering",
    subcategory: "Defensive & Offensive Security",
    aliases: ["InfoSec Engineer", "Security Specialist"],
    specializations: ["AppSec", "Cloud Security", "Penetration Testing", "SOC"],
    sourceReferences: ["OWASP ASVS", "NIST NICE Workforce Framework"],
    curriculumTemplateKey: "security",
  },
  "cloud-and-devops": {
    domainSlug: "devops-and-sre",
    category: "Cloud & Infrastructure",
    subcategory: "Automation & Reliability",
    aliases: ["Platform Ops", "Release Engineer"],
    specializations: ["AWS", "GCP", "Azure", "Kubernetes", "SRE"],
    sourceReferences: ["CNCF Cloud Native Landscape", "Google SRE Workbook"],
    curriculumTemplateKey: "cloud",
  },
  "networking-and-systems": {
    domainSlug: "networking-and-infrastructure",
    category: "Infrastructure & OS",
    subcategory: "Networking & Administration",
    aliases: ["SysAdmin", "Network Ops"],
    specializations: ["Linux Systems", "Enterprise Routing", "SDN"],
    sourceReferences: ["Linux Foundation Documentation", "IETF RFC Standards"],
    curriculumTemplateKey: "networking",
  },
  "hardware-embedded-iot": {
    domainSlug: "embedded-systems",
    category: "Hardware & Edge",
    subcategory: "Firmware, IoT & Silicon",
    aliases: ["Firmware Developer", "RTL Engineer"],
    specializations: ["FreeRTOS", "IoT Telemetry", "ASIC/FPGA", "Robotics"],
    sourceReferences: ["IEEE Embedded Systems Guidelines"],
    curriculumTemplateKey: "embedded_iot",
  },
  "product-architecture-management": {
    domainSlug: "technical-product-management",
    category: "Architecture, Product & Quality",
    subcategory: "Technical Leadership & QA",
    aliases: ["TPM", "Tech Lead"],
    specializations: ["Product Strategy", "Test Automation", "Solutions Architecture"],
    sourceReferences: ["ISTQB Syllabus", "ACM Software Engineering"],
    curriculumTemplateKey: "product_mgmt",
  },
  "emerging-specialized-tech": {
    domainSlug: "research-emerging-technologies",
    category: "Emerging Tech",
    subcategory: "Specialized Computing",
    aliases: ["R&D Engineer", "Specialist SWE"],
    specializations: ["Quantum", "FinTech", "Spatial Computing", "Bioinformatics"],
    sourceReferences: ["ACM SIG Publications"],
    curriculumTemplateKey: "quantum_research",
  },
};

export function resolveRoleTaxonomyMetadata(role: SeedCareerRole): ExtendedRoleMetadata {
  const slug = role.slug;

  if (slug.includes("full-stack") || slug.includes("fullstack")) {
    return {
      domainSlug: "full-stack-development",
      category: "Full Stack Web",
      subcategory: "End-to-End Web Systems",
      aliases: ["Full Stack SWE", "Product Web Engineer"],
      specializations: ["Next.js", "PostgreSQL", "API Design"],
      sourceReferences: ["MDN Web Docs", "PostgreSQL Docs"],
      curriculumTemplateKey: "fullstack",
    };
  }
  if (
    slug.includes("frontend") ||
    slug.includes("react") ||
    slug.includes("nextjs") ||
    slug === "web-developer" ||
    slug === "web-performance-engineer"
  ) {
    return {
      domainSlug: "frontend-development",
      category: "Web Interfaces",
      subcategory: "UI & Client Architecture",
      aliases: ["UI Engineer", "Client-Side Developer"],
      specializations: ["React / Next.js", "Web Performance", "Accessibility"],
      sourceReferences: ["MDN Web Docs", "React Official Documentation", "WCAG 2.2"],
      curriculumTemplateKey: "frontend",
    };
  }
  if (
    slug.includes("uiux") ||
    slug.includes("ui-ux") ||
    slug.includes("product-design") ||
    slug.includes("design-systems") ||
    slug.includes("accessibility-engineer")
  ) {
    return {
      domainSlug: "ui-ux-and-product-design",
      category: "Product Design & Accessibility",
      subcategory: "Design Systems & UX Engineering",
      aliases: ["UX Engineer", "Design Technologist"],
      specializations: ["Design Tokens", "WCAG 2.2 AA", "Prototyping"],
      sourceReferences: ["W3C WAI WCAG 2.2", "Material & Apple HIG"],
      curriculumTemplateKey: "design",
    };
  }
  if (slug.includes("dotnet") || slug.includes("enterprise-software") || slug.includes("erp-systems")) {
    return {
      domainSlug: "enterprise-software-development",
      category: "Enterprise Software",
      subcategory: "Platform & ERP Engineering",
      aliases: ["Enterprise Developer", ".NET Application Engineer"],
      specializations: ["Service Integration", "Identity & Compliance", "Relational Data"],
      sourceReferences: ["PostgreSQL Docs", "OWASP API Security Top 10"],
      curriculumTemplateKey: "backend",
    };
  }
  if (
    slug.includes("backend") ||
    slug.includes("api-developer") ||
    slug.includes("java-developer") ||
    slug.includes("python-developer") ||
    slug.includes("fintech")
  ) {
    return {
      domainSlug: slug.includes("fintech") ? "fintech-engineering" : "backend-development",
      category: "Server & APIs",
      subcategory: "Distributed Services",
      aliases: ["Server Engineer", "API Engineer"],
      specializations: ["REST/RPC Services", "PostgreSQL & Caching", "Auth & Ledgers"],
      sourceReferences: ["PostgreSQL Docs", "OWASP API Security Top 10"],
      curriculumTemplateKey: "backend",
    };
  }
  if (slug.includes("mobile") || slug.includes("android") || slug.includes("ios")) {
    return {
      domainSlug: "mobile-application-development",
      category: "Mobile Platforms",
      subcategory: "Native & Cross-Platform",
      aliases: ["App Developer"],
      specializations: ["iOS (Swift)", "Android (Kotlin)", "Cross-Platform"],
      sourceReferences: ["Android Developers Docs", "Apple Developer Documentation"],
      curriculumTemplateKey: "mobile",
    };
  }
  if (slug.includes("robotics") || slug.includes("autonomous") || slug.includes("slam")) {
    return {
      domainSlug: "robotics-and-automation",
      category: "Robotics & Autonomy",
      subcategory: "Control, Kinematics & ROS2",
      aliases: ["Robotics SWE", "Autonomy Engineer"],
      specializations: ["ROS2", "PID Control", "SLAM Navigation"],
      sourceReferences: ["ROS2 Official Documentation", "Modern Robotics"],
      curriculumTemplateKey: "robotics",
    };
  }
  if (slug.includes("vlsi") || slug.includes("asic") || slug.includes("fpga") || slug.includes("semiconductor") || slug.includes("hardware-design") || slug.includes("verification-uvm") || slug.includes("computer-architecture")) {
    return {
      domainSlug: "vlsi-semiconductor-engineering",
      category: "Silicon & RTL",
      subcategory: "ASIC / FPGA & Verification",
      aliases: ["RTL Engineer", "Digital Design Engineer"],
      specializations: ["SystemVerilog", "Static Timing", "UVM Verification"],
      sourceReferences: ["IEEE 1800 SystemVerilog", "Computer Architecture Quantitative Approach"],
      curriculumTemplateKey: "vlsi",
    };
  }
  if (slug.includes("game") || slug.includes("graphics") || slug.includes("shader") || slug.includes("rendering") || slug.includes("ar-vr") || slug.includes("spatial") || slug.includes("mixed-reality") || slug.includes("technical-artist")) {
    return {
      domainSlug:
        slug.includes("ar-vr") || slug.includes("spatial") || slug.includes("mixed-reality")
          ? "ar-vr-spatial-computing"
          : "game-development",
      category: "Real-Time 3D & XR",
      subcategory: "Graphics, Engines & Spatial Computing",
      aliases: ["Engine Programmer", "Graphics SWE"],
      specializations: ["GLSL Shaders", "3D Math", "Physics & OpenXR"],
      sourceReferences: ["Khronos OpenGL/Vulkan Specs", "OpenXR Spec"],
      curriculumTemplateKey: "graphics_game_xr",
    };
  }
  if (slug.includes("blockchain") || slug.includes("web3") || slug.includes("smart-contract") || slug.includes("zero-knowledge") || slug.includes("cryptography-protocol")) {
    return {
      domainSlug: "blockchain-and-web3",
      category: "Distributed Ledgers",
      subcategory: "Smart Contracts & Consensus",
      aliases: ["Protocol Engineer", "Solidity Engineer"],
      specializations: ["Smart Contract Security", "Merkle Cryptography", "Consensus"],
      sourceReferences: ["Ethereum Yellow Paper", "Consensys Smart Contract Best Practices"],
      curriculumTemplateKey: "blockchain",
    };
  }
  if (slug.includes("quantum") || slug.includes("bioinformatics") || slug.includes("computational-scientist") || slug.includes("research-software")) {
    return {
      domainSlug: slug.includes("bioinformatics")
        ? "bioinformatics-computational-science"
        : "research-emerging-technologies",
      category: "Scientific & Quantum Computing",
      subcategory: "Quantum Algorithms & Research",
      aliases: ["Quantum SWE", "Research Engineer"],
      specializations: ["Quantum Circuits", "Scientific Simulation", "Reproducible Computing"],
      sourceReferences: ["Qiskit Textbook", "Nielsen & Chuang"],
      curriculumTemplateKey: "quantum_research",
    };
  }
  if (slug === "systems-engineer" || slug.includes("integration-systems")) {
    return {
      domainSlug: "systems-engineering",
      category: "Systems Engineering",
      subcategory: "End-to-End Integration & Reliability",
      aliases: ["Technical Systems Engineer", "Platform Systems Engineer"],
      specializations: ["Requirements & Architecture", "Hardware-Software Integration", "Telemetry"],
      sourceReferences: ["INCOSE Systems Engineering Handbook", "Linux Foundation Docs"],
      curriculumTemplateKey: "systems",
    };
  }
  if (slug.includes("systems-programmer") || slug.includes("operating-systems") || slug.includes("compiler") || slug.includes("distributed-systems") || slug.includes("high-performance") || slug.includes("cpp-developer")) {
    return {
      domainSlug: "operating-systems-programming",
      category: "Low-Level Systems",
      subcategory: "OS Kernels, Compilers & Concurrency",
      aliases: ["Kernel Engineer", "Compiler SWE"],
      specializations: ["C/C++/Rust", "Virtual Memory", "LLVM / Compilers"],
      sourceReferences: ["OSTEP", "Crafting Interpreters", "Rustonomicon"],
      curriculumTemplateKey: "systems",
    };
  }
  if (slug.includes("database") || slug.includes("dbre") || slug.includes("storage-engine")) {
    return {
      domainSlug: "database-engineering-admin",
      category: "Database Internals & Operations",
      subcategory: "Storage, Tuning & High Availability",
      aliases: ["DBA", "DBRE"],
      specializations: ["PostgreSQL MVCC", "Query Tuning", "Replication & Recovery"],
      sourceReferences: ["PostgreSQL Official Documentation", "Designing Data-Intensive Applications"],
      curriculumTemplateKey: "database",
    };
  }
  if (slug.includes("network") || slug.includes("sdn") || slug.includes("wireless") || slug.includes("sysadmin") || slug.includes("administrator") || slug.includes("support-engineer")) {
    return {
      domainSlug: slug.includes("support") ? "it-admin-technical-support" : "networking-and-infrastructure",
      category: "Networking & Infrastructure",
      subcategory: "Routing, Linux & Enterprise Infra",
      aliases: ["NetOps", "SysAdmin"],
      specializations: ["TCP/IP & BGP", "DNS & TLS", "Linux Administration"],
      sourceReferences: ["IETF RFCs", "Linux Foundation Docs"],
      curriculumTemplateKey: "networking",
    };
  }
  if (slug.includes("iot") || slug.includes("embedded") || slug.includes("firmware") || slug.includes("rtos") || slug.includes("automotive")) {
    return {
      domainSlug: slug.includes("iot") || slug.includes("edge") ? "internet-of-things" : "embedded-systems",
      category: "Embedded & IoT",
      subcategory: "Firmware, RTOS & Edge Telemetry",
      aliases: ["Firmware SWE", "IoT Architect"],
      specializations: ["Bare-Metal C", "FreeRTOS", "MQTT & OTA"],
      sourceReferences: ["FreeRTOS Docs", "OASIS MQTT Specification"],
      curriculumTemplateKey: "embedded_iot",
    };
  }
  if (slug === "ai-engineer" || slug.includes("applied-ai") || slug.includes("ai-application") || slug.includes("ai-safety")) {
    return {
      domainSlug: "ai-artificial-intelligence",
      category: "Artificial Intelligence",
      subcategory: "Applied AI Systems & Reasoning",
      aliases: ["Applied AI Engineer", "AI Systems Developer"],
      specializations: ["Intelligent Applications", "Evaluation & Safety", "Inference Pipelines"],
      sourceReferences: ["NIST AI RMF", "Ollama API Docs"],
      curriculumTemplateKey: "ai",
    };
  }
  if (slug.includes("llm") || slug.includes("generative") || slug.includes("prompt") || slug.includes("agent") || slug.includes("multimodal")) {
    return {
      domainSlug: "generative-ai-llm-engineering",
      category: "Generative AI & Agents",
      subcategory: "Foundation Models & Evaluation",
      aliases: ["GenAI Developer", "AI Systems Engineer"],
      specializations: ["RAG Pipelines", "Structured Outputs", "Safety Evaluation"],
      sourceReferences: ["Ollama API Docs", "NIST Generative AI Profile"],
      curriculumTemplateKey: "ai",
    };
  }
  if (slug.includes("machine-learning") || slug.includes("deep-learning") || slug.includes("nlp") || slug.includes("computer-vision") || slug.includes("mlops") || slug.includes("reinforcement") || slug.includes("ml-") || slug.includes("ai-research")) {
    return {
      domainSlug: "machine-learning",
      category: "Machine Learning",
      subcategory: "Training, Vision, NLP & MLOps",
      aliases: ["ML Engineer", "Applied ML Scientist"],
      specializations: ["PyTorch", "Model Evaluation", "MLOps Pipelines"],
      sourceReferences: ["PyTorch Docs", "Stanford CS229"],
      curriculumTemplateKey: "ml",
    };
  }
  if (slug.includes("data-scientist") || slug.includes("data-analyst") || slug.includes("business-analyst") || slug.includes("business-intelligence") || slug.includes("decision-scientist") || slug.includes("statistician")) {
    return {
      domainSlug: slug.includes("business-intelligence") ? "business-intelligence" : "data-science-and-analytics",
      category: "Data Science & BI",
      subcategory: "Experimentation, Stats & Analytics",
      aliases: ["Product Data Scientist", "BI Analyst"],
      specializations: ["Statistical Testing", "Predictive Modeling", "Executive BI"],
      sourceReferences: ["scikit-learn User Guide", "PostgreSQL Docs"],
      curriculumTemplateKey: "data_science",
    };
  }
  if (slug.includes("data-engineer") || slug.includes("analytics-engineer") || slug.includes("big-data") || slug.includes("data-architect") || slug.includes("data-warehouse") || slug.includes("data-platform") || slug.includes("streaming-data")) {
    return {
      domainSlug: "data-engineering-big-data",
      category: "Data Engineering",
      subcategory: "ETL/ELT, Lakehouse & Streaming",
      aliases: ["Pipeline Engineer", "Lakehouse Architect"],
      specializations: ["Idempotent ETL", "Dimensional Modeling", "Streaming"],
      sourceReferences: ["dbt Docs", "PostgreSQL Official Docs"],
      curriculumTemplateKey: "data_eng",
    };
  }
  if (slug.includes("security") || slug.includes("penetration") || slug.includes("ethical-hacker") || slug.includes("soc") || slug.includes("forensics") || slug.includes("incident") || slug.includes("devsecops") || slug.includes("malware") || slug.includes("grc")) {
    return {
      domainSlug: slug.includes("penetration") || slug.includes("ethical-hacker")
        ? "ethical-hacking-pentesting"
        : "cybersecurity",
      category: "Cybersecurity",
      subcategory: "AppSec, CloudSec & Incident Response",
      aliases: ["SecOps Engineer", "AppSec Specialist"],
      specializations: ["Threat Modeling", "Penetration Testing", "Cloud Security"],
      sourceReferences: ["OWASP ASVS", "NIST NICE"],
      curriculumTemplateKey: "security",
    };
  }
  if (slug.includes("cloud") || slug.includes("devops") || slug.includes("sre") || slug.includes("site-reliability") || slug.includes("platform-engineer") || slug.includes("kubernetes") || slug.includes("release-engineer") || slug.includes("observability") || slug.includes("infrastructure-engineer") || slug.includes("build-and-automation")) {
    return {
      domainSlug: slug.includes("cloud") ? "cloud-computing" : "devops-and-sre",
      category: "Cloud & SRE",
      subcategory: "Containers, Kubernetes & Reliability",
      aliases: ["SRE", "Cloud Platform Engineer"],
      specializations: ["Docker & Kubernetes", "IaC Terraform", "CI/CD & SLOs"],
      sourceReferences: ["CNCF Landscape", "Google SRE Book"],
      curriculumTemplateKey: "cloud",
    };
  }
  if (slug.includes("test") || slug.includes("qa") || slug.includes("quality-assurance") || slug.includes("sdet") || slug.includes("performance-engineer") || slug.includes("chaos")) {
    return {
      domainSlug: "qa-and-software-testing",
      category: "Quality Engineering",
      subcategory: "Automation, Performance & E2E",
      aliases: ["SDET", "Quality Engineer"],
      specializations: ["Vitest & Playwright", "Load Testing", "Contract Testing"],
      sourceReferences: ["ISTQB Syllabus", "Playwright Docs"],
      curriculumTemplateKey: "qa",
    };
  }
  if (slug.includes("product-manager") || slug.includes("program-manager") || slug.includes("engineering-manager") || slug.includes("architect") || slug.includes("consultant") || slug.includes("advocate") || slug.includes("writer") || slug.includes("delivery")) {
    return {
      domainSlug: slug.includes("architect") ? "software-architecture" : "technical-product-management",
      category: "Architecture & Product Leadership",
      subcategory: "Technical Strategy & Delivery",
      aliases: ["TPM", "Solutions Lead"],
      specializations: ["System Tradeoffs", "ADRs & PRDs", "Developer Experience"],
      sourceReferences: ["ACM Software Engineering", "C4 Model"],
      curriculumTemplateKey: "product_mgmt",
    };
  }

  return (
    DOMAIN_TO_METADATA[role.domainSlug] ?? {
      domainSlug: "software-development-engineering",
      category: "Core Software",
      subcategory: "General Engineering",
      aliases: ["Software Engineer"],
      specializations: [],
      sourceReferences: ["ACM/IEEE CS2023"],
      curriculumTemplateKey: "fullstack",
    }
  );
}
