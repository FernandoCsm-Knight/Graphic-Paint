import type { Point } from '@/types/geometry';

/** Finger travel (CSS px) below which a touch still counts as a tap. */
export const TOUCH_SLOP = 8;
const DOUBLE_TAP_MS = 350;
const DOUBLE_TAP_DISTANCE = 30;
const FIT_PADDING = 48;
const FIT_MAX_ZOOM = 1.25;

export type ViewTransform = { offset: Point; zoom: number };
export type Insets = { top: number; right: number; bottom: number; left: number };

const clampNumber = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/**
 * View after a two-finger gesture: the world point that was between the
 * fingers when the gesture started stays between them.
 */
export function computePinchView(
    start: ViewTransform,
    startPoints: [Point, Point],
    points: [Point, Point],
    minZoom: number,
    maxZoom: number,
): ViewTransform {
    const startDistance = Math.max(1, Math.hypot(startPoints[1].x - startPoints[0].x, startPoints[1].y - startPoints[0].y));
    const distance = Math.hypot(points[1].x - points[0].x, points[1].y - points[0].y);
    const zoom = clampNumber(start.zoom * (distance / startDistance), minZoom, maxZoom);

    const startMid = { x: (startPoints[0].x + startPoints[1].x) / 2, y: (startPoints[0].y + startPoints[1].y) / 2 };
    const mid = { x: (points[0].x + points[1].x) / 2, y: (points[0].y + points[1].y) / 2 };
    const world = { x: (startMid.x - start.offset.x) / start.zoom, y: (startMid.y - start.offset.y) / start.zoom };

    return { offset: { x: mid.x - world.x * zoom, y: mid.y - world.y * zoom }, zoom };
}

/** View that centers `points` in the part of the viewport not covered by `insets`. */
export function computeFitView(
    points: Point[],
    viewport: { width: number; height: number },
    insets: Insets,
    minZoom: number,
): ViewTransform | null {
    if (points.length === 0) return null;

    const xs = points.map((point) => point.x);
    const ys = points.map((point) => point.y);
    const minX = Math.min(...xs) - FIT_PADDING;
    const maxX = Math.max(...xs) + FIT_PADDING;
    const minY = Math.min(...ys) - FIT_PADDING;
    const maxY = Math.max(...ys) + FIT_PADDING;

    const width = Math.max(1, viewport.width - insets.left - insets.right);
    const height = Math.max(1, viewport.height - insets.top - insets.bottom);
    const zoom = clampNumber(
        Math.min(width / (maxX - minX), height / (maxY - minY)),
        minZoom,
        Math.max(minZoom, FIT_MAX_ZOOM),
    );

    return {
        offset: {
            x: insets.left + width / 2 - ((minX + maxX) / 2) * zoom,
            y: insets.top + height / 2 - ((minY + maxY) / 2) * zoom,
        },
        zoom,
    };
}

/**
 * Detects double taps. Native `dblclick` is not reliable on touch (iOS), so
 * touch input goes through this instead. `key` is the tapped element.
 */
export function createTapTracker() {
    let last: { key: string; point: Point; time: number } | null = null;

    return (key: string, point: Point, time: number): boolean => {
        const isDouble = last !== null
            && last.key === key
            && time - last.time <= DOUBLE_TAP_MS
            && Math.hypot(point.x - last.point.x, point.y - last.point.y) <= DOUBLE_TAP_DISTANCE;
        last = isDouble ? null : { key, point, time };
        return isDouble;
    };
}

/** First `${prefix}${n}` not used yet (saved diagrams already contain n1, n2, …). */
export function nextFreeId(prefix: string, existing: Record<string, unknown>): string {
    let n = Object.keys(existing).length + 1;
    while (`${prefix}${n}` in existing) n += 1;
    return `${prefix}${n}`;
}
