/** The errors that have their own words under "error" in src/text/en.json. */
export const errorCodes = ['400', '401', '403', '404', '429', '500', '502', '503', '504'] as const;

export type ErrorCode = (typeof errorCodes)[number] | 'offline';

export const isErrorCode = (code: string): code is (typeof errorCodes)[number] =>
  (errorCodes as readonly string[]).includes(code);

/** The error to show for the status of an answer, where 0 means that there was none. */
export function errorFor(status: number): ErrorCode {
  if (status === 0) return 'offline';
  const code = String(status);
  if (isErrorCode(code)) return code;
  return status >= 500 ? '500' : '400';
}
