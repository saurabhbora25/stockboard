'use client'

import { useEffect, useRef } from 'react'

interface ContextMenuProps {
    x: number
    y: number
    onAction: (action: string) => void
    onClose: () => void
}

export function ContextMenu({ x, y, onAction, onClose }: ContextMenuProps) {
    const menuRef = useRef<HTMLDivElement>(null)

    // Close on click outside
    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
                onClose()
            }
        }
        document.addEventListener('mousedown', handleClickOutside)
        return () => document.removeEventListener('mousedown', handleClickOutside)
    }, [onClose])

    const menuItems = [
        { id: 'note', label: 'Add Note', icon: 'M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z', shortcut: 'N' },
        { id: 'image', label: 'Add Image', icon: 'M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z', shortcut: 'I' },
        { id: 'divider' },
        { id: 'paste', label: 'Paste', icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2', shortcut: '⌘V' },
    ]

    return (
        <div
            ref={menuRef}
            className="fixed z-50 min-w-[180px] bg-slate-800/95 backdrop-blur-md border border-slate-700/50 rounded-xl shadow-2xl py-2 overflow-hidden"
            style={{ left: x, top: y }}
        >
            {menuItems.map((item) =>
                item.id === 'divider' ? (
                    <div key="divider" className="h-px bg-slate-700/50 my-2" />
                ) : (
                    <button
                        key={item.id}
                        onClick={() => onAction(item.id)}
                        className="w-full px-4 py-2 text-left flex items-center gap-3 text-slate-300 hover:bg-slate-700/50 hover:text-white transition-colors"
                    >
                        <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={item.icon} />
                        </svg>
                        <span className="flex-1 text-sm">{item.label}</span>
                        {item.shortcut && (
                            <span className="text-xs text-slate-500">{item.shortcut}</span>
                        )}
                    </button>
                )
            )}
        </div>
    )
}
