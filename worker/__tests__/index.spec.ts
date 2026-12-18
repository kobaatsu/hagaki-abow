import { describe, expect, it, vi } from 'vite-plus/test'

import worker from '../index'

import type { Env } from '../index'

const AUTH = `Basic ${btoa('demo:s3cret')}`

const setup = (secrets: { BASIC_AUTH_USER?: string; BASIC_AUTH_PASS?: string }) => {
  const assetFetch = vi.fn<() => Promise<Response>>(
    async () =>
      new Response('<!doctype html>', {
        status: 200,
        headers: { 'Content-Type': 'text/html', 'Cache-Control': 'public, max-age=0' },
      }),
  )
  // テストでは ASSETS の fetch だけを使う
  const env = { ASSETS: { fetch: assetFetch }, ...secrets } as unknown as Env
  const request = (headers: Record<string, string> = {}, url = 'https://demo.example/') =>
    worker.fetch(new Request(url, { headers }), env)
  return { assetFetch, request }
}

describe('demo worker', () => {
  it('HTTP なら、認証を求める前に同じパスの HTTPS へ転送する', async () => {
    const { assetFetch, request } = setup({ BASIC_AUTH_USER: 'demo', BASIC_AUTH_PASS: 's3cret' })
    const res = await request({}, 'http://demo.example/assets/app.js?v=1')
    expect(res.status).toBe(308)
    expect(res.headers.get('Location')).toBe('https://demo.example/assets/app.js?v=1')
    expect(res.headers.get('WWW-Authenticate')).toBeNull()
    expect(assetFetch).not.toHaveBeenCalled()
  })

  it('資格情報が設定されていなければ、静的ファイルを返さず 500 にする', async () => {
    const { assetFetch, request } = setup({ BASIC_AUTH_USER: 'demo' })
    const res = await request({ Authorization: AUTH })
    expect(res.status).toBe(500)
    expect(assetFetch).not.toHaveBeenCalled()
  })

  it('Authorization ヘッダーがなければ 401 と WWW-Authenticate を返す', async () => {
    const { assetFetch, request } = setup({ BASIC_AUTH_USER: 'demo', BASIC_AUTH_PASS: 's3cret' })
    const res = await request()
    expect(res.status).toBe(401)
    expect(res.headers.get('WWW-Authenticate')).toMatch(/^Basic realm=/)
    expect(assetFetch).not.toHaveBeenCalled()
  })

  it('資格情報が違えば 401 を返す', async () => {
    const { assetFetch, request } = setup({ BASIC_AUTH_USER: 'demo', BASIC_AUTH_PASS: 'other' })
    const res = await request({ Authorization: AUTH })
    expect(res.status).toBe(401)
    expect(assetFetch).not.toHaveBeenCalled()
  })

  it('資格情報が正しければ静的ファイルを返し、検索避けとキャッシュのヘッダーを付ける', async () => {
    const { assetFetch, request } = setup({ BASIC_AUTH_USER: 'demo', BASIC_AUTH_PASS: 's3cret' })
    const res = await request({ Authorization: AUTH })
    expect(res.status).toBe(200)
    expect(await res.text()).toBe('<!doctype html>')
    expect(res.headers.get('Content-Type')).toBe('text/html')
    expect(res.headers.get('X-Robots-Tag')).toBe('noindex, nofollow')
    expect(res.headers.get('Cache-Control')).toBe('private, no-cache')
    expect(assetFetch).toHaveBeenCalledOnce()
  })
})
