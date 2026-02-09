'use client'

import { useState, useEffect } from 'react'
import { getAlertsForBoard, createAlert, toggleAlert, deleteAlert } from '@/lib/actions/alertActions'
import type { PriceAlert } from '@/lib/types/marketdata'

interface AlertsModalProps {
    boardId: string
    ticker: string
    currency: string
    onClose: () => void
}

export function AlertsModal({ boardId, ticker, currency, onClose }: AlertsModalProps) {
    const [alerts, setAlerts] = useState<PriceAlert[]>([])
    const [loading, setLoading] = useState(true)
    const [creating, setCreating] = useState(false)

    // New alert form
    const [condition, setCondition] = useState<'above' | 'below'>('above')
    const [targetPrice, setTargetPrice] = useState('')
    const [error, setError] = useState<string | null>(null)

    // Fetch alerts
    useEffect(() => {
        async function load() {
            const data = await getAlertsForBoard(boardId)
            setAlerts(data)
            setLoading(false)
        }
        load()
    }, [boardId])

    // Create alert
    const handleCreate = async () => {
        const price = parseFloat(targetPrice)
        if (isNaN(price) || price <= 0) {
            setError('Enter a valid price')
            return
        }

        setCreating(true)
        setError(null)

        const result = await createAlert(boardId, ticker, condition, price)
        if (result.success) {
            // Refresh alerts
            const data = await getAlertsForBoard(boardId)
            setAlerts(data)
            setTargetPrice('')
        } else {
            setError(result.error || 'Failed to create alert')
        }
        setCreating(false)
    }

    // Toggle alert
    const handleToggle = async (alert: PriceAlert) => {
        await toggleAlert(alert.id, !alert.is_active)
        setAlerts(alerts.map(a =>
            a.id === alert.id ? { ...a, is_active: !a.is_active } : a
        ))
    }

    // Delete alert
    const handleDelete = async (alertId: string) => {
        await deleteAlert(alertId)
        setAlerts(alerts.filter(a => a.id !== alertId))
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                onClick={onClose}
            />

            {/* Modal */}
            <div className="relative bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl w-full max-w-md p-6">
                {/* Header */}
                <div className="flex items-center justify-between mb-6">
                    <div>
                        <h2 className="text-xl font-semibold text-white">Price Alerts</h2>
                        <p className="text-sm text-slate-400">{ticker}</p>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* Create Alert Form */}
                <div className="mb-6 p-4 bg-slate-800/50 rounded-xl border border-slate-700/50">
                    <h3 className="text-sm font-medium text-slate-300 mb-3">New Alert</h3>
                    <div className="flex gap-2">
                        <select
                            value={condition}
                            onChange={(e) => setCondition(e.target.value as 'above' | 'below')}
                            className="px-3 py-2 bg-slate-800 border border-slate-600 rounded-lg text-white text-sm"
                        >
                            <option value="above">Price ≥</option>
                            <option value="below">Price ≤</option>
                        </select>
                        <div className="relative flex-1">
                            <label className="text-xs text-slate-400 mb-1.5 block">Target Price ({currency})</label>
                            <div className="relative">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 font-medium">$</span>
                                <input
                                    type="number"
                                    value={targetPrice}
                                    onChange={(e) => setTargetPrice(e.target.value)}
                                    className="w-full bg-slate-900/50 border border-slate-600 rounded-lg py-2.5 pl-7 pr-3 text-white focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500 transition-all font-mono text-lg"
                                    placeholder="0.00"
                                    step="0.01"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="mt-4 flex items-center gap-2 text-xs text-slate-400 bg-slate-900/50 p-2 rounded-lg border border-slate-700/50">
                        <svg className="w-4 h-4 text-cyan-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                        </svg>
                        <span>Alerts sent to your account email via Resend</span>
                    </div>

                    <div className="flex justify-end gap-2 mt-4">
                        <button
                            onClick={handleCreate}
                            disabled={creating || !targetPrice}
                            className="px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-white font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {creating ? '...' : 'Add Alert'}
                        </button>
                    </div>
                    {error && (
                        <p className="mt-2 text-sm text-red-400">{error}</p>
                    )}
                </div>

                {/* Alerts List */}
                <div className="space-y-2 max-h-64 overflow-y-auto">
                    {loading ? (
                        <div className="text-center py-8 text-slate-500">Loading...</div>
                    ) : alerts.length === 0 ? (
                        <div className="text-center py-8 text-slate-500">
                            No alerts set
                        </div>
                    ) : (
                        alerts.map((alert) => (
                            <div
                                key={alert.id}
                                className={`flex items-center justify-between p-3 rounded-lg border ${alert.is_active
                                    ? 'bg-slate-800/50 border-slate-700/50'
                                    : 'bg-slate-800/20 border-slate-700/30 opacity-60'
                                    }`}
                            >
                                <div className="flex items-center gap-3">
                                    {/* Toggle */}
                                    <button
                                        onClick={() => handleToggle(alert)}
                                        className={`w-10 h-6 rounded-full transition-colors ${alert.is_active ? 'bg-cyan-500' : 'bg-slate-600'
                                            }`}
                                    >
                                        <div className={`w-4 h-4 mx-1 rounded-full bg-white transition-transform ${alert.is_active ? 'translate-x-4' : ''
                                            }`} />
                                    </button>

                                    {/* Info */}
                                    <div>
                                        <span className={`text-sm font-medium ${alert.condition === 'above' ? 'text-emerald-400' : 'text-red-400'
                                            }`}>
                                            {alert.condition === 'above' ? '↑ Above' : '↓ Below'}
                                        </span>
                                        <span className="text-white font-semibold ml-2">
                                            ${alert.target_price.toFixed(2)}
                                        </span>
                                    </div>
                                </div>

                                {/* Delete */}
                                <button
                                    onClick={() => handleDelete(alert.id)}
                                    className="p-1.5 text-slate-500 hover:text-red-400 transition-colors"
                                >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                    </svg>
                                </button>
                            </div>
                        ))
                    )}
                </div>

                {/* Footer */}
                <div className="mt-6 pt-4 border-t border-slate-700/50 text-center">
                    <p className="text-xs text-slate-500">
                        Alerts are checked every 15 minutes. 12-hour cooldown between triggers.
                    </p>
                </div>
            </div>
        </div>
    )
}
