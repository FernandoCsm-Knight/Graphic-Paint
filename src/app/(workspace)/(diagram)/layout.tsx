'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent, ReactNode } from 'react';
import { useSelectedLayoutSegment } from 'next/navigation';
import { useWorkspaceContext } from '@/context/WorkspaceContext';
import {
    type DiagramInputRefs,
    type DiagramTool,
    type DiagramWorkspaceOptions,
} from '@/context/DiagramWorkspaceContext';
import {
    DiagramWorkspaceSurfaceProvider,
} from '@/context/providers/DiagramWorkspaceProvider';
import { useWorkspaceShell, type WorkspaceShellOptions } from '@/context/WorkspaceShellContext';
import { useIsCompact } from '@/hooks/useIsCompact';
import useTouchPanZoom from '@/hooks/useTouchPanZoom';
import useWorkspacePanZoom from '@/hooks/useWorkspacePanZoom';
import useWorkspaceViewport from '@/hooks/useWorkspaceViewport';
import type { Point } from '@/types/geometry';
import { computeFitView } from '@/utils/diagramTouch';
import { STANDARD_GRID_SIZE } from '@/utils/workspaceGrid';

const DRAGGABLE_SELECTOR = '.node-group, .state-group';
const TOPBAR_HEIGHT = 76;

type DiagramRouteLayoutProps = {
    children: ReactNode;
};

