export interface Env {
  SUBMISSIONS: R2Bucket;
  NOTIFY_FROM: string;
  TURNSTILE_SECRET_KEY: string;
  RESEND_API_KEY: string;
  LINK_SIGNING_KEY: string;
  /** Inbox for inquiries and resumes. A secret because this repository is public. */
  NOTIFY_TO: string;
}
