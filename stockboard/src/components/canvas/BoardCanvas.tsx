'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
    ReactFlow,
    Background,
    Controls,
    MiniMap,
    BackgroundVariant,
    ReactFlowProvider,
    NodeMouseHandler,
    useReactFlow,
    XYPosition,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'

import { useBoardStore } from '@/lib/stores/useBoardStore'
import { useNodes } from '@/lib/hooks/useNodes'
import { TextNode } from '@/components/nodes/TextNode'
import { ImageNode } from '@/components/nodes/ImageNode'
import { Toolbar } from '@/components/canvas/Toolbar'
import { ResearchChecklist } from '@/components/canvas/ResearchChecklist'
import { StatusBar } from '@/components/canvas/StatusBar'
import { ContextMenu } from '@/components/canvas/ContextMenu'
import { SearchModal } from '@/components/canvas/SearchModal'
import { BoardMarketStrip } from '@/components/canvas/BoardMarketStrip'
import { AlertsModal } from '@/components/canvas/AlertsModal'

interface BoardCanvasProps {
    boardId: string
    boardName: string
    ticker?: string
    basePrice?: number | null
    basePriceTs?: string | null
    currency?: string | null
}

// Define custom node types
const nodeTypes = {
    text: TextNode,
    image: ImageNode,
}

