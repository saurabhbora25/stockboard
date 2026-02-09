'use client'

import { useEffect, useCallback } from 'react'
import { useBoardStore } from '@/lib/stores/useBoardStore'
import { createClient } from '@/lib/supabase/client'

interface ResearchChecklistProps {
    boardId: string
}

export function ResearchChecklist({ boardId }: ResearchChecklistProps) {
    const supabase = createClient()
    const {
        checklistItems,
        checklistMinimized,
        toggleChecklistItem,
        toggleChecklistMinimized,
        setChecklistItems,
    } = useBoardStore()

    // Load checklist state from database
    useEffect(() => {
        const loadChecklist = async () => {
            const { data } = await supabase
                .from('boards')
                .select('checklist_state')
                .eq('id', boardId)
                .single()

            if (data?.checklist_state) {
                setChecklistItems(data.checklist_state)
            }
        }
        loadChecklist()
    }, [boardId, supabase, setChecklistItems])

    // Save checklist state to database
    const saveChecklist = useCallback(async () => {
        await supabase
            .from('boards')
            .update({ checklist_state: checklistItems })
            .eq('id', boardId)
    }, [boardId, supabase, checklistItems])

    // Save when checklist changes
    useEffect(() => {
        const timer = setTimeout(() => {
            saveChecklist()
        }, 500)
        return () => clearTimeout(timer)
    }, [checklistItems, saveChecklist])

    const completedCount = checklistItems.filter((item) => item.completed).length
    const totalCount = checklistItems.length
    const progress = totalCount > 0 ? (completedCount / totalCount) * 100 : 0

    return (
        <div className="absolute top-4 right-4 z-10">
            <div className="bg-slate-800/90 backdrop-blur-md border border-slate-700/50 rounded-2xl shadow-xl overflow-hidden w-72">
                {/* Header */}
                <div
                    className="px-4 py-3 flex items-center justify-between cursor-pointer hover:bg-slate-700/30 transition-colors"
                    onClick={toggleChecklistMinimized}
                >
                    <div className="flex items-center gap-3">
                        <div className="w-2 h-2 rounded-full bg-emerald-400"></div>
                        <h3 className="text-white font-medium text-sm">Research Checklist</h3>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="text-slate-400 text-xs">{completedCount}/{totalCount}</span>
                        <svg
                            className={`w-4 h-4 text-slate-400 transition-transform ${checklistMinimized ? '' : 'rotate-180'}`}
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                        >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                    </div>
                </div>

                {/* Progress Bar */}
                <div className="h-1 bg-slate-700/50">
                    <div
                        className="h-full bg-gradient-to-r from-emerald-500 to-cyan-500 transition-all duration-300"
                        style={{ width: `${progress}%` }}
                    />
                </div>

                {/* Checklist Items */}
                {!checklistMinimized && (
                    <div className="p-3 space-y-1">
                        {checklistItems.map((item) => (
                            <label
                                key={item.id}
                                className={`
                                    flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer transition-all
                                    hover:bg-slate-700/30
                                    ${item.completed ? 'opacity-60' : ''}
                                `}
                            >
                                <div className="relative">
                                    <input
                                        type="checkbox"
                                        checked={item.completed}
                                        onChange={() => toggleChecklistItem(item.id)}
                                        className="sr-only"
                                    />
                                    <div
                                        className={`
                                            w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all
                                            ${item.completed
                                                ? 'bg-emerald-500 border-emerald-500'
                                                : 'border-slate-500 hover:border-emerald-400'
                                            }
                                        `}
                                    >
                                        {item.completed && (
                                            <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                                            </svg>
                                        )}
                                    </div>
                                </div>
                                <span
                                    className={`text-sm transition-all ${item.completed ? 'text-slate-500 line-through' : 'text-slate-300'
                                        }`}
                                >
                                    {item.label}
                                </span>
                            </label>
                        ))}
                    </div>
                )}
            </div>
        </div>
    )
}
