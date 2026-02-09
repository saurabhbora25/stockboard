'use client'

import { memo, useState, useCallback, useRef, useEffect } from 'react'
import { Handle, Position, type Node, NodeResizer } from '@xyflow/react'

type ImageNodeData = {
    imageUrl: string
    title: string
    onSave?: (data: { image_url?: string; title?: string }) => void
    onDelete?: () => void
    onEditStart?: () => void
    onEditEnd?: () => void
}

type ImageNodeType = Node<ImageNodeData, 'image'>

function ImageNodeComponent({ data, selected }: { data: ImageNodeData; selected?: boolean }) {
    const [imageUrl, setImageUrl] = useState(data.imageUrl || '')
    const [title, setTitle] = useState(data.title || '')
    const [isEditingTitle, setIsEditingTitle] = useState(false)
    const [isDragging, setIsDragging] = useState(false)
    const titleInputRef = useRef<HTMLInputElement>(null)
    const containerRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        setImageUrl(data.imageUrl || '')
        setTitle(data.title || '')
    }, [data.imageUrl, data.title])

    useEffect(() => {
        if (isEditingTitle) {
            titleInputRef.current?.focus()
            titleInputRef.current?.select()
        }
    }, [isEditingTitle])

    const handleTitleDoubleClick = useCallback((e: React.MouseEvent) => {
        e.stopPropagation()
        setIsEditingTitle(true)
        data.onEditStart?.()
    }, [data])

    const handleTitleSave = useCallback(() => {
        setIsEditingTitle(false)
        data.onEditEnd?.()
        if (data.onSave && title !== data.title) {
            data.onSave({ title })
        }
    }, [title, data])

    const handleTitleKeyDown = useCallback((e: React.KeyboardEvent) => {
        e.stopPropagation()
        if (e.key === 'Enter') {
            handleTitleSave()
        } else if (e.key === 'Escape') {
            setTitle(data.title || '')
            setIsEditingTitle(false)
            data.onEditEnd?.()
        }
    }, [handleTitleSave, data])

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault()
        e.stopPropagation()
        setIsDragging(false)

        const file = e.dataTransfer.files[0]
        if (file && file.type.startsWith('image/')) {
            const localUrl = URL.createObjectURL(file)
            setImageUrl(localUrl)
            setTitle(file.name)
            if (data.onSave) {
                data.onSave({ image_url: localUrl, title: file.name })
            }
        }
    }, [data])

    const handleDragOver = useCallback((e: React.DragEvent) => {
        e.preventDefault()
        setIsDragging(true)
    }, [])

    const handleDragLeave = useCallback(() => {
        setIsDragging(false)
    }, [])

    const handlePaste = useCallback((e: React.ClipboardEvent) => {
        const items = e.clipboardData.items
        for (let i = 0; i < items.length; i++) {
            if (items[i].type.startsWith('image/')) {
                const file = items[i].getAsFile()
                if (file) {
                    const localUrl = URL.createObjectURL(file)
                    setImageUrl(localUrl)
                    setTitle('Pasted Image')
                    if (data.onSave) {
                        data.onSave({ image_url: localUrl, title: 'Pasted Image' })
                    }
                }
                break
            }
        }
    }, [data])

    return (
        <div
            ref={containerRef}
            className={`
                group relative w-full h-full min-w-[100px] min-h-[100px]
                ${isDragging ? 'ring-2 ring-cyan-400 ring-dashed' : ''}
                ${selected ? 'ring-2 ring-cyan-400 shadow-lg shadow-cyan-500/20' : 'hover:ring-1 hover:ring-slate-600'}
                transition-all duration-300 ease-out
                ${selected ? 'scale-[1.02]' : 'hover:scale-[1.01]'}
            `}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onPaste={handlePaste}
            tabIndex={0}
        >
            {/* Resizer */}
            <NodeResizer
                isVisible={selected}
                minWidth={100}
                minHeight={100}
                lineClassName="!border-cyan-400"
                handleClassName="!w-3 !h-3 !bg-cyan-400 !border-2 !border-slate-900 !rounded-full"
            />

            {/* Connection Handles */}
            <Handle
                type="target"
                position={Position.Top}
                className="!w-2 !h-2 !bg-cyan-400 !border !border-slate-800 !opacity-0 hover:!opacity-100"
            />
            <Handle
                type="source"
                position={Position.Bottom}
                className="!w-2 !h-2 !bg-cyan-400 !border !border-slate-800 !opacity-0 hover:!opacity-100"
            />

            {/* Top toolbar - only when selected */}
            {selected && (
                <div className="absolute -top-12 left-0 right-0 flex items-center justify-center gap-2 z-10 animate-in fade-in slide-in-from-bottom-2 duration-200">
                    {/* Title input */}
                    <div className="glass-card rounded-lg px-3 py-1.5 flex items-center gap-2 shadow-xl">
                        {isEditingTitle ? (
                            <input
                                ref={titleInputRef}
                                type="text"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                onBlur={handleTitleSave}
                                onKeyDown={handleTitleKeyDown}
                                className="bg-transparent text-white text-xs font-medium w-32 focus:outline-none"
                                placeholder="Image title..."
                            />
                        ) : (
                            <span
                                className="text-slate-300 text-xs font-medium cursor-pointer hover:text-white max-w-[120px] truncate"
                                onDoubleClick={handleTitleDoubleClick}
                                title="Double-click to rename"
                            >
                                {title || 'Untitled'}
                            </span>
                        )}
                    </div>

                    {/* Delete button */}
                    {data.onDelete && (
                        <button
                            onClick={(e) => {
                                e.stopPropagation()
                                data.onDelete?.()
                            }}
                            className="w-7 h-7 bg-red-500/90 hover:bg-red-400 text-white rounded-lg flex items-center justify-center shadow-lg transition-colors"
                            title="Delete image"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                        </button>
                    )}
                </div>
            )}

            {/* Image */}
            {imageUrl ? (
                <img
                    src={imageUrl}
                    alt={title || 'Image'}
                    className="w-full h-full object-contain select-none pointer-events-none rounded-lg"
                    draggable={false}
                />
            ) : (
                <div
                    className={`
                        w-full h-full flex flex-col items-center justify-center
                        bg-slate-800/50 backdrop-blur-sm rounded-lg border border-dashed
                        ${isDragging ? 'border-cyan-400 bg-cyan-400/10' : 'border-slate-600'}
                        text-slate-400
                    `}
                >
                    <svg className="w-10 h-10 mb-2 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <p className="text-xs">Drop or paste image</p>
                </div>
            )}
        </div>
    )
}

export const ImageNode = memo(ImageNodeComponent)
export type { ImageNodeType }
