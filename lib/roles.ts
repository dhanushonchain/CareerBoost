export interface RoleSkill {
  skill: string;
  weight: number;
  minProficiency: number;
  mandatory: boolean;
}

export interface RoleDef {
  id: string;
  title: string;
  level: string;
  keywords: string[];
  skills: RoleSkill[];
}

export const ROLES: RoleDef[] = [
  {
    id: "frontend_developer",
    title: "Frontend Developer",
    level: "entry_level",
    keywords: ["frontend", "web", "ui", "interface", "react", "component"],
    skills: [
      { skill: "HTML", weight: 12, minProficiency: 2, mandatory: true },
      { skill: "CSS", weight: 12, minProficiency: 2, mandatory: true },
      { skill: "JavaScript", weight: 24, minProficiency: 3, mandatory: true },
      { skill: "React", weight: 22, minProficiency: 3, mandatory: true },
      { skill: "TypeScript", weight: 12, minProficiency: 2, mandatory: false },
      { skill: "Git", weight: 8, minProficiency: 2, mandatory: false },
      { skill: "Unit Testing", weight: 10, minProficiency: 2, mandatory: false },
    ],
  },
  {
    id: "backend_developer",
    title: "Backend Developer",
    level: "entry_level",
    keywords: ["backend", "api", "server", "service", "database", "endpoint"],
    skills: [
      { skill: "Python", weight: 22, minProficiency: 3, mandatory: true },
      { skill: "SQL", weight: 18, minProficiency: 2, mandatory: true },
      { skill: "REST APIs", weight: 22, minProficiency: 3, mandatory: true },
      { skill: "Databases", weight: 12, minProficiency: 2, mandatory: false },
      { skill: "Docker", weight: 12, minProficiency: 2, mandatory: false },
      { skill: "Git", weight: 8, minProficiency: 2, mandatory: false },
      { skill: "Unit Testing", weight: 6, minProficiency: 2, mandatory: false },
    ],
  },
  {
    id: "fullstack_developer",
    title: "Full Stack Developer",
    level: "entry_level",
    keywords: ["fullstack", "full stack", "web app", "end to end", "feature"],
    skills: [
      { skill: "JavaScript", weight: 16, minProficiency: 3, mandatory: true },
      { skill: "React", weight: 12, minProficiency: 2, mandatory: false },
      { skill: "Python", weight: 12, minProficiency: 2, mandatory: false },
      { skill: "SQL", weight: 14, minProficiency: 2, mandatory: true },
      { skill: "REST APIs", weight: 18, minProficiency: 3, mandatory: true },
      { skill: "HTML", weight: 6, minProficiency: 2, mandatory: false },
      { skill: "CSS", weight: 6, minProficiency: 2, mandatory: false },
      { skill: "Docker", weight: 8, minProficiency: 1, mandatory: false },
      { skill: "Git", weight: 8, minProficiency: 2, mandatory: false },
    ],
  },
  {
    id: "data_analyst",
    title: "Data Analyst",
    level: "entry_level",
    keywords: ["data", "analytics", "dashboard", "report", "insight", "metrics"],
    skills: [
      { skill: "Python", weight: 15, minProficiency: 2, mandatory: false },
      { skill: "SQL", weight: 25, minProficiency: 3, mandatory: true },
      { skill: "Excel", weight: 18, minProficiency: 2, mandatory: true },
      { skill: "Statistics", weight: 22, minProficiency: 2, mandatory: true },
      { skill: "Data Visualization", weight: 15, minProficiency: 2, mandatory: false },
      { skill: "Communication", weight: 5, minProficiency: 2, mandatory: false },
    ],
  },
  {
    id: "data_scientist",
    title: "Data Scientist",
    level: "entry_level",
    keywords: ["data science", "model", "experiment", "prediction", "dataset"],
    skills: [
      { skill: "Python", weight: 20, minProficiency: 3, mandatory: true },
      { skill: "Statistics", weight: 20, minProficiency: 3, mandatory: true },
      { skill: "Machine Learning", weight: 25, minProficiency: 2, mandatory: true },
      { skill: "pandas", weight: 15, minProficiency: 2, mandatory: false },
      { skill: "SQL", weight: 10, minProficiency: 2, mandatory: false },
      { skill: "Data Visualization", weight: 10, minProficiency: 2, mandatory: false },
    ],
  },
  {
    id: "devops_engineer",
    title: "DevOps Engineer",
    level: "entry_level",
    keywords: ["devops", "deploy", "infrastructure", "pipeline", "server", "cloud"],
    skills: [
      { skill: "Linux", weight: 20, minProficiency: 2, mandatory: true },
      { skill: "Docker", weight: 20, minProficiency: 2, mandatory: true },
      { skill: "CI/CD", weight: 20, minProficiency: 2, mandatory: true },
      { skill: "Networking", weight: 12, minProficiency: 2, mandatory: false },
      { skill: "AWS", weight: 12, minProficiency: 1, mandatory: false },
      { skill: "Git", weight: 8, minProficiency: 2, mandatory: false },
      { skill: "Python", weight: 8, minProficiency: 2, mandatory: false },
    ],
  },
  {
    id: "cybersecurity_analyst",
    title: "Cybersecurity Analyst",
    level: "entry_level",
    keywords: ["security", "vulnerability", "incident", "threat", "audit"],
    skills: [
      { skill: "Networking", weight: 25, minProficiency: 3, mandatory: true },
      { skill: "Linux", weight: 20, minProficiency: 2, mandatory: true },
      { skill: "Security Fundamentals", weight: 30, minProficiency: 3, mandatory: true },
      { skill: "Python", weight: 15, minProficiency: 2, mandatory: false },
      { skill: "Git", weight: 10, minProficiency: 1, mandatory: false },
    ],
  },
  {
    id: "ml_engineer",
    title: "ML Engineer",
    level: "entry_level",
    keywords: ["ml", "machine learning", "model", "training", "inference", "pipeline"],
    skills: [
      { skill: "Python", weight: 20, minProficiency: 3, mandatory: true },
      { skill: "Machine Learning", weight: 25, minProficiency: 3, mandatory: true },
      { skill: "PyTorch", weight: 15, minProficiency: 2, mandatory: false },
      { skill: "pandas", weight: 10, minProficiency: 2, mandatory: false },
      { skill: "Docker", weight: 10, minProficiency: 1, mandatory: false },
      { skill: "REST APIs", weight: 10, minProficiency: 2, mandatory: false },
      { skill: "Statistics", weight: 10, minProficiency: 2, mandatory: false },
    ],
  },
];

export const ROLE_BY_ID = new Map(ROLES.map((role) => [role.id, role]));
