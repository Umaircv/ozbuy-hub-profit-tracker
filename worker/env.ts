export interface Env {
  ASSETS: Fetcher;
  OPENAI_MODEL: string;
  LOGIN_LIMIT?: { limit(o: { key: string }): Promise<{ success: boolean }> };
  AI_LIMIT?: { limit(o: { key: string }): Promise<{ success: boolean }> };
  // Secrets
  SHEET_ID?: string; // kept out of the repo: the sheet holds customer details
  DASHBOARD_USERS?: string; // {"Name": "password", ...}
  SESSION_SECRET?: string;
  GOOGLE_SERVICE_ACCOUNT?: string; // the whole JSON key file
  OPENAI_API_KEY?: string;
  // Test overrides
  GOOGLE_API_BASE?: string;
  OPENAI_BASE_URL?: string;
}
