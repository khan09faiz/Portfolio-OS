import type { ProfileContent, SectionId } from "@/lib/types";

export function hasContent(profile: ProfileContent, section: SectionId): boolean {
  switch (section) {
    case "hero":
      return Boolean(profile.fullName);
    case "about":
      return Boolean(profile.summary);
    case "experience":
      return profile.experience.length > 0;
    case "projects":
      return profile.projects.length > 0;
    case "skills":
      return profile.skills.length > 0;
    case "education":
      return profile.education.length > 0;
    case "research":
      return profile.publications.length > 0;
    case "achievements":
      return profile.achievements.length > 0;
    case "custom":
      return (profile.customSections ?? []).some((c) => c.title.trim() || c.body.trim());
    case "contact":
      return Boolean(profile.email) || Boolean(profile.social && Object.values(profile.social).some(Boolean));
    default:
      return false;
  }
}

export function visibleSections(
  profile: ProfileContent,
  sectionOrder: SectionId[],
  hiddenSections: SectionId[]
): SectionId[] {
  return sectionOrder.filter(
    (s) => !hiddenSections.includes(s) && hasContent(profile, s)
  );
}
