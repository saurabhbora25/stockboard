'use client'

import Link from 'next/link'

interface ToolbarProps {
    onAddText: () => void
    onAddImage: () => void
    onSearch?: () => void
}

export function Toolbar({ onAddText, onAddImage, onSearch }: ToolbarProps) {
    return (
        <div className="absolute left-4 top-1/2 -translate-y-1/2 z-10">
            <div className="bg-slate-800/90 backdrop-blur-md border border-slate-700/50 rounded-2xl p-2 flex flex-col gap-2 shadow-xl">
                {/* Back to Dashboard */}
                <Link
                    href="/app"
                    className="p-3 text-slate-400 hover:text-white hover:bg-slate-700/50 rounded-xl transition-all group relative"
                    title="Back to Dashboard"
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                    </svg>
                    <span className="absolute left-14 top-1/2 -translate-y-1/2 px-2 py-1 bg-slate-900 text-slate-300 text-xs rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                        Dashboard
                    </span>
                </Link>

                <div className="h-px bg-slate-700/50 mx-2" />

                {/* Text Node */}
                <button
                    onClick={onAddText}
                    className="p-3 text-slate-400 hover:text-cyan-400 hover:bg-cyan-400/10 rounded-xl transition-all group relative"
                    title="Add Text Note (N)"
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                    <span className="absolute left-14 top-1/2 -translate-y-1/2 px-2 py-1 bg-slate-900 text-slate-300 text-xs rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                        Add Note <kbd className="ml-1 text-slate-500">N</kbd>
                    </span>
                </button>

                {/* Image Node */}
                <button
                    onClick={onAddImage}
                    className="p-3 text-slate-400 hover:text-blue-400 hover:bg-blue-400/10 rounded-xl transition-all group relative"
                    title="Add Image (I)"
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <span className="absolute left-14 top-1/2 -translate-y-1/2 px-2 py-1 bg-slate-900 text-slate-300 text-xs rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                        Add Image <kbd className="ml-1 text-slate-500">I</kbd>
                    </span>
                </button>

                <div className="h-px bg-slate-700/50 mx-2" />

                {/* Search */}
                {onSearch && (
                    <button
                        onClick={onSearch}
                        className="p-3 text-slate-400 hover:text-emerald-400 hover:bg-emerald-400/10 rounded-xl transition-all group relative"
                        title="Search (⌘K)"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                        <span className="absolute left-14 top-1/2 -translate-y-1/2 px-2 py-1 bg-slate-900 text-slate-300 text-xs rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                            Search <kbd className="ml-1 text-slate-500">⌘K</kbd>
                        </span>
                    </button>
                )}

                {/* Help */}
                <button
                    className="p-3 text-slate-400 hover:text-white hover:bg-slate-700/50 rounded-xl transition-all group relative"
                    title="Keyboard Shortcuts"
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span className="absolute left-14 top-1/2 -translate-y-1/2 px-2 py-1 bg-slate-900 text-slate-300 text-xs rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
                        <span className="block font-medium mb-1">Shortcuts</span>
                        <span className="block text-slate-400">N - New note</span>
                        <span className="block text-slate-400">I - New image</span>
                        <span className="block text-slate-400">⌘K - Search</span>
                        <span className="block text-slate-400">⌘V - Paste</span>
                    </span>
                </button>
            </div>
        </div>
    )
}
