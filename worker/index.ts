/**
 * デモ用の Worker。すべてのリクエストに Basic 認証をかけてから、ビルドした静的ファイル（dist）を返す。
 * ユーザー名とパスワードは `wrangler secret put` で BASIC_AUTH_USER / BASIC_AUTH_PASS に設定する
 */
import { isAuthorized } from './auth'

export interface Env {
  ASSETS: Fetcher
  BASIC_AUTH_USER?: string
  BASIC_AUTH_PASS?: string
}

const textResponse = (body: string, status: number, headers: Record<string, string> = {}) =>
  new Response(body, {
    status,
    headers: { 'Content-Type': 'text/plain; charset=utf-8', ...headers },
  })

export default {
  async fetch(request, env): Promise<Response> {
    // パスワードを平文で送らせないよう、認証を求める前に HTTPS へ移す
    const url = new URL(request.url)
    if (url.protocol === 'http:') {
      url.protocol = 'https:'
      return Response.redirect(url.toString(), 308)
    }

    const { BASIC_AUTH_USER: user, BASIC_AUTH_PASS: pass } = env
    // 設定漏れのときに素通しにしない
    if (!user || !pass) return textResponse('Basic 認証が設定されていません', 500)

    if (!(await isAuthorized(request.headers.get('Authorization'), { user, pass }))) {
      return textResponse('認証が必要です', 401, {
        'WWW-Authenticate': 'Basic realm="hagaki-abow demo", charset="UTF-8"',
      })
    }

    const asset = await env.ASSETS.fetch(request)
    const headers = new Headers(asset.headers)
    // 認証の内側のページなので、検索エンジンに載せず、共有キャッシュにも残さない
    headers.set('X-Robots-Tag', 'noindex, nofollow')
    headers.set('Cache-Control', 'private, no-cache')
    return new Response(asset.body, {
      status: asset.status,
      statusText: asset.statusText,
      headers,
    })
  },
} satisfies ExportedHandler<Env>
