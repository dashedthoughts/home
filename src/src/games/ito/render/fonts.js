// The words that are painted on the city, and the fonts for them. Apart from the rest, so that they are asked for before the engine is here.
// Invented shop names. Each is a real Japanese word or name pattern; none is a real chain.
export const SHOPS = [
  ['居酒屋', 'とりまる'], ['ラーメン', '星屋'], ['カラオケ', '月夜'], ['喫茶', 'ひなた'],
  ['焼肉', '炎丸'], ['薬局', 'あおば'], ['書店', '青空堂'], ['寿司', '波千鳥'],
  ['ホテル', '銀河'], ['うどん', '麦の音'], ['眼鏡', '光学堂'], ['餃子', '二代目'],
  ['ゲーム', '夜光'], ['整体', 'ほぐし庵'], ['酒', '月見屋'], ['古着', '風見鶏'],
];

export async function loadFonts() {
  if (typeof document === 'undefined' || !document.fonts) return;
  const all = SHOPS.flat().join('') + 'いいパシャチリンシュッドンビュンズザッスタッヒュオ!折り鶴夜を駆けろ眠らない街新発売深夜便受付中急げネオン祭限定百円雨のち晴れ配達中ソーダなみしゅわっと猫の手お貸し湯気朝まで月夜行き大漁魚市場五時かさ屋はれ屋上庭園はじめひとつどうぞ柿上へエレベーター点検狐の湯手ぶら音春近し町花まつり空くじら毎晩飛んで手紙まだ届きます海終点寝てよし急がば飛べ横丁ようこそ飲み食いらめん営業';
  try {
    await Promise.race([
      Promise.all([document.fonts.load(`900 64px "Noto Sans JP"`, all), document.fonts.load(`700 64px "Noto Sans JP"`, all), document.fonts.load(`64px "Bangers"`, 'PERFECT CHAIN')]),
      new Promise((r) => setTimeout(r, 2500)),
    ]);
  } catch { /* fall back to whatever is there */ }
}
