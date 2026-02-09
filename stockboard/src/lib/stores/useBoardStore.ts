'use client'

import { create } from 'zustand'
import {
    Node,
    Edge,
    NodeChange,
    EdgeChange,
    Connection,
    applyNodeChanges,
    applyEdgeChanges,
    addEdge,
} from '@xyflow/react'

export interface ChecklistItem {
    id: string
    label: string
    completed: boolean
}

export interface BoardState {
    // Board info
    boardId: string | null
    boardName: string

    // Canvas state
    nodes: Node[]
    edges: Edge[]

    // Checklist
    checklistItems: ChecklistItem[]
    checklistMinimized: boolean

    // UI state
    isSaving: boolean
    lastSaved: Date | null

    // Actions
    setBoardInfo: (id: string, name: string) => void
    setNodes: (nodes: Node[]) => void
    setEdges: (edges: Edge[]) => void
    onNodesChange: (changes: NodeChange[]) => void
    onEdgesChange: (changes: EdgeChange[]) => void
    onConnect: (connection: Connection) => void
    addNode: (node: Node) => void
    updateNodeData: (nodeId: string, data: Record<string, unknown>) => void
    deleteNode: (nodeId: string) => void

    // Checklist actions
    toggleChecklistItem: (id: string) => void
    toggleChecklistMinimized: () => void
    setChecklistItems: (items: ChecklistItem[]) => void

    // Save state
    setSaving: (saving: boolean) => void
    setLastSaved: (date: Date) => void
}

const defaultChecklistItems: ChecklistItem[] = [
    { id: 'overview', label: 'Company Overview', completed: false },
    { id: 'financials', label: 'Financial Analysis', completed: false },
    { id: 'management', label: 'Management Quality', completed: false },
    { id: 'competition', label: 'Competitive Landscape', completed: false },
    { id: 'valuation', label: 'Valuation', completed: false },
    { id: 'risks', label: 'Risk Assessment', completed: false },
    { id: 'thesis', label: 'Investment Thesis', completed: false },
]

export const useBoardStore = create<BoardState>((set, get) => ({
    // Initial state
    boardId: null,
    boardName: '',
    nodes: [],
    edges: [],
    checklistItems: defaultChecklistItems,
    checklistMinimized: false,
    isSaving: false,
    lastSaved: null,

    // Board actions
    setBoardInfo: (id, name) => set({ boardId: id, boardName: name }),

    setNodes: (nodes) => set({ nodes }),

    setEdges: (edges) => set({ edges }),

    onNodesChange: (changes) => {
        set({ nodes: applyNodeChanges(changes, get().nodes) })
    },

    onEdgesChange: (changes) => {
        set({ edges: applyEdgeChanges(changes, get().edges) })
    },

    onConnect: (connection) => {
        set({
            edges: addEdge(
                {
                    ...connection,
                    type: 'smoothstep',
                    animated: true,
                    style: { stroke: '#22d3ee', strokeWidth: 2 },
                },
                get().edges
            ),
        })
    },

    addNode: (node) => {
        set({ nodes: [...get().nodes, node] })
    },

    updateNodeData: (nodeId, data) => {
        set({
            nodes: get().nodes.map((node) =>
                node.id === nodeId ? { ...node, data: { ...node.data, ...data } } : node
            ),
        })
    },

    deleteNode: (nodeId) => {
        set({
            nodes: get().nodes.filter((n) => n.id !== nodeId),
            edges: get().edges.filter((e) => e.source !== nodeId && e.target !== nodeId),
        })
    },

    // Checklist actions
    toggleChecklistItem: (id) => {
        set({
            checklistItems: get().checklistItems.map((item) =>
                item.id === id ? { ...item, completed: !item.completed } : item
            ),
        })
    },

    toggleChecklistMinimized: () => {
        set({ checklistMinimized: !get().checklistMinimized })
    },

    setChecklistItems: (items) => set({ checklistItems: items }),

    // Save state
    setSaving: (saving) => set({ isSaving: saving }),
    setLastSaved: (date) => set({ lastSaved: date }),
}))
