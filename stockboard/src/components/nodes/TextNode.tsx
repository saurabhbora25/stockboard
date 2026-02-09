'use client'

import { memo, useState, useCallback, useRef, useEffect } from 'react'
import { Handle, Position, NodeResizer, type Node } from '@xyflow/react'

type TextNodeData = {
    title: string
    content: string
    source?: string
    tags: string[]
    onSave?: (data: { title?: string; content?: string; source?: string }) => void
    onDelete?: () => void
    onEditStart?: () => void
    onEditEnd?: () => void
}

type TextNodeType = Node<TextNodeData, 'text'>

// Simple URL regex for auto-linking
const urlRegex = /(https?:\/\/[^\s]+)/g

function TextNodeComponent({ data, selected }: { data: TextNodeData; selected?: boolean }) {
    const [isEditing, setIsEditing] = useState(false)
    const [title, setTitle] = useState(data.title || '')
    const [content, setContent] = useState(data.content || '')
    const [source, setSource] = useState(data.source || '')
    const contentRef = useRef<HTMLTextAreaElement>(null)

    useEffect(() => {
        setTitle(data.title || '')
        setContent(data.content || '')
        setSource(data.source || '')
    }, [data.title, data.content, data.source])

    const handleDoubleClick = useCallback(() => {
        setIsEditing(true)
        data.onEditStart?.()
        setTimeout(() => contentRef.current?.focus(), 0)
    }, [data])

    const handleBlur = useCallback(() => {
        setIsEditing(false)
        data.onEditEnd?.()
        if (data.onSave && (title !== data.title || content !== data.content || source !== data.source)) {
            data.onSave({ title, content, source: source || undefined })
        }
    }, [title, content, source, data])

    const handleKeyDown = useCallback(
        (e: React.KeyboardEvent) => {
            if (e.key === 'Escape') {
                setIsEditing(false)
                data.onEditEnd?.()
                // Revert changes on escape? Or save? Standard is usually revert or save. 
                // Let's keep current state but exit edit mode.
            }
            // Stop propagation so canvas doesn't receive keyboard events
            e.stopPropagation()
        },
        [data]
    )

    // Render content with clickable links
    const renderContent = (text: string) => {
        if (!text) return null
        const parts = text.split(urlRegex)
        return parts.map((part, i) => {
            if (urlRegex.test(part)) {
                return (
                    <a
                        key={i}
                        href={part}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-cyan-400 hover:text-cyan-300 underline break-all transition-colors"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {part}
                    </a>
                )
            }
            return <span key={i}>{part}</span>
        })
    }

    // Extract domain from URL for display
    const getSourceDomain = (url: string) => {
        try {
            return new URL(url).hostname.replace('www.', '')
        } catch {
            return url
        }
    }

    return (
        <>
            <NodeResizer
                isVisible={selected}
                minWidth={200}
                minHeight={100}
                lineClassName="!border-cyan-400 opacity-50"
                handleClassName="!w-3 !h-3 !bg-cyan-400 !border-2 !border-slate-800 !rounded-full"
            />

            <div
                className={`
                    group relative h-full w-full flex flex-col
                    glass-card rounded-xl overflow-hidden
                    ${selected ? 'ring-2 ring-cyan-400/50 shadow-cyan-500/20' : 'hover:ring-1 hover:ring-slate-600'}
                    transition-all duration-300 ease-out
                    ${selected ? 'scale-[1.02]' : 'hover:scale-[1.01]'}
                `}
                onDoubleClick={handleDoubleClick}
            >
                {/* Connection Handles - Visible on Hover/Select */}
                <Handle
                    type="target"
                    position={Position.Top}
                    className="!w-3 !h-3 !bg-cyan-400 !border-2 !border-slate-800 transition-opacity duration-200 opacity-0 group-hover:opacity-100"
                />
                <Handle
                    type="source"
                    position={Position.Bottom}
                    className="!w-3 !h-3 !bg-cyan-400 !border-2 !border-slate-800 transition-opacity duration-200 opacity-0 group-hover:opacity-100"
                />

                {/* Header */}
                <div className="px-4 py-3 border-b border-white/5 flex items-center gap-2 bg-slate-900/30">
                    <div className={`w-2 h-2 rounded-full ${title ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.6)]' : 'bg-slate-600'}`}></div>
                    {isEditing ? (
                        <input
                            type="text"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            onBlur={handleBlur}
                            onKeyDown={handleKeyDown}
                            className="flex-1 bg-transparent text-white font-medium text-sm focus:outline-none placeholder:text-slate-600"
                            placeholder="Title"
                            autoFocus
                        />
                    ) : (
                        <span className="flex-1 text-white font-medium text-sm truncate opacity-90 group-hover:opacity-100 transition-opacity">
                            {title || <span className="text-slate-500 italic">Untitled Note</span>}
                        </span>
                    )}

                    {/* Actions (visible on hover/select) */}
                    {(selected || isEditing) && (
                        <div className="flex items-center gap-1">
                            {/* Edit Button */}
                            {!isEditing && (
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation()
                                        setIsEditing(true)
                                        setTimeout(() => contentRef.current?.focus(), 0)
                                    }}
                                    className="p-1 text-slate-500 hover:text-cyan-400 hover:bg-cyan-500/10 rounded transition-all"
                                    title="Edit Note"
                                >
                                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                    </svg>
                                </button>
                            )}

                            {/* Delete Button */}
                            {data.onDelete && (
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation()
                                        data.onDelete?.()
                                    }}
                                    className="p-1 text-slate-500 hover:text-red-400 hover:bg-red-500/10 rounded transition-all"
                                    title="Delete"
                                >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            )}
                        </div>
                    )}
                </div>

                {/* Content */}
                <div className="p-4 flex-1 flex flex-col min-h-0">
                    {isEditing ? (
                        <textarea
                            ref={contentRef}
                            value={content}
                            onChange={(e) => setContent(e.target.value)}
                            onBlur={handleBlur}
                            onKeyDown={handleKeyDown}
                            className="w-full flex-1 bg-slate-950/30 rounded-lg p-2 text-slate-200 text-sm resize-none focus:outline-none focus:ring-1 focus:ring-cyan-500/30 font-sans"
                            placeholder="Type your notes..."
                        />
                    ) : (
                        <div className="text-slate-200 text-sm whitespace-pre-wrap leading-relaxed opacity-90 font-sans">
                            {content ? renderContent(content) : (
                                <span className="text-slate-500/50 italic text-xs">Double-click to edit...</span>
                            )}
                        </div>
                    )}
                </div>

                {/* Footer / Source */}
                {(isEditing || source) && (
                    <div className="px-4 py-2 border-t border-white/5 bg-slate-900/20 text-xs">
                        {isEditing ? (
                            <input
                                type="text"
                                value={source}
                                onChange={(e) => setSource(e.target.value)}
                                onBlur={handleBlur}
                                onKeyDown={handleKeyDown}
                                className="w-full bg-transparent text-slate-400 focus:text-cyan-300 focus:outline-none placeholder:text-slate-600"
                                placeholder="Add source URL..."
                            />
                        ) : (
                            <div className="flex items-center gap-1.5 text-slate-500 hover:text-cyan-400 transition-colors cursor-pointer group/link">
                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                                </svg>
                                {urlRegex.test(source) ? (
                                    <a
                                        href={source}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="truncate hover:underline"
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        {getSourceDomain(source)}
                                    </a>
                                ) : (
                                    <span className="truncate">{source}</span>
                                )}
                            </div>
                        )}
                    </div>
                )}
            </div >
        </>
    )
}

export const TextNode = memo(TextNodeComponent)
export type { TextNodeType }