export default function DiagramRouteLayout({ children }: DiagramRouteLayoutProps) {
    const svgRef = useRef<SVGSVGElement>(null);
    const isPanModeActiveRef = useRef(false);
    const isPanningRef = useRef(false);
    const isMultiTouchRef = useRef(false);
    const lastPointerTypeRef = useRef('mouse');
    const toolRef = useRef<DiagramTool>('select');
    const isCompactRef = useRef(false);
    const isCompact = useIsCompact();
    const [selectedTool, setTool] = useState<DiagramTool>('select');
    const tool: DiagramTool = isCompact ? selectedTool : 'select';
    const [dockElement, setDockElement] = useState<HTMLDivElement | null>(null);
    const [viewportSize, setViewportSize] = useState({ width: 0, height: 0 });
    const segment = useSelectedLayoutSegment();

    const {
        containerRef,
        viewOffset,
        setViewOffset,
        zoom,
        setZoom,
        worldSize,
        setWorldSize,
        isPanModeActive,
        setPanModeActive,
        setCanvasPanning,
    } = useWorkspaceContext();

    const diagramOptions = useMemo<DiagramWorkspaceOptions>(() => {
        switch (segment) {
            case 'graph':
                return {
                    menuSelector: '[data-graph-menu]',
                    svgClassName: 'graph-svg',
                };
            case 'automaton':
                return {
                    menuSelector: '[data-automaton-menu]',
                    svgClassName: 'automaton-svg',
                };
            default:
                return {};
        }
    }, [segment]);

    const {
        gridSize = STANDARD_GRID_SIZE,
        menuSelector = '',
        svgClassName = 'diagram-svg',
    } = diagramOptions;

    useEffect(() => {
        isPanModeActiveRef.current = isPanModeActive;
        toolRef.current = tool;
        isCompactRef.current = isCompact;
    }, [isCompact, isPanModeActive, tool]);

    // Compact mode has no pan button (a finger on the canvas pans), so it must
    // not inherit pan mode from another module or layout.
    useEffect(() => {
        if (isCompact) setPanModeActive(false);
    }, [isCompact, setPanModeActive]);

    // Panels open on pointerup, under the finger. Without this, the click the
    // browser synthesizes after the touch would press a button of that panel.
    useEffect(() => {
        const svg = svgRef.current;
        if (!svg) return;
        const suppressGhostClick = (event: TouchEvent) => {
            if (event.cancelable) event.preventDefault();
        };
        svg.addEventListener('touchend', suppressGhostClick, { capture: true, passive: false });
        return () => svg.removeEventListener('touchend', suppressGhostClick, { capture: true });
    }, []);

    const [prevSegment, setPrevSegment] = useState(segment);
    if (prevSegment !== segment) {
        setPrevSegment(segment);
        setTool('select');
    }

    const getWorldSize = useCallback(() => worldSize, [worldSize]);
    const { getViewportSize, clampViewOffset, getMinAllowedZoom } = useWorkspaceViewport({
        containerRef,
        zoom,
        getWorldSize,
    });

    const { onPointerDown, onPointerMove, onPointerUp, handleWheel, growWorld } = useWorkspacePanZoom({
        interactionRef: svgRef,
        containerRef,
        viewOffset,
        setViewOffset,
        zoom,
        setZoom,
        worldSize,
        setWorldSize,
        setIsPanning: (value: boolean) => {
            isPanningRef.current = value;
            setCanvasPanning(value);
        },
        isPanModeActive,
        getViewportSize,
        clampViewOffset,
        getMinAllowedZoom,
    });

    const {
        onPointerDown: onTouchDown,
        onPointerMove: onTouchMove,
        onPointerUp: onTouchUp,
    } = useTouchPanZoom({
        containerRef,
        viewOffset,
        setViewOffset,
        zoom,
        setZoom,
        draggableSelector: DRAGGABLE_SELECTOR,
        isPanModeActive,
        isPanningRef,
        isMultiTouchRef,
        setCanvasPanning,
        growWorld,
        clampViewOffset,
        getMinAllowedZoom,
    });

    const fitToPoints = useCallback((points: Point[]) => {
        const viewport = getViewportSize();
        const dock = dockElement?.getBoundingClientRect();
        // In landscape the dock is a side column; otherwise it covers the bottom.
        const isSideDock = dock !== undefined && dock.width < viewport.width * 0.8 && viewport.height <= 500;
        const view = computeFitView(points, viewport, {
            top: TOPBAR_HEIGHT,
            left: 0,
            right: isSideDock ? dock.width : 0,
            bottom: dock && !isSideDock ? dock.height : 0,
        }, getMinAllowedZoom());
        if (!view) return;

        const world = growWorld(view.offset, view.zoom);
        setZoom(view.zoom);
        setViewOffset(clampViewOffset(view.offset, undefined, undefined, world.width, world.height, view.zoom));
    }, [clampViewOffset, dockElement, getMinAllowedZoom, getViewportSize, growWorld, setViewOffset, setZoom]);

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        const MIN_WORLD_WIDTH = 2400;
        const MIN_WORLD_HEIGHT = 1600;
        const WORLD_SCALE_FACTOR = 2;

        const syncWorkspaceBounds = () => {
            const viewportWidth = Math.max(1, Math.floor(container.clientWidth));
            const viewportHeight = Math.max(1, Math.floor(container.clientHeight));
            const nextWorldWidth = Math.max(MIN_WORLD_WIDTH, worldSize.width, Math.ceil(viewportWidth * WORLD_SCALE_FACTOR));
            const nextWorldHeight = Math.max(MIN_WORLD_HEIGHT, worldSize.height, Math.ceil(viewportHeight * WORLD_SCALE_FACTOR));

            setViewportSize((previous) =>
                previous.width === viewportWidth && previous.height === viewportHeight
                    ? previous
                    : { width: viewportWidth, height: viewportHeight }
            );

            if (nextWorldWidth !== worldSize.width || nextWorldHeight !== worldSize.height) {
                setWorldSize((previous) => ({
                    width: Math.max(previous.width, nextWorldWidth),
                    height: Math.max(previous.height, nextWorldHeight),
                }));
            }

            setViewOffset((previous) => {
                const next = clampViewOffset(
                    previous,
                    viewportWidth,
                    viewportHeight,
                    nextWorldWidth,
                    nextWorldHeight,
                );
                return next.x === previous.x && next.y === previous.y ? previous : next;
            });
        };

        syncWorkspaceBounds();
        const observer = new ResizeObserver(() => syncWorkspaceBounds());
        observer.observe(container);

        return () => observer.disconnect();
    }, [clampViewOffset, containerRef, setViewOffset, setWorldSize, worldSize.height, worldSize.width]);

    const badge = `${viewportSize.width} x ${viewportSize.height} · ${Math.round(zoom * 100)}%`;
    const gridCellSize = Math.max(1, gridSize * zoom);
    const gridOffsetX = ((viewOffset.x % gridCellSize) + gridCellSize) % gridCellSize;
    const gridOffsetY = ((viewOffset.y % gridCellSize) + gridCellSize) % gridCellSize;

    const shellOptions = useMemo<WorkspaceShellOptions>(() => ({
        onWheel: (event) => {
            if (menuSelector && (event.target as HTMLElement).closest(menuSelector)) return;
            handleWheel(event);
        },
        badge: isCompact ? undefined : badge,
    }), [badge, handleWheel, isCompact, menuSelector]);

    useWorkspaceShell(shellOptions);

    const inputRefs = useMemo<DiagramInputRefs>(() => ({
        isPanModeActiveRef,
        isPanningRef,
        isMultiTouchRef,
        lastPointerTypeRef,
        toolRef,
        isCompactRef,
    }), []);

    const surface = useMemo(() => ({
        svgRef,
        viewportSize,
        viewOffset,
        zoom,
        inputRefs,
        isCompact,
        tool,
        setTool,
        dockElement,
        fitToPoints,
        onPointerDown,
        onPointerMove,
        onPointerUp,
    }), [dockElement, fitToPoints, inputRefs, isCompact, onPointerDown, onPointerMove, onPointerUp, tool, viewOffset, viewportSize, zoom]);

    return (
        <DiagramWorkspaceSurfaceProvider value={surface}>
            <div className="absolute inset-0 overflow-hidden">
                <div
                    aria-hidden="true"
                    className="absolute inset-0 pointer-events-none"
                    style={{
                        backgroundImage: `
                            linear-gradient(to right, var(--workspace-grid-line) 1px, transparent 1px),
                            linear-gradient(to bottom, var(--workspace-grid-line) 1px, transparent 1px)
                        `,
                        backgroundSize: `${gridCellSize}px ${gridCellSize}px`,
                        backgroundPosition: `${gridOffsetX}px ${gridOffsetY}px`,
                    }}
                />
                <svg
                    ref={svgRef}
                    className={`${svgClassName} absolute inset-0 block h-full w-full touch-none select-none`}
                    onMouseDown={(event) => {
                        if (event.button === 1) event.preventDefault();
                    }}
                    onPointerDownCapture={(event: PointerEvent<SVGSVGElement>) => {
                        lastPointerTypeRef.current = event.pointerType;
                        // Touch does not move focus here: close the keyboard explicitly.
                        if (event.pointerType !== 'mouse' && document.activeElement instanceof HTMLElement) document.activeElement.blur();
                        const handle = event.pointerType === 'mouse' ? onPointerDown : onTouchDown;
                        if (handle(event)) event.stopPropagation();
                    }}
                    onPointerMoveCapture={(event: PointerEvent<SVGSVGElement>) => {
                        const handle = event.pointerType === 'mouse' ? onPointerMove : onTouchMove;
                        if (handle(event)) event.stopPropagation();
                    }}
                    onPointerUpCapture={(event: PointerEvent<SVGSVGElement>) => {
                        const handle = event.pointerType === 'mouse' ? onPointerUp : onTouchUp;
                        if (handle(event)) event.stopPropagation();
                    }}
                    onPointerCancelCapture={(event: PointerEvent<SVGSVGElement>) => {
                        const handle = event.pointerType === 'mouse' ? onPointerUp : onTouchUp;
                        if (handle(event)) event.stopPropagation();
                    }}
                />
            </div>
            {children}
            {isCompact && <div ref={setDockElement} data-graph-menu data-automaton-menu className="diagram-dock" />}
        </DiagramWorkspaceSurfaceProvider>
    );
}
