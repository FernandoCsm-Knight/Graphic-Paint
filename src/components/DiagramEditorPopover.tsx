'use client';

import type { ReactNode } from 'react';
import { LuCheck, LuX } from 'react-icons/lu';
import { useDiagramWorkspace } from '@/context/DiagramWorkspaceContext';

type DiagramEditorPopoverProps = {
    /** Screen position of the edited element (desktop only). */
    position: { x: number; y: number };
    offsetY: number;
    onCommit: () => void;
    onCancel: () => void;
    children: ReactNode;
};

/**
 * Wraps a label editor. Desktop: floats above the element. Compact: fixed at
 * the top of the screen, clear of the virtual keyboard, with explicit buttons.
 */
const DiagramEditorPopover = ({ position, offsetY, onCommit, onCancel, children }: DiagramEditorPopoverProps) => {
    const { isCompact } = useDiagramWorkspace();

    if (!isCompact) {
        return (
            <div className="fixed z-50 -translate-x-1/2" style={{ left: position.x, top: position.y - offsetY }}>
                <div className="ui-floating-card rounded-xl p-2 flex flex-col gap-1.5 shadow-xl">{children}</div>
            </div>
        );
    }

    return (
        <>
            {/* mousedown is prevented so taps do not close the keyboard first */}
            <div
                className="fixed inset-0 z-40 touch-none"
                onPointerDown={onCommit}
                onMouseDown={(event) => event.preventDefault()}
            />
            <div className="diagram-editor fixed inset-x-3 top-[4.5rem] z-50 mx-auto max-w-sm">
                <div className="ui-floating-card rounded-xl p-3 flex flex-col gap-2 shadow-xl backdrop-blur-md">
                    {children}
                    <div className="grid grid-cols-2 gap-2" onMouseDown={(event) => event.preventDefault()}>
                        <button type="button" onClick={onCancel} className="ui-button rounded-lg flex items-center justify-center gap-2 text-sm font-semibold">
                            <LuX className="ui-icon" /> Cancelar
                        </button>
                        <button type="button" onClick={onCommit} className="ui-button ui-button-active rounded-lg flex items-center justify-center gap-2 text-sm font-semibold">
                            <LuCheck className="ui-icon" /> Salvar
                        </button>
                    </div>
                </div>
            </div>
        </>
    );
};

export default DiagramEditorPopover;
