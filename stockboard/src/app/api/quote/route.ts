// GET /api/quote?ticker=AAPL
// Returns current quote for a ticker

import { NextRequest, NextResponse } from 'next/server'
import { getQuote } from '@/lib/marketdata'

export async function GET(request: NextRequest) {
    const ticker = request.nextUrl.searchParams.get('ticker')

    if (!ticker) {
        return NextResponse.json(
            { error: 'Missing ticker parameter' },
            { status: 400 }
        )
    }

    try {
        const quote = await getQuote(ticker)

        return NextResponse.json({
            ticker: quote.ticker,
            price: quote.price,
            currency: quote.currency,
            asOf: quote.asOf.toISOString(),
            isStale: quote.isStale,
        })
    } catch (error) {
        console.error('Quote fetch error:', error)

        const message = error instanceof Error ? error.message : 'Failed to fetch quote'
        return NextResponse.json(
            { error: message },
            { status: 500 }
        )
    }
}
