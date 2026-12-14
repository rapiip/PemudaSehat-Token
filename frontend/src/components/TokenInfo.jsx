import { useEffect, useState } from 'react'
import { cvToJSON } from '@stacks/transactions'
import { ro } from '../lib/stacksClient'
import { formatMicroUnits, TOKEN_DECIMALS } from '../lib/tokenFormat'

export function TokenInfo() {
  const [info, setInfo] = useState({ name: '', symbol: '', decimals: TOKEN_DECIMALS, supply: '' })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let mounted = true
    const run = async () => {
      try {
        setLoading(true)
        setError('')
        const [n, s, d, ts] = await Promise.all([
          ro('get-name'),
          ro('get-symbol'),
          ro('get-decimals'),
          ro('get-total-supply'),
        ])
        if (!mounted) return
        const decimals = Number(cvToJSON(d).value ?? TOKEN_DECIMALS)
        setInfo({
          name: String(cvToJSON(n).value ?? '—'),
          symbol: String(cvToJSON(s).value ?? '—'),
          decimals,
          supply: formatMicroUnits(cvToJSON(ts).value, decimals),
        })
      } catch {
        if (mounted) setError('Gagal membaca metadata token dari jaringan Stacks.')
      } finally {
        if (mounted) setLoading(false)
      }
    }
    run()
    return () => {
      mounted = false
    }
  }, [])

  return (
    <section className="bg-white p-5 rounded-xl border shadow-sm">
      <h2 className="font-semibold mb-3">Token Info</h2>
      {error ? (
        <p role="alert" className="text-sm text-rose-600">{error}</p>
      ) : loading ? (
        <p role="status" className="text-sm text-gray-500">Memuat informasi kontrak…</p>
      ) : (
        <dl className="grid grid-cols-2 gap-2 text-sm">
          <dt className="text-gray-600">Name</dt>
          <dd className="font-mono">{info.name}</dd>
          <dt className="text-gray-600">Symbol</dt>
          <dd className="font-mono">{info.symbol}</dd>
          <dt className="text-gray-600">Decimals</dt>
          <dd className="font-mono">{info.decimals}</dd>
          <dt className="text-gray-600">Total Supply</dt>
          <dd className="font-mono">{info.supply} {info.symbol}</dd>
        </dl>
      )}
    </section>
  )
}
