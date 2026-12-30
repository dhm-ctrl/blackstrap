// Plays the app briefly: start, save to a file, start over, open the file, quit, and find the save still there.
// `node test.js` runs it from source; `node test.js <path>` runs a built app.
const { _electron } = require('playwright-core'), assert = require('node:assert'), fs = require('node:fs'), os = require('node:os'), path = require('node:path')
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'blackstrap-')), exe = process.argv[2], file = path.join(tmp, 'save.json')
const args = [...(exe ? [] : [__dirname]), `--user-data-dir=${path.join(tmp, 'data')}`, '--enable-unsafe-swiftshader', ...(process.platform === 'linux' ? ['--no-sandbox'] : [])]
const errors = []
async function launch() {
  const app = await _electron.launch({ args, timeout: 90000, ...(exe ? { executablePath: path.resolve(exe) } : {}) }), p = await app.firstWindow()
  p.setDefaultTimeout(90000); p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
  await p.waitForSelector('[data-go="0"]'); return { app, p }
}
const quit = async (app, p, sel) => { const gone = app.waitForEvent('close'); await p.click(sel, { noWaitAfter: true }).catch(() => {}); await gone }
const menu = async p => { if (!await p.locator('#page').isVisible()) await p.keyboard.press('Escape'); await p.waitForSelector('[data-a=keep]') }
;(async () => {
  let { app, p } = await launch()
  console.log('user data', await app.evaluate(({ app }) => app.getPath('userData')))
  await p.click('[data-go="0"]'); await p.waitForTimeout(3000)
  assert(await p.locator('#hud').isVisible(), 'the game did not start')
  console.log('mouse held', await p.evaluate(() => !!document.pointerLockElement))
  if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '-play.png' })
  await menu(p); if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '-menu.png' })
  await app.evaluate(({ session }, f) => session.defaultSession.once('will-download', (_, d) => d.setSavePath(f)), file)
  await p.click('[data-a=keep]'); for (let i = 0; i < 100 && !(fs.existsSync(file) && fs.statSync(file).size); i++) await p.waitForTimeout(100)
  const kept = JSON.parse(fs.readFileSync(file, 'utf8')); kept.save.day = 7; fs.writeFileSync(file, JSON.stringify(kept))
  await p.click('[data-a=wipe]'); await p.click('[data-a=wipe]'); await p.waitForSelector('[data-go="open"]')
  assert.equal(await p.evaluate(() => localStorage.getItem('blackstrap-1')), null, 'starting over kept the old game')
  const bad = path.join(tmp, 'bad.json'); fs.writeFileSync(bad, '{"built":1}')
  let [c] = await Promise.all([p.waitForEvent('filechooser'), p.click('[data-go="open"]')]); await c.setFiles(bad); await p.waitForSelector('text=That isn’t a Blackstrap save')
  ;[c] = await Promise.all([p.waitForEvent('filechooser'), p.click('[data-go="open"]')]); await c.setFiles(file); await p.waitForSelector('text=Carry on, day 7')
  await p.click('[data-go="0"]'); await menu(p); await quit(app, p, '[data-a=quit]')
  ;({ app, p } = await launch()); await p.waitForSelector('text=Carry on, day 7')
  assert.deepEqual(errors, [])
  assert.equal(await p.evaluate(() => fetch('/..%2fdesktop/package.json').then(r => r.status)), 404, 'files outside the game can be read')
  await quit(app, p, '[data-go=quit]')
  console.log('ok')
})().catch(e => { console.error(e, errors); process.exit(1) }).finally(() => { try { fs.rmSync(tmp, { recursive: true, force: true }) } catch { /* Windows may still hold a file */ } })
