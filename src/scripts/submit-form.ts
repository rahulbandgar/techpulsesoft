import { MAX_RESUME_BYTES } from "../../shared/forms";

declare global {
  interface Window {
    turnstile?: { reset(container?: Element): void };
  }
}

interface Reply {
  ok: boolean;
  message?: string;
  errors?: Record<string, string>;
}

const CONNECTION_ERROR = "We could not send this. Check your connection and try again, or email us.";

/** Sends a form in the background and shows the result, keeping what was typed if it fails. */
export function wireForm(form: HTMLFormElement): void {
  const button = form.querySelector<HTMLButtonElement>("button[type=submit]")!;
  const status = form.querySelector<HTMLElement>("[data-status]")!;
  const label = button.textContent;
  // Our own messages replace the browser's pop-ups.
  form.noValidate = true;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    status.textContent = "";
    if (showErrors(form, checkInBrowser(form))) return;

    button.disabled = true;
    button.textContent = "Sending…";
    let reply: Reply;
    try {
      const response = await fetch(form.action, { method: "POST", body: new FormData(form) });
      reply = await response.json();
    } catch {
      reply = { ok: false, message: CONNECTION_ERROR };
    }
    button.disabled = false;
    button.textContent = label;

    if (reply.ok) {
      const done = document.getElementById(form.dataset.done!)!;
      form.hidden = true;
      done.hidden = false;
      done.focus();
      return;
    }
    // A spam-check token works only once.
    window.turnstile?.reset(form.querySelector(".cf-turnstile")!);
    showErrors(form, reply.errors ?? {});
    status.textContent = reply.message ?? CONNECTION_ERROR;
  });
}

function checkInBrowser(form: HTMLFormElement): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const input of form.querySelectorAll<HTMLInputElement>("[name]")) {
    if (input.type === "file") {
      const file = input.files?.[0];
      if (!file) errors[input.name] = "Attach your resume.";
      else if (!/\.(pdf|docx)$/i.test(file.name)) errors[input.name] = "Your resume must be a PDF or DOCX file.";
      else if (file.size > MAX_RESUME_BYTES) errors[input.name] = "Choose a file of 5 MB or smaller.";
    } else if (input.type === "checkbox") {
      if (input.required && !input.checked) errors[input.name] = "Please agree so we can store your resume.";
    } else if (input.required && !input.value.trim()) {
      errors[input.name] = `${input.labels?.[0]?.textContent?.trim()} is required.`;
    } else if (!input.validity.valid) {
      errors[input.name] = input.type === "url" ? "Enter a full link that starts with https://." : "Enter a valid email address.";
    }
  }
  return errors;
}

function showErrors(form: HTMLFormElement, errors: Record<string, string>): boolean {
  let first: HTMLElement | undefined;
  for (const slot of form.querySelectorAll<HTMLElement>("[data-error-for]")) {
    const name = slot.dataset.errorFor!;
    const input = form.querySelector<HTMLElement>(`[name="${name}"]`)!;
    slot.textContent = errors[name] ?? "";
    input.setAttribute("aria-invalid", String(name in errors));
    if (name in errors) first ??= input;
  }
  first?.focus();
  return first !== undefined;
}
