import { useState } from 'react'
import { openContractCall } from '@stacks/connect'
import { principalCV, uintCV } from '@stacks/transactions'
import { CONTRACT_ADDRESS, CONTRACT_NAME, NETWORK } from '../stacks'
import { getAppDetails, userSession } from '../lib/stacksSession'
import { parsePositiveUint } from '../lib/tokenFormat'

export function BurnForm({ address, onStatus, onError }) {
  const [amount, setAmount] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    onError('')
    onStatus('')
    if (!address) return onError('Hubungkan wallet terlebih dahulu.')
    const parsedAmount = parsePositiveUint(amount)
    if (!parsedAmount) return onError('Jumlah burn harus berupa bilangan bulat positif.')
    try {
      setSubmitting(true)
      await openContractCall({
        userSession,
        network: NETWORK,
        contractAddress: CONTRACT_ADDRESS,
        contractName: CONTRACT_NAME,
        functionName: 'burn',
        functionArgs: [uintCV(parsedAmount), principalCV(address)],
        appDetails: getAppDetails(),
        onFinish: (data) => {
          onStatus(`Transaksi burn dikirim: ${data.txId}`)
          setAmount('')
        },
      })
    } catch {
      onError('Gagal membuka permintaan burn di wallet.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="bg-white p-5 rounded-xl border shadow-sm">
      <h2 className="font-semibold mb-3">Burn</h2>
      <form onSubmit={submit} className="grid gap-3">
        <label className="grid gap-1 text-sm">
          <span className="text-gray-700">Amount (micro-units)</span>
          <input
            className="border p-2 rounded-lg"
            inputMode="numeric"
            placeholder="1000000"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
        </label>
        <button
          type="submit"
          disabled={submitting}
          className="px-4 py-2 rounded-lg bg-rose-700 text-white text-sm font-medium w-fit hover:bg-rose-800 disabled:opacity-50"
        >
          {submitting ? 'Burning…' : 'Burn'}
        </button>
      </form>
    </section>
  )
}
