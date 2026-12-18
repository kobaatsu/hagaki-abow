export interface Credentials {
  user: string
  pass: string
}

/** Authorization ヘッダーから Basic 認証のユーザー名とパスワードを取り出す。読めなければ null */
export const parseBasicAuth = (header: string | null): Credentials | null => {
  if (!header) return null
  const match = /^Basic\s+(\S+)$/i.exec(header.trim())
  const encoded = match?.[1]
  if (!encoded) return null

  let decoded: string
  try {
    const bytes = Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0))
    decoded = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    return null
  }

  const separator = decoded.indexOf(':')
  if (separator < 0) return null
  return { user: decoded.slice(0, separator), pass: decoded.slice(separator + 1) }
}

const sha256 = async (text: string): Promise<Uint8Array> =>
  new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))

/**
 * 2つの文字列が等しいかを、一致した位置によって処理時間が変わらないように比べる。
 * ハッシュ値どうしを比べるので、長さの違いも処理時間に出ない
 */
const safeEqual = async (a: string, b: string): Promise<boolean> => {
  const [x, y] = await Promise.all([sha256(a), sha256(b)])
  let diff = 0
  for (let i = 0; i < x.length; i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0)
  return diff === 0
}

/** Authorization ヘッダーの資格情報が、期待するユーザー名とパスワードに一致するか */
export const isAuthorized = async (
  header: string | null,
  expected: Credentials,
): Promise<boolean> => {
  const given = parseBasicAuth(header)
  if (!given) return false
  // ユーザー名が違っても、パスワードの比較まで必ず行う
  const [userOk, passOk] = await Promise.all([
    safeEqual(given.user, expected.user),
    safeEqual(given.pass, expected.pass),
  ])
  return userOk && passOk
}
