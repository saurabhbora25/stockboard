'use client'

import { useBoardStore } from '@/lib/stores/useBoardStore'

interface StatusBarProps {
    boardName: string
}

export function StatusBar({ boardName }: StatusBarProps) {
    const { nodes, isSaving, lastSaved } = useBoardStore()

    const formatTime = (date: Date | null) => {
        if (!date) return 'Not saved'
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }

    return (
        <div className="absolute bottom-0 left-0 right-0 z-10">
            <div className="bg-slate-900/95 backdrop-blur-md border-t border-slate-700/50 px-4 py-2 flex items-center justify-between">
                {/* Left: Canvas Status */}
                <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse"></div>
                        <span className="text-slate-400 text-xs">CANVAS: ACTIVE</span>
                    </div>
                    <div className="text-slate-500 text-xs">•</div>
                    <div className="flex items-center gap-2">
                        <span className="text-slate-400 text-xs">NODES: {nodes.length}</span>
                    </div>
                    <div className="text-slate-500 text-xs">•</div>
                    <div className="flex items-center gap-2">
                        <span className="text-slate-400 text-xs">ID: {boardName}</span>
                    </div>
                </div>

                {/* Right: Save Status */}
                <div className="flex items-center gap-2">
                    {isSaving ? (
                        <>
                            <svg className="w-3 h-3 text-yellow-400 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                            </svg>
                            <span className="text-yellow-400 text-xs">Saving...</span>
                        </>
                    ) : (
                        <>
                            <svg className="w-3 h-3 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                            <span className="text-slate-400 text-xs">Saved {formatTime(lastSaved)}</span>
                        </>
                    )}
                </div>
            </div>
        </div>
    )
}
