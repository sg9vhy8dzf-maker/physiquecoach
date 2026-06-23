export function redirect(..._args: any[]): never {
  throw new Error("redirect is not executable in the typecheck shim");
}

export function usePathname(): string {
  return "";
}

export function useRouter(): any {
  return {} as any;
}
