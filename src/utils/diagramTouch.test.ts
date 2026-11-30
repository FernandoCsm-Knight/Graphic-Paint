import { describe, expect, it } from 'vitest';
import { computeFitView, computePinchView, createTapTracker, nextFreeId } from './diagramTouch';

describe('computePinchView', () => {
    const start = { offset: { x: -100, y: -50 }, zoom: 1 };

    it('keeps the world point between the fingers in place while zooming', () => {
        const view = computePinchView(start, [{ x: 100, y: 200 }, { x: 200, y: 200 }], [{ x: 50, y: 200 }, { x: 250, y: 200 }], 0.35, 3);
        expect(view.zoom).toBe(2);
        expect((150 - view.offset.x) / view.zoom).toBeCloseTo(250);
        expect((200 - view.offset.y) / view.zoom).toBeCloseTo(250);
    });

    it('pans when both fingers move together', () => {
        const view = computePinchView(start, [{ x: 100, y: 200 }, { x: 200, y: 200 }], [{ x: 130, y: 180 }, { x: 230, y: 180 }], 0.35, 3);
        expect(view).toEqual({ offset: { x: -70, y: -70 }, zoom: 1 });
    });

    it('respects zoom limits, even when fingers start at the same point', () => {
        const same = { x: 100, y: 100 };
        expect(computePinchView(start, [same, same], [{ x: 0, y: 0 }, { x: 300, y: 300 }], 0.5, 3).zoom).toBe(3);
        expect(computePinchView(start, [{ x: 0, y: 0 }, { x: 300, y: 0 }], [same, same], 0.5, 3).zoom).toBe(0.5);
    });
});

describe('computeFitView', () => {
    const insets = { top: 80, right: 0, bottom: 120, left: 0 };

    it('centers the content in the uncovered area', () => {
        const view = computeFitView([{ x: 500, y: 500 }, { x: 900, y: 700 }], { width: 390, height: 760 }, insets, 0.35)!;
        expect(700 * view.zoom + view.offset.x).toBeCloseTo(195);
        expect(600 * view.zoom + view.offset.y).toBeCloseTo(80 + 560 / 2);
        expect(500 * view.zoom + view.offset.x).toBeGreaterThan(0);
        expect(900 * view.zoom + view.offset.x).toBeLessThan(390);
    });

    it('does nothing when empty and does not over-zoom a single point', () => {
        expect(computeFitView([], { width: 390, height: 760 }, insets, 0.35)).toBeNull();
        expect(computeFitView([{ x: 9, y: 9 }], { width: 390, height: 760 }, insets, 0.35)!.zoom).toBe(1.25);
    });
});

describe('createTapTracker', () => {
    const p = { x: 10, y: 10 };

    it('detects two quick taps on the same target, and not a third', () => {
        const tap = createTapTracker();
        expect(tap('n1', p, 0)).toBe(false);
        expect(tap('n1', p, 200)).toBe(true);
        expect(tap('n1', p, 300)).toBe(false);
    });

    it('ignores slow, distant or different-target taps', () => {
        const tap = createTapTracker();
        tap('n1', p, 0);
        expect(tap('n1', p, 500)).toBe(false);
        expect(tap('n2', p, 600)).toBe(false);
        expect(tap('n2', { x: 90, y: 10 }, 700)).toBe(false);
    });
});

describe('nextFreeId', () => {
    it('never reuses an id that is already in the diagram', () => {
        expect(nextFreeId('n', {})).toBe('n1');
        expect(nextFreeId('n', { n1: 0, n2: 0 })).toBe('n3');
        expect(nextFreeId('n', { n2: 0, n3: 0 })).toBe('n4');
    });
});
