// "Canlı kviz" otağının SSE bağlantısı: { state, conn: 'connecting'|'live'|'retry', closed, act(body) }
// Hər mesaj tam vəziyyətdir; bağlantı qırılanda yeni birdəfəlik bilet alınıb artan fasilə ilə yenidən qoşulur.
// Otaq bağlananda son vəziyyət saxlanır — şagird öz cavablarına baxa bilsin.
import { useCallback, useEffect, useState } from 'react'
import { AuthError } from '../../api/userSession'
import { quizAction, quizEventsUrl, quizTicket } from '../../api/quizRoom'

export default function useQuizRoom(session) {
  const [state, setState] = useState(session.state || null)
  const [conn, setConn] = useState('connecting')
  const [closed, setClosed] = useState(false)
  const apply = useCallback((s) => setState((cur) => (!cur || s.seq >= cur.seq ? s : cur)), [])   // gec gələn köhnə vəziyyət atılır

  useEffect(() => {
    let es = null, timer = 0, alive = true, delay = 500
    const stop = () => { es?.close(); es = null; clearTimeout(timer) }
    const end = () => { alive = false; stop(); setClosed(true) }
    const retry = () => {
      stop()
      if (!alive) return
      setConn('retry')
      timer = setTimeout(connect, delay * (0.7 + Math.random() * 0.6))   // bütün sinif eyni anda qoşulmasın
      delay = Math.min(delay * 2, 15000)
    }
    async function connect() {
      let ticket
      try { ticket = await quizTicket(session) } catch (e) {
        if (!alive) return
        if (e instanceof AuthError && (e.status === 403 || e.status === 404)) end()
        else retry()
        return
      }
      if (!alive) return
      es = new EventSource(quizEventsUrl(session.room, ticket))
      es.addEventListener('state', (ev) => { try { apply(JSON.parse(ev.data)); setConn('live'); delay = 500 } catch { /* pozuq mesaj */ } })
      es.addEventListener('closed', end)
      es.onerror = retry
    }
    connect()
    return () => { alive = false; stop() }
  }, [session, apply])

  const act = useCallback(async (body) => {
    const r = await quizAction(session, body)
    if (r?.state) apply(r.state)
    return r
  }, [session, apply])
  return { state, conn, closed, act }
}
