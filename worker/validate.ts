import type { FieldRule } from "../shared/forms";

export type Errors = Record<string, string>;

const EMAIL = /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/;

export function readFields(form: FormData, rules: Record<string, FieldRule>) {
  const values: Record<string, string> = {};
  const errors: Errors = {};
  for (const [key, rule] of Object.entries(rules)) {
    const raw = form.get(key);
    const value = typeof raw === "string" ? raw.trim() : "";
    values[key] = value;
    if (!value) {
      if (rule.required) errors[key] = `${rule.label} is required.`;
    } else if (value.length > rule.max) {
      errors[key] = `${rule.label} must be ${rule.max} characters or fewer.`;
    } else if (rule.options && !rule.options.includes(value)) {
      errors[key] = `Choose a ${rule.label.toLowerCase()} from the list.`;
    } else if (rule.kind === "email" && !EMAIL.test(value)) {
      errors[key] = "Enter a valid email address.";
    } else if (rule.kind === "url" && !isWebUrl(value)) {
      errors[key] = "Enter a full link that starts with https://.";
    }
  }
  return { values, errors };
}

function isWebUrl(value: string): boolean {
  try {
    return ["https:", "http:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

export type ResumeType = "pdf" | "docx";

export const RESUME_MIME: Record<ResumeType, string> = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

/** Identifies a resume by its contents. The file name and browser type can be wrong. */
export function detectResumeType(bytes: Uint8Array): ResumeType | null {
  if (startsWith(bytes, "%PDF-")) return "pdf";
  // A DOCX is a ZIP whose directory, at the end of the file, lists word/document.xml.
  if (startsWith(bytes, "PK\x03\x04")) {
    const tail = new TextDecoder("latin1").decode(bytes.subarray(-65536));
    if (tail.includes("word/document.xml")) return "docx";
  }
  return null;
}

function startsWith(bytes: Uint8Array, text: string): boolean {
  return bytes.length >= text.length && [...text].every((c, i) => bytes[i] === c.charCodeAt(0));
}

/** Keeps a file name readable and safe to put in a response header. */
export function safeFileName(name: string, type: ResumeType): string {
  const base = name
    .replace(/\.[^.]*$/, "")
    .replace(/[^A-Za-z0-9 _-]+/g, "_")
    .trim()
    .slice(0, 80);
  return `${base || "resume"}.${type}`;
}
