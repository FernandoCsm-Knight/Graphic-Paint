'use client';

import { useState, type ReactNode } from 'react';
import type { IconType } from 'react-icons';
import { LuCirclePlus, LuDownload, LuEllipsis, LuGrid2X2, LuMaximize, LuMousePointer2, LuPlay, LuSpline, LuTrash2 } from 'react-icons/lu';
import type { DiagramTool } from '@/context/DiagramWorkspaceContext';
import { useDiagramWorkspace } from '@/context/DiagramWorkspaceContext';
import type { Point } from '@/types/geometry';
import DiagramDockPanel from './DiagramDock';
import type { DiagramMenuProps } from './DiagramMenu';
import MenuTitleCard from './MenuTitleCard';
import WorkspaceToolButton from './WorkspaceToolButton';

export type CompactMenuOptions = {
    /** Toolbar label of the "create element" tool. */
    addLabel: string;
    /** Instruction for the active tool. */
    hint?: ReactNode;
    /** Called when a tool is picked, to drop a half-made connection. */
    onToolChange: (tool: DiagramTool) => void;
    /** Points framed by "Centrar". */
    getPoints: () => Point[];
    /** Actions for the selected element. */
    selection?: ReactNode;
    help: ReactNode;
};

type ToolbarButtonProps = { icon: IconType; label: string; active?: boolean; onClick: () => void };

const ToolbarButton = ({ icon: Icon, label, active = false, onClick }: ToolbarButtonProps) => (
    <button
        type="button"
        onClick={onClick}
        aria-pressed={active}
        className={`workspace-tool-button rounded-lg flex min-w-0 flex-col items-center justify-center gap-0.5 py-1.5 ${active ? 'workspace-tool-button-active' : ''}`}
    >
        <Icon className="workspace-icon" />
        <span className="max-w-full truncate text-[0.625rem] font-semibold leading-tight">{label}</span>
    </button>
);

type CompactDiagramMenuProps = DiagramMenuProps & { compact: CompactMenuOptions };

const CompactDiagramMenu = ({
    title,
    subtitle,
    badge,
    segments,
    snapToGrid,
    onSnapToggle,
    onClear,
    onExport,
    showSimulation,
    onSimulationToggle,
    compact,
}: CompactDiagramMenuProps) => {
    const { tool, setTool, fitToPoints } = useDiagramWorkspace();
    const [showMore, setShowMore] = useState(false);

    const pickTool = (next: DiagramTool) => {
        setTool(next);
        setShowMore(false);
        compact.onToolChange(next);
    };

    return (
        <>
            {compact.hint && !showMore && (
                <DiagramDockPanel slot="hint" className="px-3 py-1.5 text-center text-xs ui-panel-text">
                    <span role="status">{compact.hint}</span>
                </DiagramDockPanel>
            )}

            {compact.selection && !showMore && (
                <DiagramDockPanel slot="selection" className="p-1.5">
                    <div className="flex items-center gap-1.5">{compact.selection}</div>
                </DiagramDockPanel>
            )}

            {showMore && (
                <DiagramDockPanel slot="more" className="flex flex-col gap-2 p-2">
                    <MenuTitleCard title={title} subtitle={subtitle} badge={badge} segments={segments} />
                    <div className="grid grid-cols-3 gap-2">
                        <WorkspaceToolButton ariaLabel="Snap to grid" stayActive active={snapToGrid} onClick={onSnapToggle} className="flex items-center justify-center gap-1.5 text-xs font-semibold">
                            <LuGrid2X2 className="workspace-icon" /> Snap
                        </WorkspaceToolButton>
                        <WorkspaceToolButton ariaLabel="Exportar SVG" onClick={onExport} className="flex items-center justify-center gap-1.5 text-xs font-semibold">
                            <LuDownload className="workspace-icon" /> Exportar
                        </WorkspaceToolButton>
                        <WorkspaceToolButton ariaLabel="Limpar diagrama" onClick={onClear} className="flex items-center justify-center gap-1.5 text-xs font-semibold">
                            <LuTrash2 className="workspace-icon" /> Limpar
                        </WorkspaceToolButton>
                    </div>
                    <div className="ui-menu-title-card ui-panel-muted rounded-xl px-3 py-2 text-xs leading-relaxed">
                        {compact.help}
                    </div>
                </DiagramDockPanel>
            )}

            <DiagramDockPanel slot="toolbar" className="p-1.5">
                <div role="toolbar" aria-label="Ferramentas do diagrama" className="grid grid-cols-6 gap-1">
                    <ToolbarButton icon={LuMousePointer2} label="Mover" active={tool === 'select'} onClick={() => pickTool('select')} />
                    <ToolbarButton icon={LuCirclePlus} label={compact.addLabel} active={tool === 'add'} onClick={() => pickTool('add')} />
                    <ToolbarButton icon={LuSpline} label="Ligar" active={tool === 'connect'} onClick={() => pickTool('connect')} />
                    <ToolbarButton icon={LuMaximize} label="Centrar" onClick={() => fitToPoints(compact.getPoints())} />
                    <ToolbarButton
                        icon={LuPlay}
                        label="Simular"
                        active={showSimulation}
                        onClick={() => {
                            setShowMore(false);
                            onSimulationToggle();
                        }}
                    />
                    <ToolbarButton icon={LuEllipsis} label="Mais" active={showMore} onClick={() => setShowMore(!showMore)} />
                </div>
            </DiagramDockPanel>
        </>
    );
};

export default CompactDiagramMenu;
