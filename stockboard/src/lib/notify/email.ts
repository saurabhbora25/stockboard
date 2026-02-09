// Email Notification Service
// Uses Resend API via fetch to avoid extra dependencies

interface SendAlertEmailParams {
    to: string
    boardName: string
    ticker: string
    condition: 'above' | 'below'
    targetPrice: number
    currentPrice: number
    boardId: string
}

export async function sendAlertEmail({
    to,
    boardName,
    ticker,
    condition,
    targetPrice,
    currentPrice,
    boardId,
}: SendAlertEmailParams): Promise<boolean> {
    const apiKey = process.env.RESEND_API_KEY

    if (!apiKey) {
        console.warn('RESEND_API_KEY not set, skipping email')
        return false
    }

    const priceFormatted = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(currentPrice)
    const targetFormatted = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(targetPrice)
    const direction = condition === 'above' ? 'risen above' : 'fallen below'
    const emoji = condition === 'above' ? '📈' : '📉'

    const html = `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
            <h2>${emoji} Price Alert: ${ticker}</h2>
            <p><strong>${ticker}</strong> has ${direction} your target price of <strong>${targetFormatted}</strong>.</p>
            
            <div style="background: #f1f5f9; padding: 16px; border-radius: 8px; margin: 20px 0;">
                <p style="margin: 0; font-size: 1.25rem;">Current Price: <strong>${priceFormatted}</strong></p>
                <p style="margin: 8px 0 0; color: #64748b;">Board: ${boardName}</p>
            </div>
            
            <a href="${process.env.NEXT_PUBLIC_APP_URL}/app/board/${boardId}" 
               style="display: inline-block; background: #10b981; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">
                View Board
            </a>
        </div>
    `

    try {
        const response = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                from: 'StockBoard Alerts <alerts@resend.dev>', // Update this with verified domain in prod
                to: [to],
                subject: `${emoji} ${ticker} Alert: ${priceFormatted}`,
                html,
            }),
        })

        if (!response.ok) {
            const error = await response.text()
            console.error('Resend API error:', error)
            return false
        }

        return true
    } catch (error) {
        console.error('Failed to send email:', error)
        return false
    }
}
