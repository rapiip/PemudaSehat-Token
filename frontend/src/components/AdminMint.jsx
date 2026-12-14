import { useState } from 'react'
import { openContractCall } from '@stacks/connect'
import { principalCV, uintCV } from '@stacks/transactions'
import { CONTRACT_ADDRESS, CONTRACT_NAME, NETWORK } from '../stacks'
import { getAppDetails, userSession } from '../lib/stacksSession'
import { isValidStacksAddress, parsePositiveUint } from '../lib/tokenFormat'

export function AdminMint({ connected, onStatus, onError }) {
  const [to, setTo] = useState('')
  const [amount, setAmount] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    onError('')
    onStatus('')
    if (!connected) return onError('Hubungkan wallet owner/minter terlebih dahulu.')
    const recipient = to.trim()
    if (!isValidStacksAddress(recipient)) {
      return onError('Alamat STX penerima tidak valid (contoh: ST...).')
    }
    const parsedAmount = parsePositiveUint(amount)
    if (!parsedAmount) return onError('Jumlah mint harus berupa bilangan bulat positif.')
    try {
      setSubmitting(true)
      await openContractCall({
        userSession,
        network: NETWORK,
        contractAddress: CONTRACT_ADDRESS,
        contractName: CONTRACT_NAME,
        functionName: 'mint',
        functionArgs: [uintCV(parsedAmount), principalCV(recipient)],
        appDetails: getAppDetails(),
        onFinish: (data) => {
          onStatus(`Transaksi mint dikirim: ${data.txId}`)
          setAmount('')
        },
      })
    } catch {
      onError('Gagal membuka permintaan mint di wallet.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="bg-white p-5 rounded-xl border shadow-sm">
      <h2 className="font-semibold mb-3">Admin – Mint</h2>
      <form onSubmit={submit} className="grid gap-3">
        <label className="grid gap-1 text-sm">
          <span className="text-gray-700">Recipient STX Address</span>
          <input
            className="border p-2 rounded-lg"
            placeholder="ST..."
            value={to}
            onChange={(e) => setTo(e.target.value)}
            required
          />
        </label>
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
          className="px-4 py-2 rounded-lg bg-emerald-700 text-white text-sm font-medium w-fit hover:bg-emerald-800 disabled:opacity-50"
        >
          {submitting ? 'Minting…' : 'Mint'}
        </button>
      </form>
      <p className="text-xs text-gray-600 mt-2">Hanya owner atau minter terotorisasi yang dapat mengeksekusi mint.</p>
    </section>
  )
}
