// Server Actions for Price Alerts
'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import type { PriceAlert } from '@/lib/types/marketdata'

/**
 * Get alerts for a board
 */
export async function getAlertsForBoard(boardId: string): Promise<PriceAlert[]> {
    const supabase = await createClient()

    const { data, error } = await supabase
        .from('price_alerts')
        .select('*')
        .eq('board_id', boardId)
        .order('created_at', { ascending: false })

    if (error) {
        console.error('Failed to fetch alerts:', error)
        return []
    }

    return data as PriceAlert[]
}

/**
 * Create a new alert
 */
export async function createAlert(
    boardId: string,
    ticker: string,
    condition: 'above' | 'below',
    targetPrice: number
): Promise<{ success: boolean; error?: string }> {
    const supabase = await createClient()

    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
        return { success: false, error: 'Not authenticated' }
    }

    if (targetPrice <= 0) {
        return { success: false, error: 'Target price must be positive' }
    }

    const { error } = await supabase
        .from('price_alerts')
        .insert({
            user_id: user.id,
            board_id: boardId,
            ticker: ticker.trim().toUpperCase(),
            condition,
            target_price: targetPrice,
            is_active: true,
            cooldown_minutes: 720, // 12 hours
        })

    if (error) {
        console.error('Failed to create alert:', error)
        return { success: false, error: 'Failed to create alert' }
    }

    revalidatePath(`/app/board/${boardId}`)
    return { success: true }
}

/**
 * Toggle alert active status
 */
export async function toggleAlert(
    alertId: string,
    isActive: boolean
): Promise<{ success: boolean; error?: string }> {
    const supabase = await createClient()

    const { error } = await supabase
        .from('price_alerts')
        .update({ is_active: isActive })
        .eq('id', alertId)

    if (error) {
        return { success: false, error: 'Failed to update alert' }
    }

    return { success: true }
}

/**
 * Delete an alert
 */
export async function deleteAlert(alertId: string): Promise<{ success: boolean; error?: string }> {
    const supabase = await createClient()

    const { error } = await supabase
        .from('price_alerts')
        .delete()
        .eq('id', alertId)

    if (error) {
        return { success: false, error: 'Failed to delete alert' }
    }

    return { success: true }
}

/**
 * Get all active alerts (for cron job)
 */
export async function getActiveAlerts() {
    const supabase = await createClient()

    const { data, error } = await supabase
        .from('price_alerts')
        .select(`
            *,
            boards!inner(name, user_id),
            auth.users!inner(email)
        `)
        .eq('is_active', true)

    if (error) {
        console.error('Failed to fetch active alerts:', error)
        return []
    }

    return data
}
