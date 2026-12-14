import { AppConfig, UserSession } from '@stacks/connect'

export const appConfig = new AppConfig([])
export const userSession = new UserSession({ appConfig })

export function getAppDetails() {
  const origin = typeof window !== 'undefined' ? window.location.origin : ''
  return {
    name: 'PSHT Token Console',
    icon: `${origin}/favicon.svg`,
  }
}
