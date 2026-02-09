// Market Data Types

export interface Quote {
    ticker: string
    price: number
    currency: string
    asOf: Date
    isStale: boolean
}

export interface CachedQuote {
    ticker: string
    price: number
    currency: string
    source_ts: Date
    updated_at: Date
}

export interface PriceAlert {
    id: string
    user_id: string
    board_id: string
    ticker: string
    condition: 'above' | 'below'
    target_price: number
    is_active: boolean
    cooldown_minutes: number
    last_triggered_at: Date | null
    created_at: Date
}

export interface BoardWithMarketData {
    id: string
    user_id: string
    name: string
    ticker: string
    base_price: number | null
    base_price_ts: Date | null
    currency: string | null
    created_at: string
    updated_at: string
}

export interface WatchlistItem {
    board_id: string
    board_name: string
    ticker: string
    current_price: number | null
    base_price: number | null
    delta_percent: number | null
    currency: string | null
    active_alerts_count: number
    is_stale: boolean
}

export interface AlertWithBoard extends PriceAlert {
    board_name: string
    user_email: string
}
