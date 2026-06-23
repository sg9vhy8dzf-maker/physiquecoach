export type CookieOptions = any;

export function createBrowserClient(..._args: any[]): any {
  return {} as any;
}

export function createServerClient(..._args: any[]): any {
  return {
    auth: {
      getUser: async () => ({ data: { user: null } })
    }
  } as any;
}
