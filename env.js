// Which database table the pages use. Only the real site address uses the real data;
// everything else (the /test/ site, localhost) uses the test table. Unknown = test, the safe side.
const PROD = location.hostname === 'dav-rlp.github.io'
  && !location.pathname.startsWith('/schrauber-briefkasten/test/')

export const IS_TEST = !PROD
export const TABLE = PROD ? 'feedback' : 'feedback_test'

if (IS_TEST) {
  const bar = document.createElement('div')
  bar.textContent = 'TESTVERSION – Antworten landen in der Testdatenbank'
  bar.style.cssText = 'background:#ffd400;color:#000;font-weight:700;text-align:center;padding:6px;margin:-16px -16px 12px'
  document.body.prepend(bar)
  document.title = '[TEST] ' + document.title
}
