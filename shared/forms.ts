/** Form rules shared by the pages and the server, so both always agree. */

export const PROJECT_TYPES = [
  "Custom Software",
  "Product Engineering",
  "AI Solution",
  "Blockchain",
  "Cloud / DevOps",
  "Consulting",
] as const;

export const BUDGETS = ["Under $10k", "$10k–$50k", "$50k–$150k", "$150k+"] as const;

export const MAX_RESUME_BYTES = 5 * 1024 * 1024;

export interface FieldRule {
  label: string;
  max: number;
  required?: boolean;
  kind?: "email" | "url";
  options?: readonly string[];
}

export const CONTACT_FIELDS = {
  name: { label: "Name", max: 100, required: true },
  company: { label: "Company", max: 150 },
  email: { label: "Email", max: 254, required: true, kind: "email" },
  phone: { label: "Phone", max: 40 },
  country: { label: "Country", max: 80 },
  project_type: { label: "Project type", max: 60, options: PROJECT_TYPES },
  budget: { label: "Budget", max: 60, options: BUDGETS },
  message: { label: "Message", max: 5000, required: true },
} satisfies Record<string, FieldRule>;

export const APPLICATION_FIELDS = {
  name: { label: "Name", max: 100, required: true },
  email: { label: "Email", max: 254, required: true, kind: "email" },
  phone: { label: "Phone", max: 40 },
  role: { label: "Role of interest", max: 120, required: true },
  linkedin: { label: "LinkedIn", max: 300, kind: "url" },
  note: { label: "Note", max: 3000 },
} satisfies Record<string, FieldRule>;

/** Hidden field that people never see. Bots tend to fill it in. */
export const TRAP_FIELD = "website";
