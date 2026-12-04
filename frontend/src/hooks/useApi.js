import { useEffect, useState, useCallback } from 'react'
import api, { errMsg } from '../services/api'
// url = null/'' : aucune requête (utile quand l'URL dépend d'une autre donnée)
export default function useApi(url) {
  const [data, setData] = useState(null); const [error, setError] = useState('')
  const load = useCallback(() => (url ? api.get(url).then((r) => setData(r.data)).catch((e) => setError(errMsg(e))) : Promise.resolve()), [url])
  useEffect(() => { load() }, [load])
  return { data, error, reload: load }
}
