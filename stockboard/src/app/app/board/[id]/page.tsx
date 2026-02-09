import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { BoardCanvas } from '@/components/canvas/BoardCanvas'
import type { Board } from '@/lib/types'

interface Props {
    params: Promise<{ id: string }>
}

export default async function BoardPage({ params }: Props) {
    const { id } = await params
    const supabase = await createClient()

    // Verify board exists and user has access
    const { data: board, error } = await supabase
        .from('boards')
        .select('*')
        .eq('id', id)
        .single()

    if (error || !board) {
        notFound()
    }

    const boardData = board as Board

    return (
        <BoardCanvas
            boardId={id}
            boardName={boardData.name}
            ticker={boardData.ticker || ''}
            basePrice={boardData.base_price}
            basePriceTs={boardData.base_price_ts}
            currency={boardData.currency}
        />
    )
}
