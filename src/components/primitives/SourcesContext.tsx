'use client'

import { createContext, useContext } from 'react'
import type { SourceInfo } from '@/lib/page-types'

export const SourcesContext = createContext<Map<string, SourceInfo>>(new Map())
export const useSources = () => useContext(SourcesContext)
