import { useEffect, useMemo, useState } from 'react'
import { showConnect } from '@stacks/connect'
import { NETWORK } from './stacks'
import { getAppDetails, userSession } from './lib/stacksSession'
import { TokenInfo } from './components/TokenInfo'
import { Balance } from './components/Balance'
import { TransferForm } from './components/TransferForm'
import { AdminMint } from './components/AdminMint'
import { BurnForm } from './components/BurnForm'

export default function App() {
  const [address, setAddress] = useState('')
  const [connected, setConnected] = useState(false)
  const [statusMessage, setStatusMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  const isMainnet = useMemo(() => NETWORK?.isMainnet?.() ?? false, [])

  useEffect(() => {
    let mounted = true
    if (userSession.isUserSignedIn()) {
      const userData = userSession.loadUserData()
      setAddress(userData.profile.stxAddress[isMainnet ? 'mainnet' : 'testnet'])
      setConnected(true)
    } else if (userSession.isSignInPending()) {
      userSession
        .handlePendingSignIn()
        .then((userData) => {
          if (!mounted) return
          setAddress(userData.profile.stxAddress[isMainnet ? 'mainnet' : 'testnet'])
          setConnected(true)
        })
        .catch(() => {
          if (mounted) setErrorMessage('Gagal menyelesaikan proses login wallet.')
        })
    }
    return () => {
      mounted = false
    }
  }, [isMainnet])

  const connect = () => {
    setErrorMessage('')
    showConnect({
      appDetails: getAppDetails(),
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
          <button
            type="button"
            onClick={connect}
            className="px-4 py-2 rounded-lg bg-black text-white text-sm font-medium hover:bg-gray-800"
          >
            Connect Wallet
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <span className="text-sm font-mono px-3 py-1.5 rounded-lg bg-white border shadow-sm">
              {address.slice(0, 6)}...{address.slice(-6)}
            </span>
            <button
              type="button"
              onClick={disconnect}
              className="px-3 py-1.5 rounded-lg border bg-white text-sm hover:bg-gray-100"
            >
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
