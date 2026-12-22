// Səhifənin "aşağı çək — yenilə" zamanı tam yükləmə əvəzinə öz məlumatını yeniləməsi
// (utils/pullRefresh registerSoftRefresh). fn dəyişsə də qeyd bir dəfədir — son fn çağırılır.
import { useEffect, useRef } from 'react'
import { registerSoftRefresh } from '../utils/pullRefresh'

export default function useSoftRefresh(fn) {
  const ref = useRef(fn)
  useEffect(() => { ref.current = fn })
  useEffect(() => registerSoftRefresh(() => ref.current?.()), [])
}
