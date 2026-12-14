export const DEFAULT_STACKS_NETWORK = 'testnet'
export const DEFAULT_CONTRACT_ADDRESS = 'ST1GRNKFECYPYT1ZEC1SE7JN6B0TP3FJDHRV9FH2N'
export const DEFAULT_CONTRACT_NAME = 'PemudaSehat'
export const DEFAULT_ASSET_NAME = 'psht-token'
export const DEFAULT_DEVNET_API_URL = 'http://localhost:3999'

export function resolveStacksConfig(env = {}) {
  const rawNet = String(env.VITE_STACKS_NETWORK ?? '').trim().toLowerCase()
  const net =
    rawNet === 'mainnet' || rawNet === 'testnet' || rawNet === 'devnet'
      ? rawNet
      : DEFAULT_STACKS_NETWORK

  const rawAddress = String(env.VITE_CONTRACT_ADDRESS ?? '').trim()
  const rawName = String(env.VITE_CONTRACT_NAME ?? '').trim()

  const dotIndex = rawAddress.indexOf('.')
  const parsedAddress = dotIndex >= 0 ? rawAddress.slice(0, dotIndex).trim() : rawAddress
  const parsedName = dotIndex >= 0 ? rawAddress.slice(dotIndex + 1).trim() : ''

  const contractAddress = parsedAddress || DEFAULT_CONTRACT_ADDRESS
  const contractName = rawName || parsedName || DEFAULT_CONTRACT_NAME
  const assetName = String(env.VITE_ASSET_NAME ?? '').trim() || DEFAULT_ASSET_NAME
  const apiUrl = String(env.VITE_STACKS_API_URL ?? '').trim() || DEFAULT_DEVNET_API_URL

  const contractId = `${contractAddress}.${contractName}`
  const assetId = `${contractId}::${assetName}`

  return {
    net,
    contractAddress,
    contractName,
    assetName,
    apiUrl,
    contractId,
    assetId,
  }
}
