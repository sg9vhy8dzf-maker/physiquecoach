declare module "@supabase/ssr" {
  export interface CookieOptions {
    domain?: string;
    expires?: Date;
    httpOnly?: boolean;
    maxAge?: number;
    path?: string;
    sameSite?: "lax" | "strict" | "none" | boolean;
    secure?: boolean;
  }

  export function createBrowserClient(
    supabaseUrl: string,
    supabaseAnonKey: string,
    options?: Record<string, unknown>
  ): any;

  export function createServerClient(
    supabaseUrl: string,
    supabaseAnonKey: string,
    options?: Record<string, unknown>
  ): any;
}
