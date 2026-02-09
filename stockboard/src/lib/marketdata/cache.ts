// Price Cache Service (Server-only)
// Uses Supabase service role to access price_cache table

import { createClient } from '@supabase/supabase-js'
import type { CachedQuote } from '@/lib/types/marketdata'

// Create service role client for server-only operations
function getServiceClient() {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

    if (!serviceRoleKey) {
        throw new Error('SUPABASE_SERVICE_ROLE_KEY is required for cache operations')
    }

    return createClient(supabaseUrl, serviceRoleKey)
}

// Cache TTL in seconds (default 120s, configurable via env)
export function getCacheTTL(): number {
    const envTTL = process.env.QUOTE_TTL_SECONDS
    if (envTTL) {
        const parsed = parseInt(envTTL, 10)
        if (!isNaN(parsed) && parsed > 0) {
            return parsed
        }
    }
    return 120 // Default 2 minutes
}

/**
 * Get cached quote for a ticker
 */
export async function getCachedQuote(ticker: string): Promise<CachedQuote | null> {
    const supabase = getServiceClient()
    const cacheKey = ticker.trim().toUpperCase()

    const { data, error } = await supabase
        .from('price_cache')
        .select('*')
        .eq('ticker', cacheKey)
        .single()

    if (error || !data) {
        return null
    }

    return {
        ticker: data.ticker,
        price: data.price,
        currency: data.currency,
        source_ts: new Date(data.source_ts),
        updated_at: new Date(data.updated_at),
    }
}

/**
 * Check if cached quote is still fresh
 */
export function isCacheFresh(cachedQuote: CachedQuote): boolean {
    const ttlMs = getCacheTTL() * 1000
    const now = Date.now()
    const cacheAge = now - cachedQuote.updated_at.getTime()
    return cacheAge < ttlMs
}

/**
 * Set/update cached quote
 */
export async function setCachedQuote(
    ticker: string,
    price: number,
    currency: string,
    sourceTs: Date
): Promise<void> {
    const supabase = getServiceClient()
    const cacheKey = ticker.trim().toUpperCase()

    const { error } = await supabase
        .from('price_cache')
        .upsert({
            ticker: cacheKey,
            price,
            currency,
            source_ts: sourceTs.toISOString(),
            updated_at: new Date().toISOString(),
        }, {
            onConflict: 'ticker',
        })

    if (error) {
        console.error('Failed to update price cache:', error)
        // Don't throw - cache failure shouldn't break the app
    }
}

/**
 * Get multiple cached quotes efficiently
 */
export async function getCachedQuotes(tickers: string[]): Promise<Map<string, CachedQuote>> {
    const supabase = getServiceClient()
    const cacheKeys = tickers.map(t => t.trim().toUpperCase())

    const { data, error } = await supabase
        .from('price_cache')
        .select('*')
        .in('ticker', cacheKeys)

    const result = new Map<string, CachedQuote>()

    if (error || !data) {
        return result
    }

    for (const row of data) {
        result.set(row.ticker, {
            ticker: row.ticker,
            price: row.price,
            currency: row.currency,
            source_ts: new Date(row.source_ts),
            updated_at: new Date(row.updated_at),
        })
    }

    return result
}
