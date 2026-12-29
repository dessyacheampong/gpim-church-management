import { useEffect, useState } from 'react'
import ExistingApp from './ExistingApp'
import SupabaseApp from './SupabaseApp'

export default function App() {
  const [hash, setHash] = useState(location.hash)
  useEffect(() => {
    const onChange = () => setHash(location.hash)
    addEventListener('hashchange', onChange)
    return () => removeEventListener('hashchange', onChange)
  }, [])
  return hash === '#secure' ? <SupabaseApp /> : <ExistingApp />
}
