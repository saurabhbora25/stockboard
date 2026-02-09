// Yahoo Finance Quote Fetcher (Server-only)
// Uses unofficial Yahoo Finance API endpoint

export interface YahooQuoteResult {
    price: number
    currency: string
    asOf: Date
}

/**
 * Fetch quote from Yahoo Finance
 * @param ticker Stock ticker symbol (e.g., "AAPL", "MSFT")
 * @returns Quote data or throws error
 */
export async function fetchYahooQuote(ticker: string): Promise<YahooQuoteResult> {
    const normalizedTicker = ticker.trim().toUpperCase()

    if (!normalizedTicker) {
        throw new Error('Ticker cannot be empty')
    }

    // Yahoo Finance v8 API endpoint
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(normalizedTicker)}?interval=1d&range=1d`

    try {
        const response = await fetch(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            },
            next: { revalidate: 0 }, // Don't cache at Next.js level
        })

        if (!response.ok) {
            if (response.status === 404) {
                throw new Error(`Ticker not found: ${normalizedTicker}`)
            }
            throw new Error(`Yahoo Finance API error: ${response.status}`)
        }

        const data = await response.json()

        const result = data?.chart?.result?.[0]
        if (!result) {
            throw new Error(`No data returned for ticker: ${normalizedTicker}`)
        }

        const meta = result.meta
        if (!meta) {
            throw new Error(`Invalid response structure for ticker: ${normalizedTicker}`)
        }

        const price = meta.regularMarketPrice
        const currency = meta.currency || 'USD'
        const timestamp = meta.regularMarketTime

        if (typeof price !== 'number' || isNaN(price)) {
            throw new Error(`Invalid price for ticker: ${normalizedTicker}`)
        }

        return {
            price,
            currency,
            asOf: timestamp ? new Date(timestamp * 1000) : new Date(),
        }
    } catch (error) {
        if (error instanceof Error) {
            throw error
        }
        throw new Error(`Failed to fetch quote for ${normalizedTicker}`)
    }
}

/**
 * Normalize ticker for cache key
 */
export function normalizeTicker(ticker: string): string {
    return ticker.trim().toUpperCase()
}
