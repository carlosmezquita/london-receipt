// Cloudflare HTTP Analytics counts these fixed paths. Never include offer state.
export const events = [
  'compare', 'breakdown', 'examples', 'guide', 'copy', 'download', 'share-x',
] as const;
