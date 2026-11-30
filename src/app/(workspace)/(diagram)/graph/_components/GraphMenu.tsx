'use client';

import { LuPencil, LuTrash2 } from 'react-icons/lu';
import DiagramMenu from '@/components/DiagramMenu';
import WorkspaceToolButton from '@/components/WorkspaceToolButton';
import { useDiagramWorkspace } from '@/context/DiagramWorkspaceContext';
import { useGraphContext } from '../_context/GraphContext';

const exportSvg = () => {
    const svg = document.querySelector<SVGSVGElement>('.graph-svg');
    if (!svg) return;
    const serializer = new XMLSerializer();
    const blob = new Blob([serializer.serializeToString(svg)], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'graph.svg';
    a.click();
    URL.revokeObjectURL(url);
};

const GraphMenu = () => {
    const { state, dispatch } = useGraphContext();
    const { directed, snapToGrid, nodes, edges, edgeSourceId, showSimulation, selectedNodeId, selectedEdgeId, selectingFor } = state;
    const { tool } = useDiagramWorkspace();

    const nodeCount = Object.keys(nodes).length;
    const edgeCount = Object.keys(edges).length;

    const selectedNode = selectedNodeId ? nodes[selectedNodeId] : null;
    const selectedEdge = selectedEdgeId ? edges[selectedEdgeId] : null;
    const selectedId = selectedNode?.id ?? selectedEdge?.id;

    const touchHint = selectingFor !== 'none'
        ? `Toque no vértice ${selectingFor === 'startNode' ? 'inicial' : 'final'}`
        : edgeSourceId
            ? `Toque no vértice de destino (origem: ${nodes[edgeSourceId]?.label ?? '?'})`
            : tool === 'connect'
                ? 'Toque no vértice de origem'
                : tool === 'add'
                    ? 'Toque na tela para criar vértices'
                    : nodeCount === 0
                        ? 'Escolha “Vértice” para começar'
                        : undefined;

    return (
        <DiagramMenu
            title="Graph"
            subtitle={`${nodeCount} ${nodeCount === 1 ? 'vértice' : 'vértices'} · ${edgeCount} ${edgeCount === 1 ? 'aresta' : 'arestas'}`}
            badge={directed ? 'Digrafo' : 'Grafo'}
            segments={[
                { label: 'Grafo', active: !directed, onClick: () => dispatch({ type: 'SET_DIRECTED', value: false }) },
                { label: 'Digrafo', active: directed, onClick: () => dispatch({ type: 'SET_DIRECTED', value: true }) },
            ]}
            snapToGrid={snapToGrid}
            onSnapToggle={() => dispatch({ type: 'SET_SNAP_TO_GRID', value: !snapToGrid })}
            onClear={() => {
                if (nodeCount === 0 || window.confirm('Limpar o grafo?')) {
                    dispatch({ type: 'CLEAR_GRAPH' });
                }
            }}
            onExport={exportSvg}
            showSimulation={showSimulation}
            onSimulationToggle={() => dispatch({ type: 'SET_SHOW_SIMULATION', value: !showSimulation })}
            hint={edgeSourceId ? (
                <div className="ui-menu-title-badge rounded-lg px-3 py-1.5 text-xs text-center">
                    Clique direito em outro vértice para criar aresta
                </div>
            ) : undefined}
            compact={{
                addLabel: 'Vértice',
                hint: touchHint,
                onToolChange: () => {
                    dispatch({ type: 'CANCEL_EDGE' });
                    dispatch({ type: 'SET_SELECTING_FOR', target: 'none' });
                },
                getPoints: () => Object.values(nodes),
                selection: selectedId && selectingFor === 'none' && tool !== 'connect' ? (
                    <>
                        <span className="ui-panel-text min-w-0 flex-1 truncate px-2 text-sm font-semibold">
                            {selectedNode
                                ? `Vértice ${selectedNode.label}`
                                : `${nodes[selectedEdge!.source]?.label} ${directed ? '→' : '—'} ${nodes[selectedEdge!.target]?.label}`}
                        </span>
                        <WorkspaceToolButton
                            ariaLabel={selectedNode ? 'Renomear vértice' : 'Editar peso'}
                            onClick={() => dispatch(selectedNode
                                ? { type: 'SET_EDITING_NODE', id: selectedId }
                                : { type: 'SET_EDITING_EDGE', id: selectedId })}
                            className="flex items-center gap-1.5 px-3 text-xs font-semibold"
                        >
                            <LuPencil className="workspace-icon" /> {selectedNode ? 'Nome' : 'Peso'}
                        </WorkspaceToolButton>
                        <WorkspaceToolButton
                            ariaLabel={selectedNode ? 'Excluir vértice' : 'Excluir aresta'}
                            onClick={() => dispatch(selectedNode
                                ? { type: 'DELETE_NODE', id: selectedId }
                                : { type: 'DELETE_EDGE', id: selectedId })}
                            className="flex items-center px-3"
                        >
                            <LuTrash2 className="workspace-icon" />
                        </WorkspaceToolButton>
                    </>
                ) : undefined,
                help: (
                    <>
                        <span className="block">Vértice: toque na tela para criar</span>
                        <span className="block">Ligar: toque na origem e depois no destino</span>
                        <span className="block">Mover: arraste um vértice, ou a tela vazia</span>
                        <span className="block">Dois dedos: zoom</span>
                        <span className="block">Toque para selecionar, toque duplo para editar</span>
                    </>
                ),
            }}
            helpContent={
                <>
                    <span className="block">🖱 Duplo-clique → criar vértice</span>
                    <span className="block">🖱 Clique → selecionar</span>
                    <span className="block">🖱 Direito → criar aresta</span>
                    <span className="block">🖱 Roda → zoom no cursor</span>
                    <span className="block">🖱 Botão do meio / Pan → mover viewport</span>
                    <span className="block">🖱 Duplo-clique no elem. → editar</span>
                    <span className="block">⌨ Delete → remover seleção</span>
                </>
            }
        />
    );
};

export default GraphMenu;
