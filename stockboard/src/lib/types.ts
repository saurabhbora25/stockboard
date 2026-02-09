export interface Board {
    id: string
    user_id: string
    name: string
    ticker: string
    base_price: number | null
    base_price_ts: string | null
    currency: string | null
    checklist_state?: Record<string, boolean> | null
    created_at: string
    updated_at: string
}

export interface Node {
    id: string
    board_id: string
    type: 'text' | 'image'
    position_x: number
    position_y: number
    width: number
    height: number
    content: string | null
    title: string | null
    source?: string | null
    image_url: string | null
    tags: string[]
    created_at: string
    updated_at: string
}

export type NodeInsert = Omit<Node, 'id' | 'created_at' | 'updated_at'>
export type NodeUpdate = Partial<Omit<Node, 'id' | 'board_id' | 'created_at' | 'updated_at'>>

// Re-export market data types for convenience
export type { Quote, PriceAlert, BoardWithMarketData, WatchlistItem } from './types/marketdata'
