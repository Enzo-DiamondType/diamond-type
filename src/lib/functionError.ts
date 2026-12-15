export async function getFunctionErrorMessage(
  error: unknown,
  fallback: string,
): Promise<string> {
  if (error && typeof error === 'object' && 'context' in error) {
    const context = (error as { context?: unknown }).context
    if (context instanceof Response) {
      try {
        const payload: unknown = await context.clone().json()
        if (payload && typeof payload === 'object') {
          if ('error' in payload && typeof payload.error === 'string') return payload.error
          if ('message' in payload && typeof payload.message === 'string') return payload.message
        }
      } catch {
        // Some network errors do not include a JSON response body.
      }
    }
  }

  return error instanceof Error && error.message.trim()
    ? error.message
    : fallback
}
