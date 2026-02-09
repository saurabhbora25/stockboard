// Cron Job: Check Price Alerts
// Run every 15 minutes via Vercel Cron

import { NextRequest, NextResponse } from 'next/server'
import { getActiveAlerts } from '@/lib/actions/alertActions'
import { getQuotes } from '@/lib/marketdata'
import { sendAlertEmail } from '@/lib/notify/email'
import { createClient } from '@/lib/supabase/server' // For updating last_triggered_at

// Vercel Cron protection
const CRON_SECRET = process.env.CRON_SECRET

export async function GET(request: NextRequest) {
    // Verify auth header
    const authHeader = request.headers.get('authorization')
    if (CRON_SECRET && authHeader !== `Bearer ${CRON_SECRET}`) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    try {
        // 1. Get all active alerts
        const activeAlerts = await getActiveAlerts()

        if (!activeAlerts || activeAlerts.length === 0) {
            return NextResponse.json({ message: 'No active alerts' })
        }

        // 2. Fetch quotes for all unique tickers
        // Types from supabase join are a bit loose, cast safely
        const alerts = activeAlerts as any[]
        const tickers = [...new Set(alerts.map(a => a.ticker))]
        const quotes = await getQuotes(tickers)

        const triggeredAlerts = []
        const updates = []
        const supabase = await createClient()

        // 3. Evaluate alerts
        for (const alert of alerts) {
            const quote = quotes.get(alert.ticker)
            if (!quote) continue

            // Check cooldown (default 720 mins = 12 hours)
            if (alert.last_triggered_at) {
                const lastTrigger = new Date(alert.last_triggered_at)
                const now = new Date()
                const diffMinutes = (now.getTime() - lastTrigger.getTime()) / (1000 * 60)
                if (diffMinutes < alert.cooldown_minutes) {
                    continue // In cooldown
                }
            }

            let triggered = false
            if (alert.condition === 'above' && quote.price >= alert.target_price) {
                triggered = true
            } else if (alert.condition === 'below' && quote.price <= alert.target_price) {
                triggered = true
            }

            if (triggered) {
                // Send email
                const emailSent = await sendAlertEmail({
                    to: alert.auth.users.email,
                    boardName: alert.boards.name,
                    ticker: alert.ticker,
                    condition: alert.condition,
                    targetPrice: alert.target_price,
                    currentPrice: quote.price,
                    boardId: alert.board_id,
                })

                if (emailSent) {
                    triggeredAlerts.push(alert.id)
                    // Update last_triggered_at
                    updates.push(
                        supabase
                            .from('price_alerts')
                            .update({ last_triggered_at: new Date().toISOString() })
                            .eq('id', alert.id)
                    )
                }
            }
        }

        // Wait for all DB updates
        await Promise.all(updates)

        return NextResponse.json({
            processed: alerts.length,
            triggered: triggeredAlerts.length,
            ids: triggeredAlerts,
        })
    } catch (error) {
        console.error('Alert cron failed:', error)
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        )
    }
}
