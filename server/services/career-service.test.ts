import { describe, expect, it } from "vitest";
import { scoreRoleSuggestions } from "./career-service";

describe("scoreRoleSuggestions", () => {
  const sampleRoles = [
    {
      slug: "full-stack-engineer",
      title: "Full-Stack Software Engineer",
      family: "Software Engineering",
      summary: "Builds React web applications, APIs, and databases.",
    },
    {
      slug: "cybersecurity-engineer",
      title: "Application & Cloud Security Engineer",
      family: "Security",
      summary: "Threat modeling, auth audits, and cloud security.",
    },
    {
      slug: "data-engineer",
      title: "Data Engineer",
      family: "AI & Data",
      summary: "Data warehouses, SQL pipelines, and ETL.",
    },
  ];

  it("ranks security role first for security workStyle and security interests", () => {
    const results = scoreRoleSuggestions(sampleRoles, {
      interests: ["security", "auth"],
      goals: ["protect systems"],
      preferredActivities: ["auditing"],
      workStyle: "security",
    });

    expect(results).toHaveLength(3);
    expect(results[0]?.roleSlug).toBe("cybersecurity-engineer");
    expect(results[0]?.reasons.length).toBeGreaterThan(0);
  });
});
