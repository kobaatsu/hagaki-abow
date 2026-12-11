/** 宛名・差出人の名前の型定義。 */

/**
 * 名前の 1 行分。
 * familyName が空の行は、姓の欄を空けて名だけを揃えて表示する (連名で姓が同じ場合)。
 */
export interface PersonName {
  familyName: string
  givenName: string
}
