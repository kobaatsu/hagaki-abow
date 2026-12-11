/** vCard から読み込んだ連絡先の型定義。 */

export interface PostalAddress {
  /** 自宅・勤務先などのラベル */
  label: string
  postalCode: string
  /** 都道府県 */
  region: string
  /** 市区町村 */
  locality: string
  /** 番地以降。改行で建物名などが続く場合がある */
  street: string
  country: string
  /**
   * 優先度の順位。小さいほど優先する。
   * vCard 4.0 の PREF=1〜100 をそのまま使い、3.0 以前の TYPE=pref は 1 とする。指定がなければ null
   */
  preference: number | null
}

export interface LabeledValue {
  label: string
  value: string
}

export interface Contact {
  familyName: string
  givenName: string
  /** vCard の N 第5要素。アドレスブックで指定された敬称として扱う */
  honorificSuffix: string
  organization: string
  /** Apple の X-ABShowAs:COMPANY が指定された法人カード */
  isCompany: boolean
  addresses: PostalAddress[]
  emails: LabeledValue[]
  /** 連名（X-ABRELATEDNAMES）。label は続柄 */
  relatedNames: LabeledValue[]
}
