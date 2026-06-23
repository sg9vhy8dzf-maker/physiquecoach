export type NextRequest = any;

export class NextResponse {
  cookies: any;

  static next(..._args: any[]): any {
    return {} as any;
  }
}
