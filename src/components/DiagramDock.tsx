'use client';

import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useDiagramWorkspace } from '@/context/DiagramWorkspaceContext';

type DockSlot = 'hint' | 'selection' | 'stack' | 'simulation' | 'more' | 'toolbar';

type DiagramDockPanelProps = {
    /** Fixes the vertical order in the dock, whoever renders the panel. */
    slot: DockSlot;
    className?: string;
    children: ReactNode;
};

/** Renders a panel inside the bottom dock used on phones and tablets. */
const DiagramDockPanel = ({ slot, className = '', children }: DiagramDockPanelProps) => {
    const { dockElement } = useDiagramWorkspace();
    if (!dockElement) return null;

    return createPortal(
        <section data-dock-slot={slot} className={`ui-floating-card rounded-xl backdrop-blur-md ${className}`.trim()}>
            {children}
        </section>,
        dockElement,
    );
};

export default DiagramDockPanel;
