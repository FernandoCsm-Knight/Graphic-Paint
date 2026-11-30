'use client';

import { createContext, useContext } from 'react';
import type {
    RefObject,
} from 'react';
import type { PointerEvent } from 'react';
import type { Point } from '@/types/geometry';

/** What a tap does. Desktop is always in 'select' (mouse buttons do the rest). */
export type DiagramTool = 'select' | 'add' | 'connect';

/** Input state the D3 hooks read inside event handlers. */
export type DiagramInputRefs = {
    isPanModeActiveRef: RefObject<boolean>;
    isPanningRef: RefObject<boolean>;
    isMultiTouchRef: RefObject<boolean>;
    lastPointerTypeRef: RefObject<string>;
    toolRef: RefObject<DiagramTool>;
    isCompactRef: RefObject<boolean>;
};

export type DiagramWorkspaceOptions = {
    gridSize?: number;
    menuSelector?: string;
    svgClassName?: string;
};

export type DiagramWorkspaceSurface = {
    svgRef: RefObject<SVGSVGElement | null>;
    viewportSize: { width: number; height: number };
    viewOffset: { x: number; y: number };
    zoom: number;
    inputRefs: DiagramInputRefs;
    isCompact: boolean;
    tool: DiagramTool;
    setTool: (tool: DiagramTool) => void;
    /** Bottom dock where compact panels are rendered. */
    dockElement: HTMLDivElement | null;
    fitToPoints: (points: Point[]) => void;
    onPointerDown: (event: PointerEvent<Element>) => boolean;
    onPointerMove: (event: PointerEvent<Element>) => boolean;
    onPointerUp: (event?: PointerEvent<Element>) => boolean;
};

export const DiagramWorkspaceSurfaceContext = createContext<DiagramWorkspaceSurface | null>(null);

export function useDiagramWorkspace(): DiagramWorkspaceSurface {
    const surfaceContext = useContext(DiagramWorkspaceSurfaceContext);

    if (!surfaceContext) {
        throw new Error('useDiagramWorkspace must be used within DiagramWorkspaceSurfaceProvider');
    }

    return surfaceContext;
}
