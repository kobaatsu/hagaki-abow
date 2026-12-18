import { describe, expect, it } from 'vite-plus/test'

import { isAuthorized, parseBasicAuth } from '../auth'

const basic = (userPass: string): string => {
  const bytes = new TextEncoder().encode(userPass)
  return `Basic ${btoa(String.fromCharCode(...bytes))}`
}

const expected = { user: 'demo', pass: 's3cret:pass' }

describe('parseBasicAuth', () => {
  it('ユーザー名とパスワードを取り出す', () => {
    expect(parseBasicAuth(basic('demo:s3cret'))).toEqual({ user: 'demo', pass: 's3cret' })
  })

  it('パスワードに含まれるコロンはそのまま残す', () => {
    expect(parseBasicAuth(basic('demo:a:b'))).toEqual({ user: 'demo', pass: 'a:b' })
  })

  it('UTF-8 の文字を読める', () => {
    expect(parseBasicAuth(basic('はがき:印刷'))).toEqual({ user: 'はがき', pass: '印刷' })
  })

  it('方式名の大文字・小文字は区別しない', () => {
    expect(parseBasicAuth(basic('demo:x').replace('Basic', 'basic'))).toEqual({
      user: 'demo',
      pass: 'x',
    })
  })

  it.each([
    ['ヘッダーがない', null],
    ['空文字', ''],
    ['Basic 以外の方式', 'Bearer abc'],
    ['値がない', 'Basic '],
    ['Base64 として読めない', 'Basic !!!'],
    ['コロンがない', basic('demo')],
    ['UTF-8 として読めない', `Basic ${btoa('\xff\xfe:x')}`],
  ])('%s なら null', (_label, header) => {
    expect(parseBasicAuth(header)).toBeNull()
  })
})

describe('isAuthorized', () => {
  it('ユーザー名とパスワードが一致すれば通す', async () => {
    await expect(isAuthorized(basic('demo:s3cret:pass'), expected)).resolves.toBe(true)
  })

  it.each([
    ['ユーザー名が違う', basic('Demo:s3cret:pass')],
    ['パスワードが違う', basic('demo:s3cret:Pass')],
    ['パスワードが前方一致するだけ', basic('demo:s3cret')],
    ['ヘッダーがない', null],
  ])('%s なら通さない', async (_label, header) => {
    await expect(isAuthorized(header, expected)).resolves.toBe(false)
  })
})
