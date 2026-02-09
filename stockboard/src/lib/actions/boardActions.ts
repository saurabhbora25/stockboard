// Server Actions for Board Operations
'use server'

import { createClient } from '@/lib/supabase/server'
import { getQuote, getQuotes } from '@/lib/marketdata'
import { revalidatePath } from 'next/cache'
import type { WatchlistItem } from '@/lib/types'

interface CreateBoardResult {
    success: boolean
    boardId?: string
    error?: string
}

/**
 * Create a new board with ticker and baseline price
 */
export async function createBoard(name: string, ticker: string): Promise<CreateBoardResult> {
    const supabase = await createClient()

    // Get current user
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
        return { success: false, error: 'Not authenticated' }
    }

    // Validate inputs
    const trimmedName = name.trim()
    const trimmedTicker = ticker.trim().toUpperCase()

    if (!trimmedName) {
        return { success: false, error: 'Board name is required' }
    }

    // Fetch baseline price (optional - don't fail if quote fails)
    let basePrice: number | null = null
    let currency: string | null = null
    let basePriceTs: Date | null = null

    if (trimmedTicker) {
        try {
            const quote = await getQuote(trimmedTicker)
            basePrice = quote.price
            currency = quote.currency
            basePriceTs = new Date()
        } catch (error) {
            console.warn(`Could not fetch baseline for ${trimmedTicker}:`, error)
            // Continue with null baseline
        }
    }

    // Create board
    const { data, error } = await supabase
        .from('boards')
        .insert({
            user_id: user.id,
            name: trimmedName,
            ticker: trimmedTicker,
            base_price: basePrice,
            base_price_ts: basePriceTs?.toISOString() || null,
            currency,
        })
        .select('id')
        .single()

    if (error) {
        console.error('Create board error:', error)
        return { success: false, error: 'Failed to create board' }
    }

    revalidatePath('/app')
    return { success: true, boardId: data.id }
}

/**
 * Set baseline price to current quote
 */
export async function setBaselineNow(boardId: string): Promise<{ success: boolean; error?: string }> {
    const supabase = await createClient()

    // Get current user
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
        return { success: false, error: 'Not authenticated' }
    }

    // Get board (RLS ensures user owns it)
    const { data: board, error: boardError } = await supabase
        .from('boards')
        .select('id, ticker')
        .eq('id', boardId)
        .single()

    if (boardError || !board) {
        return { success: false, error: 'Board not found' }
    }

    if (!board.ticker) {
        return { success: false, error: 'Board has no ticker set' }
    }

    // Fetch current quote
    try {
        const quote = await getQuote(board.ticker)

        // Update board with baseline
        const { error: updateError } = await supabase
            .from('boards')
            .update({
                base_price: quote.price,
                base_price_ts: new Date().toISOString(),
                currency: quote.currency,
            })
            .eq('id', boardId)

        if (updateError) {
            return { success: false, error: 'Failed to update baseline' }
        }

        revalidatePath(`/app/board/${boardId}`)
        return { success: true }
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Failed to fetch quote'
        return { success: false, error: message }
    }
}

/**
 * Update board ticker
 */
export async function updateBoardTicker(
    boardId: string,
    newTicker: string,
    resetBaseline: boolean = true
): Promise<{ success: boolean; error?: string }> {
    const supabase = await createClient()

    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
        return { success: false, error: 'Not authenticated' }
    }

    const trimmedTicker = newTicker.trim().toUpperCase()

    // Prepare update data
    const updateData: Record<string, unknown> = {
        ticker: trimmedTicker,
    }

    // Optionally reset baseline
    if (resetBaseline && trimmedTicker) {
        try {
            const quote = await getQuote(trimmedTicker)
            updateData.base_price = quote.price
            updateData.base_price_ts = new Date().toISOString()
            updateData.currency = quote.currency
        } catch {
            // Set baseline to null if quote fails
            updateData.base_price = null
            updateData.base_price_ts = null
            updateData.currency = null
        }
    } else if (resetBaseline) {
        // Clearing ticker, clear baseline too
        updateData.base_price = null
        updateData.base_price_ts = null
        updateData.currency = null
    }

    const { error } = await supabase
        .from('boards')
        .update(updateData)
        .eq('id', boardId)

    if (error) {
        return { success: false, error: 'Failed to update ticker' }
    }

    revalidatePath(`/app/board/${boardId}`)
    revalidatePath('/app')
    return { success: true }
}

/**
 * Get board with market data
 */
export async function getBoardWithQuote(boardId: string) {
    const supabase = await createClient()

    const { data: board, error } = await supabase
        .from('boards')
        .select('*')
        .eq('id', boardId)
        .single()

    if (error || !board) {
        return null
    }

    // Fetch current quote if ticker exists
    let currentQuote = null
    if (board.ticker) {
        try {
            currentQuote = await getQuote(board.ticker)
        } catch (error) {
            console.warn('Failed to fetch quote:', error)
        }
    }

    return {
        ...board,
        currentQuote,
    }
}

/**
 * Get dashboard watchlist data
 */
export async function getWatchlist(): Promise<WatchlistItem[]> {
    const supabase = await createClient()

    // Get all boards with active alerts count
    const { data: boards, error } = await supabase
        .from('boards')
        .select(`
            id, name, ticker, base_price, base_price_ts, currency,
            price_alerts(count)
        `)
        .order('updated_at', { ascending: false })

    if (error || !boards) {
        console.error('Watchlist fetch error:', error)
        return []
    }

    // Collect tickers for batch fetching
    const tickers = boards
        .map(b => b.ticker)
        .filter(t => t && t.trim().length > 0)

    const quotes = await getQuotes(tickers)

    return boards.map(board => {
        const quote = board.ticker ? quotes.get(board.ticker) : null

        let deltaPercent = null
        if (quote && board.base_price) {
            deltaPercent = ((quote.price - board.base_price) / board.base_price) * 100
        }

        // Helper to safely get count
        const alertsCount = board.price_alerts?.[0]?.count || 0

        return {
            board_id: board.id,
            board_name: board.name,
            ticker: board.ticker || '',
            current_price: quote?.price || null,
            base_price: board.base_price,
            delta_percent: deltaPercent,
            currency: quote?.currency || board.currency,
            active_alerts_count: typeof alertsCount === 'number' ? alertsCount : 0,
            is_stale: quote?.isStale || false,
        }
    })
}
