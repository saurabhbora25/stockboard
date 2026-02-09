'use client'

import { useState, useMemo, useEffect } from 'react'
import { useBoards } from '@/lib/hooks/useBoards'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createBoard as createBoardAction, getWatchlist } from '@/lib/actions/boardActions'
import { WatchlistTable } from '@/components/dashboard/WatchlistTable'
import type { WatchlistItem } from '@/lib/types'

export default function DashboardPage() {
    const { boards, loading, error, renameBoard, deleteBoard, refetch } = useBoards()
    const [showCreateModal, setShowCreateModal] = useState(false)
    const [newBoardName, setNewBoardName] = useState('')
    const [newBoardTicker, setNewBoardTicker] = useState('')
    const [creating, setCreating] = useState(false)
    const [createError, setCreateError] = useState<string | null>(null)
    const [editingId, setEditingId] = useState<string | null>(null)
    const [editName, setEditName] = useState('')
    const [searchQuery, setSearchQuery] = useState('')

    // Watchlist state
    const [watchlist, setWatchlist] = useState<WatchlistItem[]>([])
    const [loadingWatchlist, setLoadingWatchlist] = useState(true)

    const router = useRouter()
    const supabase = createClient()

    // Fetch watchlist data
    useEffect(() => {
        async function loadWatchlist() {
            setLoadingWatchlist(true)
            try {
                const data = await getWatchlist()
                setWatchlist(data)
            } catch (err) {
                console.error('Failed to load watchlist', err)
            } finally {
                setLoadingWatchlist(false)
            }
        }
        loadWatchlist()

        // Refresh every 2 minutes
        const interval = setInterval(loadWatchlist, 120000)
        return () => clearInterval(interval)
    }, [])

    // Filter boards by search query
    const filteredBoards = useMemo(() => {
        if (!searchQuery.trim()) return boards
        const query = searchQuery.toLowerCase()
        return boards.filter((board) => board.name.toLowerCase().includes(query))
    }, [boards, searchQuery])

    const handleCreateBoard = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!newBoardName.trim()) return

        setCreating(true)
        setCreateError(null)

        try {
            const result = await createBoardAction(newBoardName.trim(), newBoardTicker.trim())

            if (result.success && result.boardId) {
                setNewBoardName('')
                setNewBoardTicker('')
                setShowCreateModal(false)
                // Refresh list
                refetch()
                router.push(`/app/board/${result.boardId}`)
            } else {
                setCreateError(result.error || 'Failed to create board')
            }
        } catch (err) {
            setCreateError('An unexpected error occurred')
        } finally {
            setCreating(false)
        }
    }

    const handleRename = async (id: string) => {
        if (!editName.trim()) return
        await renameBoard(id, editName.trim())
        setEditingId(null)
        setEditName('')
    }

    const handleDelete = async (id: string, name: string) => {
        if (confirm(`Delete "${name}"? This cannot be undone.`)) {
            await deleteBoard(id)
        }
    }

    const handleLogout = async () => {
        await supabase.auth.signOut()
        router.push('/login')
        router.refresh()
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
            {/* Header */}
            <header className="border-b border-slate-700/50 bg-slate-900/50 backdrop-blur sticky top-0 z-10">
                <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
                    <h1 className="text-2xl font-bold text-white">
                        Stock<span className="text-emerald-400">Board</span>
                    </h1>
                    <button
                        onClick={handleLogout}
                        className="px-4 py-2 text-slate-400 hover:text-white transition-colors"
                    >
                        Sign out
                    </button>
                </div>
            </header>

            {/* Main content */}
            <main className="max-w-7xl mx-auto px-6 py-8">

                {/* Watchlist Table */}
                <WatchlistTable items={watchlist} loading={loadingWatchlist} />

                <div className="flex items-center justify-between mb-8">
                    <div>
                        <h2 className="text-3xl font-bold text-white">Your Boards</h2>
                        <p className="text-slate-400 mt-1">Create and manage your research canvases</p>
                    </div>
                    <button
                        onClick={() => setShowCreateModal(true)}
                        className="px-5 py-3 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white font-semibold rounded-xl transition-all duration-200 shadow-lg shadow-emerald-500/25 flex items-center gap-2"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                        </svg>
                        New Board
                    </button>
                </div>

                {/* Search Bar */}
                <div className="mb-6">
                    <div className="relative">
                        <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search research boards..."
                            className="w-full pl-12 pr-4 py-3 bg-slate-800/50 border border-slate-700/50 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500/50"
                        />
                    </div>
                </div>

                {error && (
                    <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400">
                        {error}
                    </div>
                )}

                {loading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {[...Array(3)].map((_, i) => (
                            <div key={i} className="bg-slate-800/50 rounded-2xl p-6 animate-pulse">
                                <div className="h-6 bg-slate-700 rounded w-3/4 mb-4"></div>
                                <div className="h-4 bg-slate-700 rounded w-1/2"></div>
                            </div>
                        ))}
                    </div>
                ) : filteredBoards.length === 0 ? (
                    <div className="text-center py-16">
                        <div className="w-20 h-20 bg-slate-800 rounded-2xl flex items-center justify-center mx-auto mb-6">
                            <svg className="w-10 h-10 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                            </svg>
                        </div>
                        <h3 className="text-xl font-semibold text-white mb-2">{searchQuery ? 'No matching boards' : 'No boards yet'}</h3>
                        <p className="text-slate-400 mb-6">{searchQuery ? 'Try a different search term' : 'Create your first research board to get started'}</p>
                        {!searchQuery && (
                            <button
                                onClick={() => setShowCreateModal(true)}
                                className="px-6 py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-medium rounded-xl transition-colors"
                            >
                                Create your first board
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {filteredBoards.map((board) => (
                            <div
                                key={board.id}
                                className="group bg-slate-800/50 backdrop-blur border border-slate-700/50 rounded-2xl p-6 hover:border-emerald-500/30 hover:bg-slate-800/70 transition-all duration-200"
                            >
                                {editingId === board.id ? (
                                    <form onSubmit={(e) => { e.preventDefault(); handleRename(board.id) }} className="mb-4">
                                        <input
                                            type="text"
                                            value={editName}
                                            onChange={(e) => setEditName(e.target.value)}
                                            className="w-full px-3 py-2 bg-slate-900 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                                            autoFocus
                                            onBlur={() => { setEditingId(null); setEditName('') }}
                                            onKeyDown={(e) => { if (e.key === 'Escape') { setEditingId(null); setEditName('') } }}
                                        />
                                    </form>
                                ) : (
                                    <Link href={`/app/board/${board.id}`} className="block">
                                        <h3 className="text-xl font-semibold text-white mb-2 group-hover:text-emerald-400 transition-colors">
                                            {board.name}
                                        </h3>
                                    </Link>
                                )}
                                <p className="text-slate-500 text-sm">
                                    Updated {new Date(board.updated_at).toLocaleDateString()}
                                </p>
                                <div className="flex items-center gap-2 mt-4 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button
                                        onClick={() => { setEditingId(board.id); setEditName(board.name) }}
                                        className="p-2 text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg transition-colors"
                                        title="Rename"
                                    >
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                        </svg>
                                    </button>
                                    <button
                                        onClick={() => handleDelete(board.id, board.name)}
                                        className="p-2 text-slate-400 hover:text-red-400 hover:bg-slate-700 rounded-lg transition-colors"
                                        title="Delete"
                                    >
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                        </svg>
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </main>

            {/* Create Board Modal */}
            {showCreateModal && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6 w-full max-w-md shadow-2xl">
                        <h3 className="text-xl font-semibold text-white mb-4">Create New Board</h3>
                        <form onSubmit={handleCreateBoard}>
                            <div className="space-y-4 mb-6">
                                <div>
                                    <label className="block text-sm font-medium text-slate-400 mb-1">Board Name</label>
                                    <input
                                        type="text"
                                        value={newBoardName}
                                        onChange={(e) => setNewBoardName(e.target.value)}
                                        placeholder="e.g., AAPL Research"
                                        className="w-full px-4 py-3 bg-slate-900 border border-slate-600 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                                        autoFocus
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-400 mb-1">Ticker (Optional)</label>
                                    <input
                                        type="text"
                                        value={newBoardTicker}
                                        onChange={(e) => setNewBoardTicker(e.target.value.toUpperCase())}
                                        placeholder="e.g., AAPL, RELIANCE.NS"
                                        className="w-full px-4 py-3 bg-slate-900 border border-slate-600 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 uppercase"
                                    />
                                    <p className="text-xs text-slate-500 mt-1">We'll capture the current price as a baseline.</p>
                                </div>
                            </div>

                            {createError && (
                                <div className="mb-4 text-sm text-red-400">
                                    {createError}
                                </div>
                            )}

                            <div className="flex gap-3">
                                <button
                                    type="button"
                                    onClick={() => { setShowCreateModal(false); setNewBoardName(''); setNewBoardTicker(''); setCreateError(null) }}
                                    className="flex-1 py-3 px-4 bg-slate-700 hover:bg-slate-600 text-white font-medium rounded-xl transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={creating || !newBoardName.trim()}
                                    className="flex-1 py-3 px-4 bg-emerald-500 hover:bg-emerald-600 text-white font-semibold rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {creating ? 'Creating...' : 'Create'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}
