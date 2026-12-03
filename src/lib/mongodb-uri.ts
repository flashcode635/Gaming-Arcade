export function mongoDatabaseUri(uri: string): string {
  // The old driver selected this database explicitly, even when the URI had no path.
  return uri.replace(/^(mongodb(?:\+srv)?:\/\/[^/?#]+)(?:\/[^?#]*)?/i, '$1/neon-arcade');
}
