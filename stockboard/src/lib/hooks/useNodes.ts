'use client'

import { useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useBoardStore } from '@/lib/stores/useBoardStore'
import type { Node as DbNode, NodeInsert, NodeUpdate } from '@/lib/types'
import { Node } from '@xyflow/react'

export function useNodes(boardId: string) {
    const supabase = createClient()
    const { nodes, setNodes, addNode, updateNodeData, deleteNode, setSaving, setLastSaved } = useBoardStore()

    // Fetch nodes from database
    const fetchNodes = useCallback(async () => {
        const { data, error } = await supabase
            .from('nodes')
            .select('*')
            .eq('board_id', boardId)
            .order('created_at', { ascending: true })

        if (error) {
            console.error('Error fetching nodes:', error)
            return
        }

        // Convert DB nodes to React Flow nodes
        const flowNodes: Node[] = (data || []).map((dbNode: DbNode) => ({
            id: dbNode.id,
            type: dbNode.type,
            position: { x: dbNode.position_x, y: dbNode.position_y },
            data: {
                title: dbNode.title || '',
                content: dbNode.content || '',
                imageUrl: dbNode.image_url || '',
                tags: dbNode.tags || [],
                width: dbNode.width,
                height: dbNode.height,
            },
            style: {
                width: dbNode.width,
                height: dbNode.height,
            },
        }))

        setNodes(flowNodes)
    }, [boardId, supabase, setNodes])

    // Create a new node
    const createNode = useCallback(
        async (type: 'text' | 'image', position: { x: number; y: number }) => {
            setSaving(true)

            const newNode: NodeInsert = {
                board_id: boardId,
                type,
                position_x: position.x,
                position_y: position.y,
                width: type === 'text' ? 280 : 300,
                height: type === 'text' ? 180 : 200,
                title: type === 'text' ? 'New Note' : null,
                content: type === 'text' ? '' : null,
                image_url: null,
                tags: [],
            }

            const { data, error } = await supabase
                .from('nodes')
                .insert(newNode)
                .select()
                .single()

            if (error) {
                console.error('Error creating node:', error)
                setSaving(false)
                return null
            }

            const flowNode: Node = {
                id: data.id,
                type: data.type,
                position: { x: data.position_x, y: data.position_y },
                data: {
                    title: data.title || '',
                    content: data.content || '',
                    imageUrl: data.image_url || '',
                    tags: data.tags || [],
                    width: data.width,
                    height: data.height,
                },
                style: {
                    width: data.width,
                    height: data.height,
                },
            }

            addNode(flowNode)
            setSaving(false)
            setLastSaved(new Date())
            return flowNode
        },
        [boardId, supabase, addNode, setSaving, setLastSaved]
    )

    // Create image node from file (paste/drop)
    const createImageNode = useCallback(
        async (position: { x: number; y: number }, file: File) => {
            setSaving(true)

            // Create local blob URL for immediate display
            const localUrl = URL.createObjectURL(file)

            const newNode: NodeInsert = {
                board_id: boardId,
                type: 'image',
                position_x: position.x,
                position_y: position.y,
                width: 300,
                height: 200,
                title: file.name || 'Pasted Image',
                content: null,
                image_url: localUrl, // For now using blob URL, in production upload to Supabase Storage
                tags: [],
            }

            const { data, error } = await supabase
                .from('nodes')
                .insert(newNode)
                .select()
                .single()

            if (error) {
                console.error('Error creating image node:', error)
                setSaving(false)
                return null
            }

            const flowNode: Node = {
                id: data.id,
                type: 'image',
                position: { x: data.position_x, y: data.position_y },
                data: {
                    title: data.title || '',
                    content: '',
                    imageUrl: localUrl,
                    tags: [],
                    width: data.width,
                    height: data.height,
                },
                style: {
                    width: data.width,
                    height: data.height,
                },
            }

            addNode(flowNode)
            setSaving(false)
            setLastSaved(new Date())

            // TODO: In production, upload file to Supabase Storage here
            // and update node with permanent URL

            return flowNode
        },
        [boardId, supabase, addNode, setSaving, setLastSaved]
    )

    // Update node in database
    const saveNode = useCallback(
        async (nodeId: string, updates: NodeUpdate) => {
            setSaving(true)

            const { error } = await supabase
                .from('nodes')
                .update(updates)
                .eq('id', nodeId)

            if (error) {
                console.error('Error updating node:', error)
            }

            setSaving(false)
            setLastSaved(new Date())
        },
        [supabase, setSaving, setLastSaved]
    )

    // Update node position
    const saveNodePosition = useCallback(
        async (nodeId: string, position: { x: number; y: number }) => {
            await saveNode(nodeId, {
                position_x: position.x,
                position_y: position.y,
            })
        },
        [saveNode]
    )

    // Update node data (title, content, etc.)
    const saveNodeData = useCallback(
        async (nodeId: string, data: { title?: string; content?: string; image_url?: string; tags?: string[] }) => {
            updateNodeData(nodeId, {
                title: data.title,
                content: data.content,
                imageUrl: data.image_url,
                tags: data.tags,
            })
            await saveNode(nodeId, data)
        },
        [saveNode, updateNodeData]
    )

    // Remove node from database
    const removeNode = useCallback(
        async (nodeId: string) => {
            setSaving(true)

            const { error } = await supabase
                .from('nodes')
                .delete()
                .eq('id', nodeId)

            if (error) {
                console.error('Error deleting node:', error)
            }

            deleteNode(nodeId)
            setSaving(false)
            setLastSaved(new Date())
        },
        [supabase, deleteNode, setSaving, setLastSaved]
    )

    return {
        nodes,
        fetchNodes,
        createNode,
        createImageNode,
        saveNode,
        saveNodePosition,
        saveNodeData,
        removeNode,
    }
}
