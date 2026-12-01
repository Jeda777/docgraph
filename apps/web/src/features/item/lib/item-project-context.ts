import { createContext } from 'react'

/** Id of the project the open item belongs to. */
export const ItemProjectContext = createContext<string | null>(null)
