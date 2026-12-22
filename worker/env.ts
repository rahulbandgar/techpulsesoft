export interface Env {
  SUBMISSIONS: R2Bucket;
  SITE_URL: string;
  NOTIFY_TO: string;
  NOTIFY_FROM: string;
  TURNSTILE_SECRET_KEY: string;
  RESEND_API_KEY: string;
  LINK_SIGNING_KEY: string;
}
