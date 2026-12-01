import { Navigate, useParams } from 'react-router'
import { parseRouteId } from '@/lib/utils'
import { ItemView } from './components/item-view'

export const ItemPage = () => {
  const itemId = parseRouteId(useParams<{ itemId: string }>().itemId)
  if (itemId === null) return <Navigate to='/' replace />

  // Keyed, so following a search result to another item starts its editor anew.
  return <ItemView key={itemId} itemId={itemId} />
}
