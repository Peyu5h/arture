export const languages = [
  { id: "typescript", label: "TypeScript", also: ["ts", "tsx"] },
  { id: "javascript", label: "JavaScript", also: ["js", "jsx", "mjs"] },
  { id: "python", label: "Python", also: ["py"] },
  { id: "xml", label: "HTML", also: ["html", "svg", "vue"] },
  { id: "css", label: "CSS", also: ["scss", "less"] },
  { id: "json", label: "JSON", also: ["jsonc", "json5"] },
  { id: "bash", label: "Shell", also: ["sh", "shell", "zsh", "console"] },
  { id: "sql", label: "SQL", also: ["postgres", "mysql"] },
  { id: "yaml", label: "YAML", also: ["yml"] },
  { id: "markdown", label: "Markdown", also: ["md"] },
  { id: "go", label: "Go", also: ["golang"] },
  { id: "rust", label: "Rust", also: ["rs"] },
  { id: "java", label: "Java", also: [] },
  { id: "kotlin", label: "Kotlin", also: ["kt"] },
  { id: "swift", label: "Swift", also: [] },
  { id: "cpp", label: "C and C++", also: ["c", "c++", "h"] },
  { id: "csharp", label: "C#", also: ["cs", "c#"] },
  { id: "php", label: "PHP", also: [] },
  { id: "ruby", label: "Ruby", also: ["rb"] },
] as const;

export type LanguageId = (typeof languages)[number]["id"];

// the names people write after three backticks
export function languageOf(name: unknown): LanguageId | null {
  const n = String(name ?? "").toLowerCase();
  return languages.find((l) => l.id === n || (l.also as readonly string[]).includes(n))?.id ?? null;
}
