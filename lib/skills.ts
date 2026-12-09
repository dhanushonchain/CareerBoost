export type SkillCategory =
  | "language"
  | "frontend"
  | "backend"
  | "database"
  | "data"
  | "ml"
  | "devops"
  | "security"
  | "soft"
  | "concept"
  | "tool";

export interface SkillDef {
  name: string;
  aliases: string[];
  category: SkillCategory;
  implies?: { skill: string; strength: number }[];
  learn?: string;
}

export const SKILLS: SkillDef[] = [
  // Languages & fundamentals
  { name: "Python", aliases: ["python", "python3"], category: "language", implies: [{ skill: "Programming Fundamentals", strength: 0.9 }], learn: "Practice Python fundamentals, then build a small CLI tool or API." },
  { name: "JavaScript", aliases: ["javascript", "js"], category: "language", implies: [{ skill: "Programming Fundamentals", strength: 0.9 }], learn: "Master modern JavaScript (modules, async/await, array methods) before frameworks." },
  { name: "TypeScript", aliases: ["typescript", "ts"], category: "language", implies: [{ skill: "JavaScript", strength: 0.9 }], learn: "Add types to an existing JavaScript project and learn generics and narrowing." },
  { name: "Java", aliases: ["java"], category: "language", implies: [{ skill: "Programming Fundamentals", strength: 0.9 }] },
  { name: "Go", aliases: ["golang", "go language"], category: "language", implies: [{ skill: "Programming Fundamentals", strength: 0.9 }] },
  { name: "Rust", aliases: ["rust"], category: "language", implies: [{ skill: "Programming Fundamentals", strength: 0.9 }] },
  { name: "C++", aliases: ["c++", "cpp"], category: "language", implies: [{ skill: "Programming Fundamentals", strength: 0.9 }] },
  { name: "SQL", aliases: ["sql"], category: "language", implies: [{ skill: "Databases", strength: 0.8 }], learn: "Practice joins, aggregates and window functions on a sample database." },
  { name: "Programming Fundamentals", aliases: ["programming"], category: "concept", learn: "Solidify data structures, algorithms and debugging basics." },

  // Frontend
  { name: "HTML", aliases: ["html", "html5"], category: "frontend", implies: [{ skill: "Frontend Development", strength: 0.7 }] },
  { name: "CSS", aliases: ["css", "css3"], category: "frontend", implies: [{ skill: "Frontend Development", strength: 0.7 }] },
  { name: "React", aliases: ["react", "react.js", "reactjs"], category: "frontend", implies: [{ skill: "JavaScript", strength: 0.8 }, { skill: "Frontend Development", strength: 0.8 }], learn: "Build a small app with hooks, state and component composition." },
  { name: "Next.js", aliases: ["next.js", "nextjs", "next js"], category: "frontend", implies: [{ skill: "React", strength: 0.9 }], learn: "Create a Next.js app with routing, server components and an API route." },
  { name: "Tailwind CSS", aliases: ["tailwind", "tailwindcss", "tailwind css"], category: "frontend", implies: [{ skill: "CSS", strength: 0.8 }] },
  { name: "shadcn/ui", aliases: ["shadcn", "shadcn/ui", "shadcn ui"], category: "frontend", implies: [{ skill: "React", strength: 0.8 }, { skill: "Tailwind CSS", strength: 0.8 }] },
  { name: "Redux", aliases: ["redux"], category: "frontend", implies: [{ skill: "React", strength: 0.7 }] },
  { name: "React Flow", aliases: ["react flow", "reactflow"], category: "frontend", implies: [{ skill: "React", strength: 0.8 }] },
  { name: "Recharts", aliases: ["recharts"], category: "frontend", implies: [{ skill: "React", strength: 0.8 }, { skill: "Data Visualization", strength: 0.5 }] },
  { name: "Frontend Development", aliases: ["frontend", "front-end", "front end"], category: "concept", learn: "Ship a responsive interface with accessible components." },
  { name: "UI/UX Design", aliases: ["ui/ux", "ui design", "ux design"], category: "concept" },
  { name: "Figma", aliases: ["figma"], category: "tool", implies: [{ skill: "UI/UX Design", strength: 0.7 }] },

  // Backend & APIs
  { name: "Node.js", aliases: ["node.js", "nodejs", "node js"], category: "backend", implies: [{ skill: "JavaScript", strength: 0.8 }, { skill: "Backend Development", strength: 0.7 }] },
  { name: "Express", aliases: ["express", "express.js"], category: "backend", implies: [{ skill: "Node.js", strength: 0.8 }] },
  { name: "Django", aliases: ["django"], category: "backend", implies: [{ skill: "Python", strength: 0.8 }, { skill: "Backend Development", strength: 0.8 }], learn: "Build a CRUD app with Django models, views and migrations." },
  { name: "FastAPI", aliases: ["fastapi", "fast api"], category: "backend", implies: [{ skill: "Python", strength: 0.8 }, { skill: "REST APIs", strength: 0.8 }, { skill: "Backend Development", strength: 0.8 }], learn: "Build a typed REST API with FastAPI, Pydantic models and OpenAPI docs." },
  { name: "Flask", aliases: ["flask"], category: "backend", implies: [{ skill: "Python", strength: 0.8 }, { skill: "Backend Development", strength: 0.7 }] },
  { name: "REST APIs", aliases: ["rest api", "rest apis", "restful"], category: "backend", implies: [{ skill: "API Design", strength: 0.8 }, { skill: "Backend Development", strength: 0.7 }], learn: "Design resource-oriented endpoints, then test them with curl or Postman." },
  { name: "GraphQL", aliases: ["graphql"], category: "backend", implies: [{ skill: "API Design", strength: 0.8 }] },
  { name: "API Design", aliases: ["api design", "apis"], category: "concept" },
  { name: "Backend Development", aliases: ["backend", "back-end", "back end"], category: "concept", learn: "Build a small service with routes, validation and persistence." },
  { name: "Redis", aliases: ["redis"], category: "database", implies: [{ skill: "Caching", strength: 0.8 }, { skill: "Backend Development", strength: 0.5 }], learn: "Add caching with TTL and invalidation to a small API." },
  { name: "Caching", aliases: ["caching", "cache"], category: "concept" },
  { name: "System Design", aliases: ["system design"], category: "concept", implies: [{ skill: "Architecture", strength: 0.8 }] },
  { name: "Architecture", aliases: ["architecture"], category: "concept" },
  { name: "Microservices", aliases: ["microservices", "microservice"], category: "backend", implies: [{ skill: "Architecture", strength: 0.7 }] },

  // Databases
  { name: "Databases", aliases: ["database", "databases", "db"], category: "database", learn: "Learn relational modelling, indexes and transactions." },
  { name: "PostgreSQL", aliases: ["postgresql", "postgres", "psql"], category: "database", implies: [{ skill: "SQL", strength: 0.9 }, { skill: "Databases", strength: 0.9 }], learn: "Practice schema design, indexes and EXPLAIN plans in Postgres." },
  { name: "MySQL", aliases: ["mysql"], category: "database", implies: [{ skill: "SQL", strength: 0.9 }, { skill: "Databases", strength: 0.9 }] },
  { name: "MongoDB", aliases: ["mongodb", "mongo"], category: "database", implies: [{ skill: "Databases", strength: 0.8 }] },
  { name: "SQLAlchemy", aliases: ["sqlalchemy"], category: "database", implies: [{ skill: "SQL", strength: 0.7 }, { skill: "Python", strength: 0.8 }] },
  { name: "Alembic", aliases: ["alembic"], category: "database", implies: [{ skill: "SQLAlchemy", strength: 0.8 }] },
  { name: "pgvector", aliases: ["pgvector"], category: "database", implies: [{ skill: "PostgreSQL", strength: 0.8 }, { skill: "Vector Search", strength: 0.8 }] },

  // Data & ML
  { name: "pandas", aliases: ["pandas"], category: "data", implies: [{ skill: "Python", strength: 0.8 }, { skill: "Data Analysis", strength: 0.8 }], learn: "Clean and explore a real dataset with pandas." },
  { name: "NumPy", aliases: ["numpy"], category: "data", implies: [{ skill: "Python", strength: 0.8 }] },
  { name: "Statistics", aliases: ["statistics", "stats"], category: "data", implies: [{ skill: "Mathematics", strength: 0.7 }], learn: "Study distributions, hypothesis testing and regression basics." },
  { name: "Mathematics", aliases: ["math", "mathematics"], category: "concept" },
  { name: "Data Analysis", aliases: ["data analysis", "data analytics"], category: "concept", learn: "Take a dataset from question to cleaned data to insight." },
  { name: "Data Visualization", aliases: ["data visualization", "data viz"], category: "concept", implies: [{ skill: "Data Analysis", strength: 0.7 }] },
  { name: "Excel", aliases: ["excel"], category: "tool", implies: [{ skill: "Data Analysis", strength: 0.6 }], learn: "Practice pivot tables, lookups and charts on a sample workbook." },
  { name: "Machine Learning", aliases: ["machine learning", "ml"], category: "ml", implies: [{ skill: "Statistics", strength: 0.6 }], learn: "Cover supervised learning, train/test splits and evaluation metrics." },
  { name: "scikit-learn", aliases: ["scikit-learn", "sklearn"], category: "ml", implies: [{ skill: "Machine Learning", strength: 0.8 }, { skill: "Python", strength: 0.8 }] },
  { name: "PyTorch", aliases: ["pytorch", "torch"], category: "ml", implies: [{ skill: "Machine Learning", strength: 0.8 }, { skill: "Python", strength: 0.8 }] },
  { name: "TensorFlow", aliases: ["tensorflow"], category: "ml", implies: [{ skill: "Machine Learning", strength: 0.8 }, { skill: "Python", strength: 0.8 }] },
  { name: "Sentence Transformers", aliases: ["sentence transformers", "sentence-transformers"], category: "ml", implies: [{ skill: "Machine Learning", strength: 0.7 }, { skill: "NLP", strength: 0.7 }] },
  { name: "NLP", aliases: ["nlp", "natural language processing"], category: "ml", implies: [{ skill: "Machine Learning", strength: 0.7 }] },
  { name: "Embeddings", aliases: ["embeddings", "embedding"], category: "ml", implies: [{ skill: "Machine Learning", strength: 0.6 }] },
  { name: "Vector Search", aliases: ["vector search", "vector database"], category: "ml", implies: [{ skill: "Embeddings", strength: 0.7 }, { skill: "Databases", strength: 0.6 }] },

  // DevOps
  { name: "Docker", aliases: ["docker"], category: "devops", implies: [{ skill: "Containers", strength: 0.9 }, { skill: "DevOps", strength: 0.7 }], learn: "Containerise a small API and run it with Docker Compose." },
  { name: "Containers", aliases: ["containers", "container"], category: "concept" },
  { name: "Docker Compose", aliases: ["docker compose", "docker-compose"], category: "devops", implies: [{ skill: "Docker", strength: 0.9 }] },
  { name: "Kubernetes", aliases: ["kubernetes", "k8s"], category: "devops", implies: [{ skill: "Docker", strength: 0.8 }, { skill: "DevOps", strength: 0.8 }] },
  { name: "CI/CD", aliases: ["ci/cd", "cicd", "continuous integration", "continuous deployment"], category: "devops", implies: [{ skill: "DevOps", strength: 0.8 }], learn: "Add a GitHub Actions pipeline that lints, tests and builds your project." },
  { name: "DevOps", aliases: ["devops"], category: "concept" },
  { name: "AWS", aliases: ["aws", "amazon web services"], category: "devops", implies: [{ skill: "Cloud Computing", strength: 0.8 }], learn: "Deploy a small app on one cloud service and document the setup." },
  { name: "Cloud Computing", aliases: ["cloud computing", "cloud"], category: "concept" },
  { name: "Linux", aliases: ["linux", "ubuntu", "bash"], category: "devops", implies: [{ skill: "Operating Systems", strength: 0.8 }], learn: "Get comfortable with the shell, permissions and process management." },
  { name: "Operating Systems", aliases: ["operating systems", "os"], category: "concept" },
  { name: "Networking", aliases: ["networking", "tcp/ip"], category: "concept", learn: "Review DNS, HTTP, TLS and how requests travel between services." },
  { name: "Git", aliases: ["git", "github", "gitlab"], category: "tool", implies: [{ skill: "Version Control", strength: 0.9 }] },
  { name: "Version Control", aliases: ["version control"], category: "concept" },
  { name: "Testing", aliases: ["testing", "test"], category: "concept" },
  { name: "Unit Testing", aliases: ["unit testing", "unit tests", "jest"], category: "concept", implies: [{ skill: "Testing", strength: 0.9 }], learn: "Write tests for edge cases first, then the happy path." },
  { name: "Pytest", aliases: ["pytest"], category: "tool", implies: [{ skill: "Unit Testing", strength: 0.8 }, { skill: "Python", strength: 0.7 }] },
  { name: "Vitest", aliases: ["vitest"], category: "tool", implies: [{ skill: "Unit Testing", strength: 0.8 }, { skill: "JavaScript", strength: 0.7 }] },
  { name: "PyMuPDF", aliases: ["pymupdf", "fitz"], category: "tool", implies: [{ skill: "Python", strength: 0.8 }] },
  { name: "Pydantic", aliases: ["pydantic"], category: "tool", implies: [{ skill: "Python", strength: 0.8 }] },

  // Security
  { name: "Security Fundamentals", aliases: ["security", "cybersecurity", "cyber security"], category: "security", implies: [{ skill: "Networking", strength: 0.5 }], learn: "Study OWASP Top 10 and authentication/authorization basics." },
  { name: "Penetration Testing", aliases: ["penetration testing", "pentesting"], category: "security", implies: [{ skill: "Security Fundamentals", strength: 0.8 }] },

  // Soft skills
  { name: "Communication", aliases: ["communication"], category: "soft" },
  { name: "Teamwork", aliases: ["teamwork", "collaboration"], category: "soft" },
  { name: "Problem Solving", aliases: ["problem solving"], category: "soft" },
  { name: "Leadership", aliases: ["leadership"], category: "soft" },
];

export const SKILL_BY_NAME = new Map(SKILLS.map((skill) => [skill.name, skill]));
