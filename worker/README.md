# デモ用の Worker

ビルドしたアプリ（`dist`）を Cloudflare Workers に置き、Basic 認証をかけて限定公開するための Worker です。
静的ファイルも含めて、すべてのリクエストで先に認証を確かめます（[wrangler.jsonc](../wrangler.jsonc) の `run_worker_first`）。

HTTP でアクセスされたときは、パスワードを平文で送らせないよう、認証を求める前に HTTPS へ転送します（308）。

認証を通ったレスポンスには、次のヘッダーを付けます。

- `X-Robots-Tag: noindex, nofollow`: 検索エンジンに載せない
- `Cache-Control: private, no-cache`: 共有キャッシュに残さない

## 初回の準備

```sh
pnpm exec wrangler login

# ユーザー名とパスワードを、Cloudflare のシークレットとして登録する（入力を求められる）
pnpm exec wrangler secret put BASIC_AUTH_USER
pnpm exec wrangler secret put BASIC_AUTH_PASS
```

ユーザー名とパスワードはリポジトリに書かないでください。どちらかが未設定のときは、静的ファイルを返さず 500 を返します。

## デプロイ

```sh
vp run deploy:demo   # ビルドしてからデプロイする
```

デプロイ先は `https://hagaki-abow-demo.<アカウントのサブドメイン>.workers.dev` です。

## ローカルで試す

`.dev.vars` に資格情報を書くと、`wrangler dev` で認証つきの動作を確かめられます（`.dev.vars` は git の管理外です）。

```sh
printf 'BASIC_AUTH_USER=demo\nBASIC_AUTH_PASS=demo\n' > .dev.vars
vp run build && pnpm exec wrangler dev --local-protocol https
```

Worker は HTTP のアクセスを HTTPS に転送するため、`--local-protocol https` を付けて HTTPS で起動します（既定の HTTP では、認証画面の前に転送されて表示できません）。証明書は自己署名なので、ブラウザで `https://localhost:8787` を開くと警告が出ます。
