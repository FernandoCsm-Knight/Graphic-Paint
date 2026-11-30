import { useCallback, useRef } from 'react';
import type { Dispatch, PointerEvent, RefObject, SetStateAction } from 'react';
import type { Point } from '@/types/geometry';
import { TOUCH_SLOP, computePinchView, type ViewTransform } from '@/utils/diagramTouch';
import { MAX_ZOOM } from './useWorkspaceViewport';

type Size = { width: number; height: number };

type TouchPanZoomInput = {
    containerRef: RefObject<HTMLElement | null>;
    viewOffset: Point;
    setViewOffset: Dispatch<SetStateAction<Point>>;
    zoom: number;
    setZoom: (value: number) => void;
    /** Elements one finger drags by itself instead of panning the view. */
    draggableSelector: string;
    isPanModeActive: boolean;
    isPanningRef: RefObject<boolean>;
    /** True from the second finger down until the last one is lifted. */
    isMultiTouchRef: RefObject<boolean>;
    setCanvasPanning: (value: boolean) => void;
    growWorld: (candidate: Point, zoomLevel?: number) => Size;
    clampViewOffset: (next: Point, vw?: number, vh?: number, ww?: number, wh?: number, zoomLevel?: number) => Point;
    getMinAllowedZoom: () => number;
};

type Gesture =
    | { mode: 'pending'; id: number; start: Point; canPan: boolean }
    | { mode: 'pan'; id: number; start: Point; origin: Point }
    | { mode: 'pinch'; ids: [number, number]; startPoints: [Point, Point]; startView: ViewTransform };

/**
 * One finger on the canvas pans, two fingers pan and zoom. Handlers return
 * true when they consumed the event (taps and node drags are left alone).
 */
const useTouchPanZoom = ({
    containerRef,
    viewOffset,
    setViewOffset,
    zoom,
    setZoom,
    draggableSelector,
    isPanModeActive,
    isPanningRef,
    isMultiTouchRef,
    setCanvasPanning,
    growWorld,
    clampViewOffset,
    getMinAllowedZoom,
}: TouchPanZoomInput) => {
    const pointersRef = useRef(new Map<number, Point>());
    const gestureRef = useRef<Gesture | null>(null);

    const setPanning = useCallback((value: boolean) => {
        isPanningRef.current = value;
        setCanvasPanning(value);
    }, [isPanningRef, setCanvasPanning]);

    const toLocal = useCallback((event: PointerEvent<Element>): Point => {
        const rect = containerRef.current?.getBoundingClientRect();
        return { x: event.clientX - (rect?.left ?? 0), y: event.clientY - (rect?.top ?? 0) };
    }, [containerRef]);

    const applyView = useCallback((candidate: ViewTransform) => {
        const world = growWorld(candidate.offset, candidate.zoom);
        const next = clampViewOffset(candidate.offset, undefined, undefined, world.width, world.height, candidate.zoom);
        setZoom(candidate.zoom);
        setViewOffset((previous) => (next.x === previous.x && next.y === previous.y ? previous : next));
    }, [clampViewOffset, growWorld, setViewOffset, setZoom]);

    const onPointerDown = useCallback((event: PointerEvent<Element>): boolean => {
        const pointers = pointersRef.current;
        if (event.isPrimary) {
            // A new touch sequence: forget fingers whose "up" never reached us.
            pointers.clear();
            gestureRef.current = null;
            isMultiTouchRef.current = false;
            setPanning(false);
        }

        const point = toLocal(event);
        pointers.set(event.pointerId, point);

        if (pointers.size === 1) {
            const onDraggable = (event.target as Element).closest(draggableSelector) !== null;
            gestureRef.current = {
                mode: 'pending',
                id: event.pointerId,
                start: point,
                canPan: isPanModeActive || !onDraggable,
            };
            return false;
        }

        if (pointers.size === 2) {
            const [first, second] = [...pointers.entries()];
            gestureRef.current = {
                mode: 'pinch',
                ids: [first[0], second[0]],
                startPoints: [first[1], second[1]],
                startView: { offset: viewOffset, zoom },
            };
            isMultiTouchRef.current = true;
            setPanning(true);
        }
        return true;
    }, [draggableSelector, isMultiTouchRef, isPanModeActive, setPanning, toLocal, viewOffset, zoom]);

    const onPointerMove = useCallback((event: PointerEvent<Element>): boolean => {
        const pointers = pointersRef.current;
        if (!pointers.has(event.pointerId)) return false;
        const point = toLocal(event);
        pointers.set(event.pointerId, point);

        const gesture = gestureRef.current;
        if (!gesture) return false;

        if (gesture.mode === 'pending') {
            if (!gesture.canPan || Math.hypot(point.x - gesture.start.x, point.y - gesture.start.y) < TOUCH_SLOP) return false;
            gestureRef.current = { mode: 'pan', id: gesture.id, start: point, origin: viewOffset };
            event.currentTarget.setPointerCapture(event.pointerId);
            setPanning(true);
            return true;
        }

        if (gesture.mode === 'pan') {
            if (gesture.id === event.pointerId) {
                applyView({
                    offset: {
                        x: gesture.origin.x + point.x - gesture.start.x,
                        y: gesture.origin.y + point.y - gesture.start.y,
                    },
                    zoom,
                });
            }
            return true;
        }

        const a = pointers.get(gesture.ids[0]);
        const b = pointers.get(gesture.ids[1]);
        if (a && b) applyView(computePinchView(gesture.startView, gesture.startPoints, [a, b], getMinAllowedZoom(), MAX_ZOOM));
        return true;
    }, [applyView, getMinAllowedZoom, setPanning, toLocal, viewOffset, zoom]);

    const onPointerUp = useCallback((event: PointerEvent<Element>): boolean => {
        const pointers = pointersRef.current;
        if (!pointers.delete(event.pointerId)) return false;

        const gesture = gestureRef.current;
        const consumed = gesture !== null && gesture.mode !== 'pending';

        if (pointers.size === 0) {
            gestureRef.current = null;
            if (consumed) setPanning(false);
        } else if (gesture?.mode === 'pinch' && gesture.ids.includes(event.pointerId)) {
            // Keep panning with a remaining finger, without a jump.
            const [id, point] = [...pointers.entries()][0];
            gestureRef.current = { mode: 'pan', id, start: point, origin: viewOffset };
        }
        return consumed;
    }, [setPanning, viewOffset]);

    return { onPointerDown, onPointerMove, onPointerUp };
};

export default useTouchPanZoom;
