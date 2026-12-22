import { createExecutionContext, createScheduledController, env as testEnv, waitOnExecutionContext } from "cloudflare:test";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MAX_RESUME_BYTES } from "../shared/forms";
import type { Env } from "../worker/env";
import worker from "../worker/index";
import { resumeLink } from "../worker/links";

const env = testEnv as unknown as Env;
const SITE = "https://techpulsesoft.com";

let emails: any[];
let turnstilePasses: boolean;
let resendStatus: number;

beforeEach(async () => {
  emails = [];
  turnstilePasses = true;
  resendStatus = 200;
  const { objects } = await env.SUBMISSIONS.list();
  await Promise.all(objects.map((o) => env.SUBMISSIONS.delete(o.key)));
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
    const url = String(input);
    if (url.includes("/siteverify")) return Response.json({ success: turnstilePasses });
    if (url === "https://api.resend.com/emails") {
      if (resendStatus === 200) emails.push(JSON.parse(String(init?.body)));
      return new Response("{}", { status: resendStatus });
    }
    throw new Error(`Unexpected request to ${url}`);
  });
});
afterEach(() => vi.restoreAllMocks());

async function call(request: Request) {
  const ctx = createExecutionContext();
  const response = await worker.fetch!(request as any, env, ctx);
  await waitOnExecutionContext(ctx);
  return response;
}

async function post(path: string, fields: Record<string, string | File>, headers: Record<string, string> = {}, site = SITE) {
  const form = new FormData();
  for (const [k, v] of Object.entries(fields)) form.set(k, v as string);
  const encoded = new Response(form);
  const body = await encoded.arrayBuffer();
  return call(
    new Request(site + path, {
      method: "POST",
      body,
      headers: {
        "Content-Type": encoded.headers.get("Content-Type")!,
        "Content-Length": String(body.byteLength),
        Origin: SITE,
        ...headers,
      },
    }),
  );
}

const keys = async (prefix: string) => (await env.SUBMISSIONS.list({ prefix })).objects.map((o) => o.key);

const inquiry = {
  name: "Asha Rao",
  email: "asha@example.com",
  message: "We need a portal.",
  project_type: "Consulting",
  "cf-turnstile-response": "token",
};
const pdf = (size = 200, name = "My CV (final).pdf") => {
  const bytes = new Uint8Array(size).fill(32);
  bytes.set(new TextEncoder().encode("%PDF-1.7\n"));
  return new File([bytes], name, { type: "application/pdf" });
};
const application = () => ({
  name: "Asha Rao",
  email: "asha@example.com",
  role: "Java developer",
  consent: "yes",
  resume: pdf() as File,
  "cf-turnstile-response": "token",
});

describe("contact form", () => {
  it("saves the inquiry and emails the owner with reply-to set", async () => {
    const response = await post("/api/contact", inquiry);
    expect(response.status).toBe(200);
    expect(await keys("inquiries/")).toHaveLength(1);
    expect(emails).toHaveLength(1);
    expect(emails[0]).toMatchObject({
      to: ["owner@example.com"],
      reply_to: "asha@example.com",
      subject: "New inquiry from Asha Rao",
    });
    expect(emails[0].text).toContain("We need a portal.");
  });

  it("reports each bad field and saves nothing", async () => {
    const response = await post("/api/contact", { ...inquiry, name: " ", email: "nope", project_type: "Other" });
    expect(response.status).toBe(422);
    expect(Object.keys((await response.json<any>()).errors)).toEqual(["name", "email", "project_type"]);
    expect(await keys("")).toEqual([]);
  });

  it("stops submissions that fail or skip the spam check", async () => {
    const { "cf-turnstile-response": _, ...noToken } = inquiry;
    expect((await post("/api/contact", noToken)).status).toBe(403);
    turnstilePasses = false;
    expect((await post("/api/contact", inquiry)).status).toBe(403);
    expect(await keys("")).toEqual([]);
  });

  it("quietly drops submissions that fill the hidden field", async () => {
    expect((await post("/api/contact", { ...inquiry, website: "spam.example" })).status).toBe(200);
    expect(await keys("")).toEqual([]);
    expect(emails).toEqual([]);
  });

  it("refuses other sites, other methods and oversized bodies", async () => {
    expect((await post("/api/contact", inquiry, { Origin: "https://evil.example" })).status).toBe(403);
    expect((await call(new Request(`${SITE}/api/contact`))).status).toBe(405);
    expect((await post("/api/contact", { ...inquiry, message: "x".repeat(70_000) })).status).toBe(413);
  });

  it("keeps the inquiry when email fails and sends it on the next retry", async () => {
    resendStatus = 500;
    expect((await post("/api/contact", inquiry)).status).toBe(200);
    expect(await keys("inquiries/")).toHaveLength(1);
    expect(await keys("undelivered/")).toHaveLength(1);

    const retry = () => worker.scheduled!(createScheduledController() as any, env);
    await retry();
    expect(await keys("undelivered/")).toHaveLength(1);

    resendStatus = 200;
    await retry();
    expect(emails).toHaveLength(1);
    expect(await keys("undelivered/")).toEqual([]);
  });
});

