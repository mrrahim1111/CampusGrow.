import { describe, expect, it } from "vitest";
import { CAREER_ROLES_CATALOG } from "./catalog";
import { resolveRoleTaxonomyMetadata, TAXONOMY_35_DOMAINS } from "./taxonomy";

describe("CampusGrow Career Taxonomy", () => {
  it("includes at least 35 domains, covers every domain with roles, and keeps slugs unique", () => {
    expect(TAXONOMY_35_DOMAINS.length).toBeGreaterThanOrEqual(35);

    const domainSlugs = new Set(TAXONOMY_35_DOMAINS.map((d) => d.slug));
    expect(domainSlugs.size).toBe(TAXONOMY_35_DOMAINS.length);

    const roleSlugs = new Set(CAREER_ROLES_CATALOG.map((r) => r.slug));
    expect(roleSlugs.size).toBe(CAREER_ROLES_CATALOG.length);

    const rolesPerDomain = new Map<string, number>();
    const templateKeysUsed = new Set<string>();
    for (const role of CAREER_ROLES_CATALOG) {
      const metadata = resolveRoleTaxonomyMetadata(role);
      rolesPerDomain.set(metadata.domainSlug, (rolesPerDomain.get(metadata.domainSlug) ?? 0) + 1);
      expect(metadata.curriculumTemplateKey).toBeTruthy();
      expect(metadata.domainSlug).toBeTruthy();
      expect(role.coreSkillSlugs.length).toBeGreaterThan(0);
      templateKeysUsed.add(metadata.curriculumTemplateKey);
    }

    for (const domain of TAXONOMY_35_DOMAINS) {
      expect(rolesPerDomain.get(domain.slug) ?? 0).toBeGreaterThan(0);
    }

    expect(templateKeysUsed.size).toBeGreaterThanOrEqual(20);
  });
});
