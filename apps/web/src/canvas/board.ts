/** Board dimensions in user units. Layout coordinates are stored in this space, so
    the same graph looks identical on any screen size. */
export const VIEW_W = 1440;
export const VIEW_H = 640;

export interface BoardViewBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Expand the logical 1440×640 board to the stage aspect ratio instead of
 * letterboxing it. Coordinates stay in board user units; the extra area is
 * split evenly around the board so panning/zoom math is unchanged.
 */
export function boardViewBox(stage: { width: number; height: number }): BoardViewBox {
  if (stage.width <= 0 || stage.height <= 0) {
    return { x: 0, y: 0, width: VIEW_W, height: VIEW_H };
  }
  const stageAspect = stage.width / stage.height;
  const boardAspect = VIEW_W / VIEW_H;
  const width = stageAspect > boardAspect ? VIEW_H * stageAspect : VIEW_W;
  const height = stageAspect > boardAspect ? VIEW_H : VIEW_W / stageAspect;
  return {
    x: (VIEW_W - width) / 2,
    y: (VIEW_H - height) / 2,
    width,
    height,
  };
}
