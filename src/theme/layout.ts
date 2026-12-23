import { useWindowDimensions } from 'react-native';

/** iPad portrait and anything wider than a large phone. */
export const WIDE_BREAKPOINT = 768;
/** Phone-authored layouts stay readable instead of stretching across a laptop. */
export const CONTENT_MAX_WIDTH = 720;

export function contentWidthFor(windowWidth: number): number {
  return windowWidth >= WIDE_BREAKPOINT
    ? Math.min(windowWidth, CONTENT_MAX_WIDTH)
    : windowWidth;
}

export function useAppLayout() {
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const wide = windowWidth >= WIDE_BREAKPOINT;
  const contentWidth = contentWidthFor(windowWidth);
  return { windowWidth, windowHeight, contentWidth, wide };
}
