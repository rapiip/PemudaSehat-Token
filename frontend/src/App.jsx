import { useEffect, useMemo, useState } from 'react'
import { AppConfig, UserSession, showConnect, openContractCall } from '@stacks/connect'
import { NETWORK, CONTRACT_ADDRESS, CONTRACT_NAME } from './stacks'
import { ro } from './lib/stacksClient'
import { cvToJSON, principalCV, uintCV, noneCV } from '@stacks/transactions'

const TOKEN_DECIMALS = 6
const appConfig = new AppConfig([])
const userSession = new UserSession({ appConfig })

function formatMicroUnits(raw, decimals = TOKEN_DECIMALS) {
  if (raw === '' || raw === null || raw === undefined) return '—'
  try {
    const value = BigInt(raw)
    const scale = 10n ** BigInt(decimals)
    const whole = value / scale
    const frac = (value % scale).toString().padStart(decimals, '0').replace(/0+$/, '')
    return frac ? `${whole.toLocaleString()}.${frac}` : whole.toLocaleString()
  } catch {
    return String(raw)
  }
}

function parsePositiveUint(input) {
  const trimmed = String(input).trim()
  if (!/^\d+$/.test(trimmed)) return null
  const val = BigInt(trimmed)
  return val > 0n ? val : null
}

export default function App() {
  const [address, setAddress] = useState('')
  const [connected, setConnected] = useState(false)
  const [statusMessage, setStatusMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  const isMainnet = useMemo(() => NETWORK?.isMainnet?.() ?? false, [])

  useEffect(() => {
    if (userSession.isUserSignedIn()) {
      const userData = userSession.loadUserData()
      setAddress(userData.profile.stxAddress[isMainnet ? 'mainnet' : 'testnet'])
      setConnected(true)
    } else if (userSession.isSignInPending()) {
      userSession
        .handlePendingSignIn()
        .then((userData) => {
          setAddress(userData.profile.stxAddress[isMainnet ? 'mainnet' : 'testnet'])
          setConnected(true)
        })
        .catch(() => setErrorMessage('Gagal menyelesaikan proses login wallet.'))
    }
  }, [isMainnet])

  const connect = () => {
    setErrorMessage('')
    showConnect({
      appDetails: { name: 'PSHT Token Console', icon: window.location.origin + '/favicon.ico' },
      userSession,
      onFinish: () => {
        const userData = userSession.loadUserData()
        setAddress(userData.profile.stxAddress[isMainnet ? 'mainnet' : 'testnet'])
        setConnected(true)
      },
    })
  }

  const disconnect = () => {
    userSession.signUserOut()
    setAddress('')
    setConnected(false)
    setStatusMessage('Wallet terputus.')
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 pb-12">
      <header className="max-w-4xl mx-auto py-6 px-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold">PSHT Token Console</h1>
        {!connected ? (
          <button type="button" onClick={connect} className="px-4 py-2 rounded-lg bg-black text-white text-sm font-medium hover:bg-gray-800">
            Connect Wallet
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <span className="text-sm font-mono px-3 py-1.5 rounded-lg bg-white border shadow-sm">
              {address.slice(0, 6)}...{address.slice(-6)}
            </span>
            <button type="button" onClick={disconnect} className="px-3 py-1.5 rounded-lg border bg-white text-sm hover:bg-gray-100">
              Disconnect
            </button>
          </div>
        )}
      </header>

      <main className="max-w-4xl mx-auto px-4 grid gap-6">
        {statusMessage && (
          <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            {statusMessage}
          </p>
        )}
        {errorMessage && (
          <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            {errorMessage}
          </p>
        )}
        <TokenInfo />
        <Balance address={address} />
        <TransferForm address={address} onStatus={setStatusMessage} onError={setErrorMessage} />
        <AdminMint connected={connected} onStatus={setStatusMessage} onError={setErrorMessage} />
        <BurnForm address={address} onStatus={setStatusMessage} onError={setErrorMessage} />
      </main>
    </div>
  )
}

function TokenInfo() {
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
    return () => { mounted = false }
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
          <dt className="text-gray-600">Name</dt><dd className="font-mono">{info.name}</dd>
          <dt className="text-gray-600">Symbol</dt><dd className="font-mono">{info.symbol}</dd>
          <dt className="text-gray-600">Decimals</dt><dd className="font-mono">{info.decimals}</dd>
          <dt className="text-gray-600">Total Supply</dt><dd className="font-mono">{info.supply} {info.symbol}</dd>
        </dl>
      )}
    </section>
  )
}

