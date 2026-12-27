import config from '@payload-config'
import { cookies } from 'next/headers'
import { createPayloadRequest, getPayload, logoutOperation } from 'payload'

const cookieName = 'app-session'
const maxAge = 28800

export function createAppAuth(collection: 'users') {
  async function account() {
    const token = (await cookies()).get(cookieName)?.value
    if (!token) return null
    const payload = await getPayload({ config })
    const { user } = await payload.auth({ headers: new Headers({ Authorization: `JWT ${token}` }) })
    return user?.collection === collection ? user : null
  }
  return {
    async currentUser() {
      const user = await account()
      return user?.role === 'staff' ? user : null
    },
    async login(email: string, password: string) {
      const payload = await getPayload({ config })
      const result = await payload.login({ collection, data: { email, password }, overrideAccess: false })
      if (!result.token || result.user?.role !== 'staff') return false
      const secure = process.env.NODE_ENV === 'production' || process.env.NEXT_PUBLIC_SITE_URL?.startsWith('https://') === true || process.env.FIGMA_PUBLIC_URL?.startsWith('https://') === true
      ;(await cookies()).set(cookieName, result.token, { httpOnly: true, secure, partitioned: secure, sameSite: secure ? 'none' : 'lax', path: '/', maxAge })
      return true
    },
    async logout() {
      const jar = await cookies()
      try {
        const user = await account()
        if (user) {
          const payload = await getPayload({ config })
          const req = await createPayloadRequest({ user, payload })
          await logoutOperation({ req, collection: payload.collections[collection] })
        }
      } finally {
        const secure = process.env.NODE_ENV === 'production' || process.env.NEXT_PUBLIC_SITE_URL?.startsWith('https://') === true || process.env.FIGMA_PUBLIC_URL?.startsWith('https://') === true
        jar.set(cookieName, '', { httpOnly: true, secure, partitioned: secure, sameSite: secure ? 'none' : 'lax', path: '/', maxAge: 0 })
      }
    },
  }
}

export const staffAuth = createAppAuth('users')
