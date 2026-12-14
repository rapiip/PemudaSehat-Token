import { StacksMainnet, StacksTestnet, StacksMocknet } from '@stacks/network'
import { resolveStacksConfig } from './lib/stacksConfig'

const config = resolveStacksConfig(import.meta.env)

export const NET = config.net
export const CONTRACT_ADDRESS = config.contractAddress
export const CONTRACT_NAME = config.contractName
export const ASSET_NAME = config.assetName
export const API_URL = config.apiUrl

export const CONTRACT_ID = config.contractId
export const ASSET_ID = config.assetId

export const NETWORK =
  NET === 'mainnet'
    ? new StacksMainnet()
    : NET === 'devnet'
    ? new StacksMocknet({ url: API_URL })
    : new StacksTestnet()