function Balance({ address }) {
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
    return () => { mounted = false }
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

function TransferForm({ address, onStatus, onError }) {
  const [to, setTo] = useState('')
  const [amount, setAmount] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    onError('')
    onStatus('')
    if (!address) return onError('Hubungkan wallet terlebih dahulu.')
    const parsedAmount = parsePositiveUint(amount)
    if (!parsedAmount) return onError('Jumlah harus berupa bilangan bulat positif (micro-unit).')
    if (!to.trim()) return onError('Alamat penerima wajib diisi.')
    try {
      await openContractCall({
        userSession,
        network: NETWORK,
        contractAddress: CONTRACT_ADDRESS,
        contractName: CONTRACT_NAME,
        functionName: 'transfer',
        functionArgs: [uintCV(parsedAmount), principalCV(address), principalCV(to.trim()), noneCV()],
        appDetails: { name: 'PSHT Token Console', icon: window.location.origin + '/favicon.ico' },
        onFinish: (data) => onStatus(`Transaksi transfer dikirim: ${data.txId}`),
      })
    } catch {
      onError('Gagal membuka permintaan transfer di wallet.')
    }
  }

  return (
    <section className="bg-white p-5 rounded-xl border shadow-sm">
      <h2 className="font-semibold mb-3">Transfer</h2>
      <form onSubmit={submit} className="grid gap-3">
        <label className="grid gap-1 text-sm">
          <span className="text-gray-700">Recipient STX Address</span>
          <input className="border p-2 rounded-lg" placeholder="ST..." value={to} onChange={(e) => setTo(e.target.value)} required />
        </label>
        <label className="grid gap-1 text-sm">
          <span className="text-gray-700">Amount (micro-units, 1 PSHT = 1,000,000)</span>
          <input className="border p-2 rounded-lg" inputMode="numeric" placeholder="1000000" value={amount} onChange={(e) => setAmount(e.target.value)} required />
        </label>
        <button type="submit" className="px-4 py-2 rounded-lg bg-black text-white text-sm font-medium w-fit hover:bg-gray-800">
          Send
        </button>
      </form>
    </section>
  )
}

function AdminMint({ connected, onStatus, onError }) {
  const [to, setTo] = useState('')
  const [amount, setAmount] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    onError('')
    onStatus('')
    if (!connected) return onError('Hubungkan wallet owner/minter terlebih dahulu.')
    const parsedAmount = parsePositiveUint(amount)
    if (!parsedAmount) return onError('Jumlah mint harus berupa bilangan bulat positif.')
    if (!to.trim()) return onError('Alamat penerima wajib diisi.')
    try {
      await openContractCall({
        userSession,
        network: NETWORK,
        contractAddress: CONTRACT_ADDRESS,
        contractName: CONTRACT_NAME,
        functionName: 'mint',
        functionArgs: [uintCV(parsedAmount), principalCV(to.trim())],
        appDetails: { name: 'PSHT Token Console', icon: window.location.origin + '/favicon.ico' },
        onFinish: (data) => onStatus(`Transaksi mint dikirim: ${data.txId}`),
      })
    } catch {
      onError('Gagal membuka permintaan mint di wallet.')
    }
  }

  return (
    <section className="bg-white p-5 rounded-xl border shadow-sm">
      <h2 className="font-semibold mb-3">Admin – Mint</h2>
      <form onSubmit={submit} className="grid gap-3">
        <label className="grid gap-1 text-sm">
          <span className="text-gray-700">Recipient STX Address</span>
          <input className="border p-2 rounded-lg" placeholder="ST..." value={to} onChange={(e) => setTo(e.target.value)} required />
        </label>
        <label className="grid gap-1 text-sm">
          <span className="text-gray-700">Amount (micro-units)</span>
          <input className="border p-2 rounded-lg" inputMode="numeric" placeholder="1000000" value={amount} onChange={(e) => setAmount(e.target.value)} required />
        </label>
        <button type="submit" className="px-4 py-2 rounded-lg bg-emerald-700 text-white text-sm font-medium w-fit hover:bg-emerald-800">
          Mint
        </button>
      </form>
      <p className="text-xs text-gray-600 mt-2">Hanya owner atau minter terotorisasi yang dapat mengeksekusi mint.</p>
    </section>
  )
}

function BurnForm({ address, onStatus, onError }) {
  const [amount, setAmount] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    onError('')
    onStatus('')
    if (!address) return onError('Hubungkan wallet terlebih dahulu.')
    const parsedAmount = parsePositiveUint(amount)
    if (!parsedAmount) return onError('Jumlah burn harus berupa bilangan bulat positif.')
    try {
      await openContractCall({
        userSession,
        network: NETWORK,
        contractAddress: CONTRACT_ADDRESS,
        contractName: CONTRACT_NAME,
        functionName: 'burn',
        functionArgs: [uintCV(parsedAmount), principalCV(address)],
        appDetails: { name: 'PSHT Token Console', icon: window.location.origin + '/favicon.ico' },
        onFinish: (data) => onStatus(`Transaksi burn dikirim: ${data.txId}`),
      })
    } catch {
      onError('Gagal membuka permintaan burn di wallet.')
    }
  }

  return (
    <section className="bg-white p-5 rounded-xl border shadow-sm">
      <h2 className="font-semibold mb-3">Burn</h2>
      <form onSubmit={submit} className="grid gap-3">
        <label className="grid gap-1 text-sm">
          <span className="text-gray-700">Amount (micro-units)</span>
          <input className="border p-2 rounded-lg" inputMode="numeric" placeholder="1000000" value={amount} onChange={(e) => setAmount(e.target.value)} required />
        </label>
        <button type="submit" className="px-4 py-2 rounded-lg bg-rose-700 text-white text-sm font-medium w-fit hover:bg-rose-800">
          Burn
        </button>
      </form>
    </section>
  )
}
