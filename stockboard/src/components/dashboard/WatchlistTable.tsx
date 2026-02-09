'use client'

import Link from 'next/link'
import type { WatchlistItem } from '@/lib/types'

interface WatchlistTableProps {
    items: WatchlistItem[]
    loading: boolean
}

export function WatchlistTable({ items, loading }: WatchlistTableProps) {
    if (loading) {
        return (
            <div className="bg-slate-800/50 backdrop-blur border border-slate-700/50 rounded-2xl p-6 mb-8 animate-pulse">
                <div className="h-6 bg-slate-700/50 rounded w-1/4 mb-4"></div>
                <div className="space-y-3">
                    {[...Array(3)].map((_, i) => (
                        <div key={i} className="h-12 bg-slate-700/30 rounded-xl"></div>
                    ))}
                </div>
            </div>
        )
    }

    if (items.length === 0) return null

    // Filter items that have market data or at least a ticker
    const activeItems = items.filter(i => i.ticker)

    if (activeItems.length === 0) return null

    return (
        <div className="bg-slate-800/50 backdrop-blur border border-slate-700/50 rounded-2xl overflow-hidden mb-8">
            <div className="px-6 py-4 border-b border-slate-700/50 flex items-center justify-between">
                <h3 className="text-lg font-semibold text-white">Market Watchlist</h3>
                <span className="text-xs text-slate-500">Live updates every 2 mins</span>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full text-left">
                    <thead>
                        <tr className="bg-slate-900/50 text-slate-400 text-xs uppercase font-medium">
                            <th className="px-6 py-3">Ticker</th>
                            <th className="px-6 py-3">Price</th>
                            <th className="px-6 py-3">Change (Research)</th>
                            <th className="px-6 py-3">Board</th>
                            <th className="px-6 py-3 text-right">Alerts</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-700/50">
                        {activeItems.map((item) => {
                            const isPositive = item.delta_percent !== null && item.delta_percent >= 0
                            const priceFormatted = item.current_price
                                ? new Intl.NumberFormat('en-US', { style: 'currency', currency: item.currency || 'USD' }).format(item.current_price)
                                : '-'

                            return (
                                <tr key={item.board_id} className="hover:bg-slate-800/50 transition-colors group">
                                    <td className="px-6 py-4">
                                        <div className="font-bold text-white">{item.ticker}</div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="text-white font-mono">{priceFormatted}</div>
                                    </td>
                                    <td className="px-6 py-4">
                                        {item.delta_percent !== null ? (
                                            <div className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${isPositive ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'
                                                }`}>
                                                {isPositive ? '+' : ''}{item.delta_percent.toFixed(2)}%
                                            </div>
                                        ) : (
                                            <span className="text-slate-600 text-xs">No baseline</span>
                                        )}
                                    </td>
                                    <td className="px-6 py-4">
                                        <Link
                                            href={`/app/board/${item.board_id}`}
                                            className="text-slate-300 hover:text-cyan-400 transition-colors text-sm"
                                        >
                                            {item.board_name}
                                        </Link>
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        {item.active_alerts_count > 0 && (
                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-cyan-500/10 text-cyan-400 rounded-full text-xs">
                                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                                                </svg>
                                                {item.active_alerts_count}
                                            </span>
                                        )}
                                    </td>
                                </tr>
                            )
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    )
}
