export function kernel(
  onResult: (value: any) => void,
  onFailure: (message: string) => void,
  signal: AbortSignal,
): Promise<(payload: object) => void>;
