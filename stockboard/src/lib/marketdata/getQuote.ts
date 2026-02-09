// Main Quote Service (Server-only)
// Orchestrates cache -> fetch -> fallback

import { fetchYahooQuote, normalizeTicker } from './yahoo'
import { getCachedQuote, setCachedQuote, isCacheFresh, getCachedQuotes } from './cache'
import type { Quote } from '@/lib/types/marketdata'

export interface GetQuoteResult extends Quote {
    // All fields from Quote
}

/**
 * Get quote for a ticker with caching
 * 1. Check cache (if fresh, return)
 * 2. Fetch from Yahoo
 * 3. On failure, return stale cache if available
 */
export async function getQuote(ticker: string): Promise<GetQuoteResult> {
    const cacheKey = normalizeTicker(ticker)

    if (!cacheKey) {
        throw new Error('Ticker cannot be empty')
    }

    // Step 1: Check cache
    const cached = await getCachedQuote(cacheKey)

    if (cached && isCacheFresh(cached)) {
        return {
            ticker: cacheKey,
            price: cached.price,
            currency: cached.currency,
            asOf: cached.source_ts,
            isStale: false,
        }
    }

    // Step 2: Fetch fresh quote
    try {
        const yahooResult = await fetchYahooQuote(cacheKey)

        // Update cache
        await setCachedQuote(cacheKey, yahooResult.price, yahooResult.currency, yahooResult.asOf)

        return {
            ticker: cacheKey,
            price: yahooResult.price,
            currency: yahooResult.currency,
            asOf: yahooResult.asOf,
            isStale: false,
        }
    } catch (fetchError) {
        // Step 3: Fallback to stale cache
        if (cached) {
            console.warn(`Using stale cache for ${cacheKey}:`, fetchError)
            return {
                ticker: cacheKey,
                price: cached.price,
                currency: cached.currency,
                asOf: cached.source_ts,
                isStale: true,
            }
        }

        // No cache available, re-throw
        throw fetchError
    }
}

/**
 * Get quotes for multiple tickers efficiently
 * Batches cache lookups and fetches
 */
export async function getQuotes(tickers: string[]): Promise<Map<string, GetQuoteResult>> {
    const uniqueTickers = [...new Set(tickers.map(normalizeTicker).filter(Boolean))]
    const results = new Map<string, GetQuoteResult>()

    if (uniqueTickers.length === 0) {
        return results
    }

    // Batch cache lookup
    const cachedQuotes = await getCachedQuotes(uniqueTickers)
    const tickersToFetch: string[] = []

    // Check which tickers have fresh cache
    for (const ticker of uniqueTickers) {
        const cached = cachedQuotes.get(ticker)
        if (cached && isCacheFresh(cached)) {
            results.set(ticker, {
                ticker,
                price: cached.price,
                currency: cached.currency,
                asOf: cached.source_ts,
                isStale: false,
            })
        } else {
            tickersToFetch.push(ticker)
        }
    }

    // Fetch remaining tickers (with concurrency limit)
    const CONCURRENCY = 5
    for (let i = 0; i < tickersToFetch.length; i += CONCURRENCY) {
        const batch = tickersToFetch.slice(i, i + CONCURRENCY)
        const fetchPromises = batch.map(async (ticker) => {
            try {
                const quote = await getQuote(ticker)
                results.set(ticker, quote)
            } catch (error) {
                // Check if we have stale cache
                const stale = cachedQuotes.get(ticker)
                if (stale) {
                    results.set(ticker, {
                        ticker,
                        price: stale.price,
                        currency: stale.currency,
                        asOf: stale.source_ts,
                        isStale: true,
                    })
                }
                // Else: ticker just won't be in results
                console.error(`Failed to fetch quote for ${ticker}:`, error)
            }
        })
        await Promise.all(fetchPromises)
    }

    return results
}
