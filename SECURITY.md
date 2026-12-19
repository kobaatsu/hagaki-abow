# セキュリティ

## 脆弱性の報告

脆弱性を見つけた場合は、Issue には書かず、GitHub の [Report a vulnerability](https://github.com/kobaatsu/hagaki-abow/security/advisories/new) から非公開で報告してください。

個人で作っているため、返事や対応の時期は約束できません。

## 対象

このアプリは、読み込んだデータをブラウザの中だけで処理し、サーバーには送信しません。差出人の vCard と印刷位置の調整値は、ブラウザの localStorage に保存します。これらのデータが意図せず外部に送られたり、ほかのサイトから読み取られたりする問題は、特に報告をお願いします。
