'use client'

import { useState } from 'react'

export default function DiagnosticsPage() {
    const [ticker, setTicker] = useState('AAPL')
    const [quoteResult, setQuoteResult] = useState<any>(null)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const testQuote = async () => {
        setLoading(true)
        setError(null)
        setQuoteResult(null)
        try {
            const res = await fetch(`/api/quote?ticker=${ticker}`)
            const data = await res.json()
            setQuoteResult(data)
        } catch (err: any) {
            setError(err.message || 'Failed')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="p-8 bg-slate-900 min-h-screen text-white">
            <h1 className="text-2xl font-bold mb-6">Market Data Diagnostics</h1>

            <div className="mb-8 p-6 bg-slate-800 rounded-xl">
                <h2 className="text-xl font-semibold mb-4">1. Test Quote API (Yahoo + Cache)</h2>
                <div className="flex gap-4 mb-4">
                    <input
                        type="text"
                        value={ticker}
                        onChange={(e) => setTicker(e.target.value.toUpperCase())}
                        className="px-4 py-2 bg-slate-900 border border-slate-700 rounded text-white"
                        placeholder="AAPL"
                    />
                    <button
                        onClick={testQuote}
                        disabled={loading}
                        className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 rounded disabled:opacity-50"
                    >
                        {loading ? 'Fetching...' : 'Fetch Quote'}
                    </button>
                </div>

                {quoteResult && (
                    <pre className="bg-slate-950 p-4 rounded overflow-auto text-xs font-mono text-green-400">
                        {JSON.stringify(quoteResult, null, 2)}
                    </pre>
                )}

                {error && (
                    <div className="text-red-400 mt-2">{error}</div>
                )}
            </div>

            <div className="p-6 bg-slate-800 rounded-xl">
                <h2 className="text-xl font-semibold mb-4">2. Integration Tests</h2>
                <ul className="list-disc pl-5 space-y-2 text-slate-300">
                    <li>Create a board with ticker <strong>MSFT</strong> → Verify baseline price is set.</li>
                    <li>Open board → Verify Market Strip shows price and 0.00% delta.</li>
                    <li>Wait 2 mins → Verify auto-refresh (or click refresh button).</li>
                    <li>Create Alert "Above $1" → Should be active.</li>
                    <li>Check your email (if RESEND_API_KEY set) after 15 mins (or manually hit cron).</li>
                </ul>
            </div>
        </div>
    )
}
