/** Preview-only look. Production stays on main; this branch restyles Home, Settings, Impostor, and Gembar. */
const PREVIEW_GAMES = new Set(['impostor', 'gimbar']);

export function usesPreviewLook(gameId?: string | null): boolean {
  return !!gameId && PREVIEW_GAMES.has(gameId);
}
