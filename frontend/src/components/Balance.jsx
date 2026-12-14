import { useEffect, useState } from 'react'
import { cvToJSON, principalCV } from '@stacks/transactions'
import { ro } from '../lib/stacksClient'
import { formatMicroUnits } from '../lib/tokenFormat'

export function Balance({ address }) {
  const [balance, setBalance] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!address) {
      setBalance('')
      setError('')
      return
    }
    let mounted = true
    const run = async () => {
      try {
        setLoading(true)
        setError('')
        const json = cvToJSON(await ro('get-balance', [principalCV(address)], address))
        if (mounted) setBalance(formatMicroUnits(json.value))
      } catch {
        if (mounted) setError('Gagal memuat saldo token.')
      } finally {
        if (mounted) setLoading(false)
      }
    }
    run()
    return () => {
      mounted = false
    }
  }, [address])

  return (
    <section className="bg-white p-5 rounded-xl border shadow-sm">
      <h2 className="font-semibold mb-2">My Balance</h2>
      {error ? (
        <p role="alert" className="text-sm text-rose-600">{error}</p>
      ) : (
        <p className="font-mono text-sm">
          {!address ? 'Connect wallet to inspect balance' : loading ? 'Loading…' : `${balance} PSHT`}
        </p>
      )}
    </section>
  )
}
