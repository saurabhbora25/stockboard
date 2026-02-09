'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { setBaselineNow, updateBoardTicker } from '@/lib/actions/boardActions'
import type { Quote } from '@/lib/types/marketdata'

interface BoardMarketStripProps {
    boardId: string
    ticker: string
    basePrice: number | null
    basePriceTs: string | null
    currency: string | null
}

export function BoardMarketStrip({
    boardId,
    ticker,
    basePrice,
    basePriceTs,
    currency: initialCurrency,
}: BoardMarketStripProps) {
    const [quote, setQuote] = useState<Quote | null>(null)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const router = useRouter()
    const [isEditingTicker, setIsEditingTicker] = useState(false)
    const [tickerInput, setTickerInput] = useState(ticker)
    const [settingBaseline, setSettingBaseline] = useState(false)

    // Fetch quote
    const fetchQuote = useCallback(async () => {
        if (!ticker) return

        setLoading(true)
        setError(null)

        try {
            const res = await fetch(`/api/quote?ticker=${encodeURIComponent(ticker)}`)
            const data = await res.json()

            if (!res.ok) {
                throw new Error(data.error || 'Failed to fetch quote')
            }

            setQuote({
                ticker: data.ticker,
                price: data.price,
                currency: data.currency,
                asOf: new Date(data.asOf),
                isStale: data.isStale,
            })
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to fetch quote')
        } finally {
            setLoading(false)
        }
    }, [ticker])

    // Initial fetch and auto-refresh
    useEffect(() => {
        if (ticker) {
            fetchQuote()
            const interval = setInterval(fetchQuote, 3600000) // 1 hour
            return () => clearInterval(interval)
        }
    }, [ticker, fetchQuote])

    // Calculate delta
    const delta = quote && basePrice ? quote.price - basePrice : null
    const deltaPercent = delta !== null && basePrice ? (delta / basePrice) * 100 : null
    const isPositive = delta !== null && delta >= 0

    // Handle baseline set
    const handleSetBaseline = async () => {
        setSettingBaseline(true)
        const result = await setBaselineNow(boardId)
        if (!result.success) {
            setError(result.error || 'Failed to set baseline')
        } else {
            // Refresh the page data without full reload
            router.refresh()
        }
        setSettingBaseline(false)
    }

    // Handle ticker update
    const handleTickerUpdate = async () => {
        if (tickerInput.trim().toUpperCase() === ticker) {
            setIsEditingTicker(false)
            return
        }

        const result = await updateBoardTicker(boardId, tickerInput.trim(), true)
        if (result.success) {
            router.refresh()
        } else {
            setError(result.error || 'Failed to update ticker')
        }
        setIsEditingTicker(false)
    }

    // Format currency
    const formatPrice = (price: number, curr: string | null) => {
        const formatter = new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: curr || 'USD',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        })
        return formatter.format(price)
    }

    // No ticker set
    if (!ticker) {
        return (
            <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-800/80 backdrop-blur rounded-lg border border-slate-700/50">
                <span className="text-slate-500 text-sm">No ticker</span>
                <button
                    onClick={() => setIsEditingTicker(true)}
                    className="text-xs text-cyan-400 hover:text-cyan-300"
                >
                    Add
                </button>
                {isEditingTicker && (
                    <div className="flex items-center gap-1">
                        <input
                            type="text"
                            value={tickerInput}
                            onChange={(e) => setTickerInput(e.target.value.toUpperCase())}
                            className="w-72 px-3 py-1.5 bg-slate-900 border border-slate-600 rounded text-white text-sm uppercase shadow-inner"
                            placeholder="Type ticker (e.g. RELIANCE.NS)..."
                            autoFocus
                            onKeyDown={(e) => {
                                e.stopPropagation()
                                if (e.key === 'Enter') handleTickerUpdate()
                                if (e.key === 'Escape') setIsEditingTicker(false)
                            }}
                        />
                        <button
                            onClick={handleTickerUpdate}
                            className="text-xs text-emerald-400 hover:text-emerald-300"
                        >
                            Set
                        </button>
                    </div>
                )}
            </div>
        )
    }

    // Fix paste propagation
    const handlePaste = (e: React.ClipboardEvent) => {
        e.stopPropagation()
    }

    return (
        <div
            className="flex items-center gap-4 px-4 py-2 glass-card rounded-full transition-all duration-300 hover:shadow-cyan-500/10"
            onPaste={handlePaste}
        >
            {/* Ticker / Baseline */}
            <div className="flex items-center gap-3">
                {isEditingTicker ? (
                    <input
                        type="text"
                        value={tickerInput}
                        onChange={(e) => setTickerInput(e.target.value.toUpperCase())}
                        className="w-72 px-2 py-0.5 bg-slate-900 border border-slate-600 rounded text-white text-sm uppercase font-bold"
                        autoFocus
                        onKeyDown={(e) => {
                            e.stopPropagation()
                            if (e.key === 'Enter') handleTickerUpdate()
                            if (e.key === 'Escape') {
                                setTickerInput(ticker)
                                setIsEditingTicker(false)
                            }
                        }}
                        onBlur={() => {
                            setTickerInput(ticker)
                            setIsEditingTicker(false)
                        }}
                    />
                ) : (
                    <button
                        onClick={() => setIsEditingTicker(true)}
                        className="px-2.5 py-1 bg-cyan-500/20 text-cyan-400 font-bold text-sm rounded-lg hover:bg-cyan-500/30 transition-colors"
                        title="Click to change ticker"
                    >
                        {ticker}
                    </button>
                )}
            </div>

            {/* Divider */}
            <div className="w-px h-6 bg-slate-700" />

            {/* Price Info */}
            {loading && !quote ? (
                <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
                    <span className="text-slate-400 text-sm">Loading...</span>
                </div>
            ) : error && !quote ? (
                <div className="flex items-center gap-2">
                    <span className="text-red-400 text-sm">{error}</span>
                    <button
                        onClick={fetchQuote}
                        className="text-xs text-slate-400 hover:text-white"
                    >
                        Retry
                    </button>
                </div>
            ) : quote ? (
                <>
                    {/* Current Price */}
                    <div className="flex items-center gap-2">
                        <span className="text-white font-semibold text-lg">
                            {formatPrice(quote.price, quote.currency)}
                        </span>
                        {quote.isStale && (
                            <span className="px-1.5 py-0.5 bg-amber-500/20 text-amber-400 text-xs rounded" title="Using cached price">
                                Stale
                            </span>
                        )}
                    </div>

                    {/* Delta (if baseline exists) */}
                    {basePrice !== null && delta !== null && deltaPercent !== null ? (
                        <div className={`flex items-center gap-1 px-2 py-1 rounded-lg ${isPositive ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'
                            }`}>
                            <span className="text-sm font-medium">
                                {isPositive ? '+' : ''}{formatPrice(delta, quote.currency)}
                            </span>
                            <span className="text-xs opacity-80">
                                ({isPositive ? '+' : ''}{deltaPercent.toFixed(2)}%)
                            </span>
                        </div>
                    ) : (
                        <button
                            onClick={handleSetBaseline}
                            disabled={settingBaseline}
                            className="flex items-center gap-1 px-2 py-1 bg-slate-700/50 hover:bg-slate-700 text-slate-300 text-xs rounded-lg transition-colors disabled:opacity-50"
                            title="Set current price as research baseline"
                        >
                            {settingBaseline ? (
                                <div className="w-3 h-3 border border-current border-t-transparent rounded-full animate-spin" />
                            ) : (
                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                </svg>
                            )}
                            Set Baseline
                        </button>
                    )}

                    {/* Refresh Button */}
                    <button
                        onClick={fetchQuote}
                        disabled={loading}
                        className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-700/50 rounded-lg transition-colors disabled:opacity-50"
                        title="Refresh price"
                    >
                        <svg className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                        </svg>
                    </button>
                </>
            ) : null}
        </div>
    )
}