function CanvasContent({ boardId, boardName, ticker, basePrice, basePriceTs, currency }: BoardCanvasProps) {
    const wrapperRef = useRef<HTMLDivElement>(null)
    const { screenToFlowPosition, setCenter } = useReactFlow()
    const {
        nodes,
        edges,
        onNodesChange,
        onEdgesChange,
        onConnect,
        setBoardInfo,
    } = useBoardStore()

    const {
        fetchNodes,
        createNode,
        createImageNode,
        saveNodePosition,
        saveNodeData,
        removeNode,
    } = useNodes(boardId)

    const initialized = useRef(false)
    const [mousePos, setMousePos] = useState<XYPosition>({ x: 0, y: 0 })
    const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null)
    const [searchOpen, setSearchOpen] = useState(false)
    const [isEditing, setIsEditing] = useState(false)
    const [isDraggingFile, setIsDraggingFile] = useState(false)
    const [alertsOpen, setAlertsOpen] = useState(false)

    // Set board info and fetch nodes on mount
    useEffect(() => {
        if (!initialized.current) {
            setBoardInfo(boardId, boardName)
            fetchNodes()
            initialized.current = true
        }
    }, [boardId, boardName, setBoardInfo, fetchNodes])

    // Track mouse position for paste/context menu
    const handleMouseMove = useCallback((e: React.MouseEvent) => {
        setMousePos({ x: e.clientX, y: e.clientY })
    }, [])

    // Focus canvas on click (essential for paste to work)
    const handleCanvasClick = useCallback(() => {
        wrapperRef.current?.focus()
        setContextMenu(null)
    }, [])

    // Global paste handler - creates image/text nodes
    const handlePaste = useCallback(
        async (e: React.ClipboardEvent) => {
            // Don't handle paste if user is editing a node
            if (isEditing) return

            const items = e.clipboardData.items
            let imageFile: File | null = null
            let textContent = ''

            // Check for images first
            for (let i = 0; i < items.length; i++) {
                if (items[i].type.startsWith('image/')) {
                    imageFile = items[i].getAsFile()
                    break
                }
            }

            // If no image, check for text
            if (!imageFile) {
                textContent = e.clipboardData.getData('text/plain')
            }

            const position = screenToFlowPosition(mousePos)

            if (imageFile) {
                e.preventDefault()
                await createImageNode(position, imageFile)
            } else if (textContent.trim()) {
                e.preventDefault()
                // Check if it's a URL - could create a link node
                const urlPattern = /^https?:\/\/[^\s]+$/
                if (urlPattern.test(textContent.trim())) {
                    // Create text node with the URL
                    const node = await createNode('text', position)
                    if (node) {
                        saveNodeData(node.id, { content: textContent.trim(), title: 'Link' })
                    }
                } else {
                    const node = await createNode('text', position)
                    if (node) {
                        saveNodeData(node.id, { content: textContent.trim() })
                    }
                }
            }
        },
        [isEditing, mousePos, screenToFlowPosition, createNode, createImageNode, saveNodeData]
    )

    // Global drop handler for images
    const handleDrop = useCallback(
        async (e: React.DragEvent) => {
            e.preventDefault()
            setIsDraggingFile(false)
            const file = e.dataTransfer.files[0]
            if (file && file.type.startsWith('image/')) {
                const position = screenToFlowPosition({ x: e.clientX, y: e.clientY })
                await createImageNode(position, file)
            }
        },
        [screenToFlowPosition, createImageNode]
    )

    const handleDragOver = useCallback((e: React.DragEvent) => {
        e.preventDefault()
        e.dataTransfer.dropEffect = 'copy'
        // Only show overlay for file drags
        if (e.dataTransfer.types.includes('Files')) {
            setIsDraggingFile(true)
        }
    }, [])

    const handleDragLeave = useCallback((e: React.DragEvent) => {
        // Only hide if leaving the canvas entirely
        if (e.relatedTarget === null || !wrapperRef.current?.contains(e.relatedTarget as Node)) {
            setIsDraggingFile(false)
        }
    }, [])

    // Keyboard shortcuts
    const handleKeyDown = useCallback(
        (e: React.KeyboardEvent) => {
            // Don't handle shortcuts if editing
            if (isEditing) return

            // Ctrl/Cmd + K = Search
            if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
                e.preventDefault()
                setSearchOpen(true)
                return
            }

            // Ctrl+N = New note at center
            if ((e.metaKey || e.ctrlKey) && (e.key === 'n' || e.key === 'N')) {
                e.preventDefault()
                const position = screenToFlowPosition(mousePos)
                createNode('text', position)
                return
            }

            // Ctrl+I = New image at center
            if ((e.metaKey || e.ctrlKey) && (e.key === 'i' || e.key === 'I')) {
                e.preventDefault()
                const position = screenToFlowPosition(mousePos)
                createNode('image', position)
                return
            }

            // Escape = Close context menu
            if (e.key === 'Escape') {
                setContextMenu(null)
                setSearchOpen(false)
            }

            // Delete / Backspace = Delete selected nodes
            if (e.key === 'Delete' || e.key === 'Backspace') {
                const selectedNodes = nodes.filter((n) => n.selected)
                if (selectedNodes.length > 0) {
                    e.preventDefault()
                    selectedNodes.forEach((node) => removeNode(node.id))
                }
            }
        },
        [isEditing, mousePos, screenToFlowPosition, createNode]
    )

    // Context menu (right-click)
    const handleContextMenu = useCallback((e: React.MouseEvent) => {
        e.preventDefault()
        setContextMenu({ x: e.clientX, y: e.clientY })
    }, [])

    // Handle node position changes (save on drag end)
    const handleNodeDragStop: NodeMouseHandler = useCallback(
        (_event, node) => {
            saveNodePosition(node.id, node.position)
        },
        [saveNodePosition]
    )

    // Add node save callbacks to node data
    const nodesWithCallbacks = useMemo(() => {
        return nodes.map((node) => ({
            ...node,
            data: {
                ...node.data,
                onSave: (data: Record<string, unknown>) => {
                    saveNodeData(node.id, data as { title?: string; content?: string; image_url?: string; source?: string })
                },
                onDelete: () => removeNode(node.id),
                onEditStart: () => setIsEditing(true),
                onEditEnd: () => setIsEditing(false),
            },
        }))
    }, [nodes, saveNodeData, removeNode])

    // Handle double-click to create new text node
    const handlePaneDoubleClick = useCallback(
        (event: React.MouseEvent) => {
            const position = screenToFlowPosition({ x: event.clientX, y: event.clientY })
            createNode('text', position)
        },
        [screenToFlowPosition, createNode]
    )

    // Handle toolbar actions
    const handleAddTextNode = useCallback(() => {
        const position = screenToFlowPosition(mousePos)
        createNode('text', position)
    }, [createNode, screenToFlowPosition, mousePos])

    const handleAddImageNode = useCallback(() => {
        const position = screenToFlowPosition(mousePos)
        createNode('image', position)
    }, [createNode, screenToFlowPosition, mousePos])

    // Context menu actions
    const handleContextMenuAction = useCallback(
        async (action: string) => {
            const position = screenToFlowPosition(contextMenu || mousePos)
            setContextMenu(null)

            switch (action) {
                case 'note':
                    createNode('text', position)
                    break
                case 'image':
                    createNode('image', position)
                    break
                case 'paste':
                    // Trigger paste via clipboard API
                    try {
                        const clipboardItems = await navigator.clipboard.read()
                        for (const item of clipboardItems) {
                            for (const type of item.types) {
                                if (type.startsWith('image/')) {
                                    const blob = await item.getType(type)
                                    const file = new File([blob], 'pasted-image.png', { type })
                                    await createImageNode(position, file)
                                    return
                                }
                            }
                        }
                        // No image, try text
                        const text = await navigator.clipboard.readText()
                        if (text.trim()) {
                            const node = await createNode('text', position)
                            if (node) {
                                saveNodeData(node.id, { content: text.trim() })
                            }
                        }
                    } catch {
                        // Clipboard API not available
                    }
                    break
            }
        },
        [contextMenu, mousePos, screenToFlowPosition, createNode, createImageNode, saveNodeData]
    )

    // Search result: jump to node
    const handleSearchSelect = useCallback(
        (nodeId: string) => {
            const node = nodes.find((n) => n.id === nodeId)
            if (node) {
                setCenter(node.position.x + 100, node.position.y + 75, { zoom: 1, duration: 500 })
            }
            setSearchOpen(false)
        },
        [nodes, setCenter]
    )

    return (
        <div
            ref={wrapperRef}
            className="h-screen w-screen bg-slate-950 relative outline-none"
            tabIndex={0}
            onMouseMove={handleMouseMove}
            onClick={handleCanvasClick}
            onPaste={handlePaste}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onKeyDown={handleKeyDown}
            onContextMenu={handleContextMenu}
        >
            <ReactFlow
                nodes={nodesWithCallbacks}
                edges={edges}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                onConnect={onConnect}
                onNodeDragStop={handleNodeDragStop}
                onDoubleClick={handlePaneDoubleClick}
                nodeTypes={nodeTypes}
                fitView
                snapToGrid
                snapGrid={[20, 20]}
                defaultEdgeOptions={{
                    type: 'smoothstep',
                    animated: true,
                    style: { stroke: '#22d3ee', strokeWidth: 2 },
                }}
                proOptions={{ hideAttribution: true }}
                className="!bg-slate-950"
            >
                <Background
                    variant={BackgroundVariant.Dots}
                    gap={24}
                    size={1}
                    color="#334155"
                />
                <Controls
                    className="!bg-slate-800 !border-slate-700 !rounded-xl !shadow-lg [&>button]:!bg-slate-800 [&>button]:!border-slate-600 [&>button]:!text-slate-300 [&>button:hover]:!bg-slate-700"
                />
                <MiniMap
                    nodeColor="#22d3ee"
                    maskColor="rgba(15, 23, 42, 0.8)"
                    className="!bg-slate-900 !border-slate-700 !rounded-xl"
                    style={{ height: 120, width: 160 }}
                />
            </ReactFlow>

            {/* Left Toolbar */}
            <Toolbar
                onAddText={handleAddTextNode}
                onAddImage={handleAddImageNode}
                onSearch={() => setSearchOpen(true)}
            />

            {/* Top Center - Market Strip */}
            <div className="absolute top-4 left-1/2 -translate-x-1/2 z-10">
                <BoardMarketStrip
                    boardId={boardId}
                    ticker={ticker || ''}
                    basePrice={basePrice || null}
                    basePriceTs={basePriceTs || null}
                    currency={currency || null}
                />
            </div>

            {/* Alerts Button (Top Right next to Checklist) */}
            <div className="absolute top-4 right-20 z-10">
                <button
                    onClick={() => setAlertsOpen(true)}
                    className="p-2 bg-slate-800/90 backdrop-blur border border-slate-700/50 rounded-xl text-slate-400 hover:text-white hover:bg-slate-700/50 shadow-lg transition-all"
                    title="Price Alerts"
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                    </svg>
                </button>
            </div>

            {/* Research Checklist (Top Right) */}
            <ResearchChecklist boardId={boardId} />

            {/* Status Bar (Bottom) */}
            <StatusBar boardName={boardName} />

            {/* Context Menu */}
            {contextMenu && (
                <ContextMenu
                    x={contextMenu.x}
                    y={contextMenu.y}
                    onAction={handleContextMenuAction}
                    onClose={() => setContextMenu(null)}
                />
            )}

            {/* Search Modal */}
            {searchOpen && (
                <SearchModal
                    nodes={nodes}
                    onSelect={handleSearchSelect}
                    onClose={() => setSearchOpen(false)}
                />
            )}

            {/* Alerts Modal */}
            {alertsOpen && (
                <AlertsModal
                    boardId={boardId}
                    ticker={ticker || ''}
                    currency={currency || 'USD'}
                    onClose={() => setAlertsOpen(false)}
                />
            )}

            {/* Drop Overlay (Figma-style) */}
            {isDraggingFile && (
                <div className="absolute inset-0 z-50 bg-slate-950/90 backdrop-blur-sm flex items-center justify-center pointer-events-none">
                    <div className="flex flex-col items-center gap-4 p-8 rounded-3xl border-2 border-dashed border-cyan-400 bg-cyan-400/10">
                        <div className="w-16 h-16 rounded-2xl bg-cyan-400/20 flex items-center justify-center">
                            <svg className="w-8 h-8 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                        </div>
                        <div className="text-center">
                            <p className="text-xl font-semibold text-white">Drop to add image</p>
                            <p className="text-sm text-slate-400 mt-1">Release to place on canvas</p>
                        </div>
                    </div>
                </div>
            )}

            {/* Empty Board Hint */}
            {nodes.length === 0 && !isDraggingFile && (
                <div className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none">
                    <div className="text-center max-w-md px-8 py-10">
                        <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-slate-800/80 flex items-center justify-center">
                            <svg className="w-10 h-10 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7m0 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2h-2a2 2 0 00-2 2" />
                            </svg>
                        </div>
                        <h3 className="text-xl font-semibold text-slate-300 mb-4">Start Your Research</h3>
                        <div className="space-y-2 text-sm text-slate-500">
                            <p><kbd className="px-2 py-0.5 bg-slate-800 rounded text-slate-400">Double-click</kbd> to add a note</p>
                            <p><kbd className="px-2 py-0.5 bg-slate-800 rounded text-slate-400">⌘V</kbd> to paste image or text</p>
                            <p><span className="text-slate-400">Drag files</span> onto canvas</p>
                            <p><kbd className="px-2 py-0.5 bg-slate-800 rounded text-slate-400">⌘K</kbd> to search</p>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

export function BoardCanvas({ boardId, boardName, ticker, basePrice, basePriceTs, currency }: BoardCanvasProps) {
    return (
        <ReactFlowProvider>
            <CanvasContent
                boardId={boardId}
                boardName={boardName}
                ticker={ticker}
                basePrice={basePrice}
                basePriceTs={basePriceTs}
                currency={currency}
            />
        </ReactFlowProvider>
    )
}
