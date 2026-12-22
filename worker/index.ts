import { APPLICATION_FIELDS, CONTACT_FIELDS, MAX_RESUME_BYTES, TRAP_FIELD } from "../shared/forms";
import type { Env } from "./env";
import { isValidLink } from "./links";
import { notify, recordKey, retryUndelivered, type Submission } from "./notify";
import { detectResumeType, readFields, RESUME_MIME, safeFileName, type Errors } from "./validate";

const MAX_CONTACT_BODY = 64 * 1024;
const MAX_APPLICATION_BODY = MAX_RESUME_BYTES + 64 * 1024;

export default {
  async fetch(request, env, ctx): Promise<Response> {
    const { pathname } = new URL(request.url);
    try {
      if (pathname === "/api/contact") return await handleForm(request, env, ctx, "inquiry");
      if (pathname === "/api/careers") return await handleForm(request, env, ctx, "application");
      if (pathname.startsWith("/api/resumes/")) return await downloadResume(request, env);
      return fail(404, "Not found.");
    } catch (error) {
      console.error("Request failed", pathname, String(error));
      return fail(500, "Something went wrong on our side. Please try again, or email us.");
    }
  },

  async scheduled(_controller, env): Promise<void> {
    await retryUndelivered(env);
  },
} satisfies ExportedHandler<Env>;

async function handleForm(
  request: Request,
  env: Env,
  ctx: ExecutionContext,
  kind: Submission["kind"],
): Promise<Response> {
  if (request.method !== "POST") return fail(405, "Method not allowed.", undefined, { Allow: "POST" });
  const origin = request.headers.get("Origin");
  if (origin && origin !== new URL(request.url).origin) return fail(403, "This form can only be sent from our website.");
  if (!env.TURNSTILE_SECRET_KEY || !env.RESEND_API_KEY || !env.LINK_SIGNING_KEY || !env.NOTIFY_TO) {
    console.error("A required secret is not set");
    return fail(503, "This form is not available right now. Please email us.");
  }

  // Refuse oversized bodies before reading them into memory.
  const length = Number(request.headers.get("Content-Length") ?? NaN);
  if (!Number.isFinite(length)) return fail(411, "Content-Length is required.");
  if (length > (kind === "inquiry" ? MAX_CONTACT_BODY : MAX_APPLICATION_BODY)) {
    return kind === "application"
      ? fail(413, "Your resume must be 5 MB or smaller.", { resume: "Choose a file of 5 MB or smaller." })
      : fail(413, "Your message is too long.");
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail(400, "The form could not be read.");
  }

  // Answer bots as if it worked, so they learn nothing.
  if (form.get(TRAP_FIELD)) return Response.json({ ok: true });

  const { values, errors } = readFields(form, kind === "inquiry" ? CONTACT_FIELDS : APPLICATION_FIELDS);
  const submission: Submission = {
    id: crypto.randomUUID(),
    kind,
    receivedAt: new Date().toISOString(),
    siteUrl: new URL(request.url).origin,
    values,
  };

  let upload: { bytes: ArrayBuffer; contentType: string } | undefined;
  if (kind === "application") {
    if (form.get("consent") !== "yes") errors.consent = "Please agree so we can store your resume.";
    upload = await readResume(form, submission, errors);
  }
  if (Object.keys(errors).length) return fail(422, "Please check the highlighted fields.", errors);

  if (!(await passesTurnstile(request, env, form.get("cf-turnstile-response")))) {
    return fail(403, "The spam check did not pass. Please try it again.");
  }

  if (upload && submission.resume) {
    await env.SUBMISSIONS.put(`resumes/${submission.resume.file}`, upload.bytes, {
      httpMetadata: { contentType: upload.contentType },
      customMetadata: { downloadName: submission.resume.originalName },
    });
  }
  // Save before emailing, so an email problem never loses a submission.
  await env.SUBMISSIONS.put(recordKey(submission), JSON.stringify(submission), {
    httpMetadata: { contentType: "application/json" },
  });
  ctx.waitUntil(notify(env, submission));
  return Response.json({ ok: true });
}

async function readResume(form: FormData, submission: Submission, errors: Errors) {
  const file = form.get("resume") as File | string | null;
  if (!file || typeof file === "string" || file.size === 0) {
    errors.resume = "Attach your resume.";
    return;
  }
  if (file.size > MAX_RESUME_BYTES) {
    errors.resume = "Choose a file of 5 MB or smaller.";
    return;
  }
  const bytes = await file.arrayBuffer();
  const type = detectResumeType(new Uint8Array(bytes));
  if (!type) {
    errors.resume = "Your resume must be a PDF or DOCX file.";
    return;
  }
  submission.resume = { file: `${crypto.randomUUID()}.${type}`, originalName: safeFileName(file.name, type) };
  return { bytes, contentType: RESUME_MIME[type] };
}

async function passesTurnstile(request: Request, env: Env, token: unknown): Promise<boolean> {
  if (typeof token !== "string" || !token) return false;
  const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      secret: env.TURNSTILE_SECRET_KEY,
      response: token,
      remoteip: request.headers.get("CF-Connecting-IP") ?? undefined,
    }),
  });
  return (await response.json<{ success: boolean }>()).success === true;
}

async function downloadResume(request: Request, env: Env): Promise<Response> {
  if (request.method !== "GET") return fail(405, "Method not allowed.", undefined, { Allow: "GET" });
  const url = new URL(request.url);
  const file = url.pathname.slice("/api/resumes/".length);
  if (!/^[0-9a-f-]{36}\.(pdf|docx)$/.test(file)) return fail(404, "Not found.");
  if (!env.LINK_SIGNING_KEY || !(await isValidLink(env, file, url.searchParams))) {
    return fail(403, "This link is not valid or has expired.");
  }
  const object = await env.SUBMISSIONS.get(`resumes/${file}`);
  if (!object) return fail(404, "This resume has been deleted.");
  return new Response(object.body, {
    headers: {
      "Content-Type": object.httpMetadata?.contentType ?? "application/octet-stream",
      "Content-Disposition": `attachment; filename="${object.customMetadata?.downloadName ?? file}"`,
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex",
    },
  });
}

function fail(status: number, message: string, errors?: Errors, headers?: HeadersInit): Response {
  return Response.json({ ok: false, message, errors }, { status, headers });
}
