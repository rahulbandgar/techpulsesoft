import { APPLICATION_FIELDS, CONTACT_FIELDS, type FieldRule } from "../shared/forms";
import type { Env } from "./env";
import { resumeLink } from "./links";

export interface Submission {
  id: string;
  kind: "inquiry" | "application";
  receivedAt: string;
  /** The address the form was sent from, so resume links work on test addresses too. */
  siteUrl: string;
  values: Record<string, string>;
  resume?: { file: string; originalName: string };
}

const PENDING = "undelivered/";

export const recordKey = (s: Pick<Submission, "id" | "kind">) =>
  `${s.kind === "inquiry" ? "inquiries" : "applications"}/${s.id}.json`;

/** Emails the owner. On failure, leaves a marker so the hourly job tries again. */
export async function notify(env: Env, submission: Submission): Promise<void> {
  try {
    await sendEmail(env, submission);
  } catch (error) {
    console.error("Notification email failed", submission.id, String(error));
    await env.SUBMISSIONS.put(PENDING + recordKey(submission), "");
  }
}

export async function retryUndelivered(env: Env): Promise<void> {
  const { objects } = await env.SUBMISSIONS.list({ prefix: PENDING, limit: 20 });
  for (const { key } of objects) {
    const record = await env.SUBMISSIONS.get(key.slice(PENDING.length));
    if (record) {
      try {
        await sendEmail(env, await record.json<Submission>());
      } catch (error) {
        console.error("Notification retry failed", key, String(error));
        continue;
      }
    }
    await env.SUBMISSIONS.delete(key);
  }
}

async function sendEmail(env: Env, s: Submission): Promise<void> {
  const rules: Record<string, FieldRule> = s.kind === "inquiry" ? CONTACT_FIELDS : APPLICATION_FIELDS;
  const lines = Object.entries(rules)
    .filter(([key]) => s.values[key])
    .map(([key, rule]) => `${rule.label}: ${s.values[key]}`);
  if (s.resume) {
    lines.push(
      "",
      `Resume (${s.resume.originalName}), link works for 7 days:`,
      await resumeLink(env, s.siteUrl, s.resume.file),
      "This file has not been scanned for viruses.",
    );
  }
  const name = (s.values.name ?? "").replace(/\s+/g, " ");
  const subject = s.kind === "inquiry" ? `New inquiry from ${name}` : `New resume from ${name}`;

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
      "Idempotency-Key": s.id,
    },
    body: JSON.stringify({
      from: env.NOTIFY_FROM,
      to: [env.NOTIFY_TO],
      reply_to: s.values.email,
      subject,
      text: lines.join("\n"),
    }),
  });
  if (!response.ok) throw new Error(`Resend answered ${response.status}`);
}
