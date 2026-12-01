const legacyBrand = /\b(ngampus)\.id\b(?!-|\.[a-z0-9])/gi

/** Update legacy branding in published CMS text and links. */
export function normalizeNgampusBrand<T>(content: T): T {
  if (typeof content === "string") {
    const value = content
      .replace(legacyBrand, "$1.co.id")
      .replace(
        /\/cek-plagiarisme\/turnitin(?=[/?#"'<>\s]|$)/gi,
        "/cek-plagiarisme/plagiarisme"
      )
      .replace(/\/blog\/[^?#"'<>\s]+/gi, (path) =>
        path.replace(/turnitin/gi, "plagiarisme")
      )
    if (value === "turnitin") return "plagiarisme" as T
    if (/^(?:https?:\/\/|\/)/i.test(value)) return value as T
    return value
      .split(/(<[^>]+>)/g)
      .map((part) =>
        part.startsWith("<")
          ? part
          : part.replace(/\bturnitin\b/gi, (word) =>
              word[0] === "T" ? "Plagiarisme" : "plagiarisme"
            )
      )
      .join("") as T
  }
  if (Array.isArray(content)) {
    return content.map(normalizeNgampusBrand) as T
  }
  if (content && typeof content === "object") {
    return Object.fromEntries(
      Object.entries(content).map(([key, value]) => [
        key,
        normalizeNgampusBrand(value),
      ])
    ) as T
  }
  return content
}
