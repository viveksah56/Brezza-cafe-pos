/**
 * Computes up to two uppercase initials from a display name.
 */
export function getUserInitials(
  name?: string | null,
  fallback = "U",
): string {
  const initials = (name ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return initials || fallback;
}
