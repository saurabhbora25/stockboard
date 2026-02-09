'use client'

import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Board } from '@/lib/types'

export function useBoards() {
    const [boards, setBoards] = useState<Board[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const supabase = createClient()

    const fetchBoards = useCallback(async () => {
        setLoading(true)
        setError(null)

        const { data, error } = await supabase
            .from('boards')
            .select('*')
            .order('updated_at', { ascending: false })

        if (error) {
            setError(error.message)
        } else {
            setBoards(data || [])
        }
        setLoading(false)
    }, [supabase])

    useEffect(() => {
        fetchBoards()
    }, [fetchBoards])

    const createBoard = async (name: string): Promise<Board | null> => {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
            setError('Not authenticated')
            return null
        }

        const { data, error } = await supabase
            .from('boards')
            .insert({ name, user_id: user.id })
            .select()
            .single()

        if (error) {
            setError(error.message)
            return null
        }

        setBoards(prev => [data, ...prev])
        return data
    }

    const renameBoard = async (id: string, name: string): Promise<boolean> => {
        const { error } = await supabase
            .from('boards')
            .update({ name })
            .eq('id', id)

        if (error) {
            setError(error.message)
            return false
        }

        setBoards(prev => prev.map(b => b.id === id ? { ...b, name } : b))
        return true
    }

    const deleteBoard = async (id: string): Promise<boolean> => {
        const { error } = await supabase
            .from('boards')
            .delete()
            .eq('id', id)

        if (error) {
            setError(error.message)
            return false
        }

        setBoards(prev => prev.filter(b => b.id !== id))
        return true
    }

    return {
        boards,
        loading,
        error,
        createBoard,
        renameBoard,
        deleteBoard,
        refetch: fetchBoards,
    }
}
