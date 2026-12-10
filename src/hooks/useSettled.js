// Canlı bölgə (role=status) üçün sakitləşmiş dəyər: sürükləmə / ox düyməsi seriyası zamanı hər addımda yox,
// dəyər `ms` qədər dəyişməyəndə bir dəfə yenilənir. İlk render (prerender) dərhal ilk dəyəri qaytarır.
import { useEffect, useState } from 'react'

export default function useSettled(value, ms = 300) {
  const [v, setV] = useState(value)
  useEffect(() => {
    const id = setTimeout(() => setV(value), ms)
    return () => clearTimeout(id)
  }, [value, ms])
  return v
}