describe("resume upload", () => {
  it("stores a PDF privately and emails a link that downloads it", async () => {
    expect((await post("/api/careers", application())).status).toBe(200);
    expect(await keys("resumes/")).toHaveLength(1);
    const link = emails[0].text.match(/https:\S+/)[0];
    const response = await call(new Request(link));
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Disposition")).toBe('attachment; filename="My CV _final_.pdf"');
    expect(await response.text()).toMatch(/^%PDF-1.7/);
  });

  it("builds the resume link from the address the form was used on", async () => {
    const site = "https://techpulsesoft.example.workers.dev";
    expect((await post("/api/careers", application(), { Origin: site }, site)).status).toBe(200);
    expect(emails[0].text).toContain(`${site}/api/resumes/`);
  });

  it("accepts a DOCX and a PDF of exactly 5 MB", async () => {
    const docx = new File(["PK\x03\x04....word/document.xml...."], "cv.docx");
    expect((await post("/api/careers", { ...application(), resume: docx })).status).toBe(200);
    expect((await post("/api/careers", { ...application(), resume: pdf(MAX_RESUME_BYTES) })).status).toBe(200);
    expect((await keys("resumes/")).map((k) => k.split(".")[1]).sort()).toEqual(["docx", "pdf"]);
  });

  it.each([
    ["a program renamed to .pdf", () => new File(["MZ binary"], "cv.pdf", { type: "application/pdf" })],
    ["a plain ZIP renamed to .docx", () => new File(["PK\x03\x04....notes.txt"], "cv.docx")],
    ["an empty file", () => new File([], "cv.pdf")],
    ["a file just over 5 MB", () => pdf(MAX_RESUME_BYTES + 1)],
  ])("rejects %s", async (_name, file) => {
    const response = await post("/api/careers", { ...application(), resume: file() });
    expect(response.status).toBe(422);
    expect((await response.json<any>()).errors.resume).toBeTruthy();
    expect(await keys("")).toEqual([]);
  });

  it("rejects a much larger file before reading it", async () => {
    expect((await post("/api/careers", { ...application(), resume: pdf(6 * 1024 * 1024) })).status).toBe(413);
  });

  it("requires consent and a web link for LinkedIn", async () => {
    const response = await post("/api/careers", { ...application(), consent: "", linkedin: "javascript:alert(1)" });
    expect(Object.keys((await response.json<any>()).errors)).toEqual(["linkedin", "consent"]);
  });

  it("refuses links that are unsigned, altered or expired", async () => {
    await post("/api/careers", application());
    const file = (await keys("resumes/"))[0]!.slice("resumes/".length);
    const good = await resumeLink(env, SITE, file);
    const extended = new URL(good);
    extended.searchParams.set("expires", String(Number(extended.searchParams.get("expires")) + 60));
    const expired = await resumeLink(env, SITE, file, Date.now() - 8 * 24 * 60 * 60 * 1000);
    for (const url of [`${SITE}/api/resumes/${file}`, extended.toString(), expired]) {
      expect((await call(new Request(url))).status).toBe(403);
    }
    expect((await call(new Request(good))).status).toBe(200);
  });
});
