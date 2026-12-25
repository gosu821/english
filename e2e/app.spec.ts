import { expect, test, type Page } from '@playwright/test'

const errors: string[] = []
test.beforeEach(({ page }) => {
  errors.length = 0
  page.on('pageerror', (e) => errors.push(e.message))
})
test.afterEach(() => expect(errors).toEqual([]))

const seek = (page: Page, t: number) => page.getByLabel('Vị trí phát').fill(String(t))
const position = async (page: Page) => Number(await page.getByLabel('Vị trí phát').inputValue())
const api = { baseUrl: 'https://ai.test/v1', apiKey: 'k', model: 'm', sttModel: '' }
const useApi = (page: Page, s = {}) => page.addInitScript((v) => localStorage.setItem('ai-settings', JSON.stringify(v)), { ...api, ...s })
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }
const sse = (text: string) => ({ status: 200, headers: { ...cors, 'content-type': 'text/event-stream' }, body: `data: ${JSON.stringify({ choices: [{ delta: { content: text } }] })}\n\ndata: [DONE]\n\n` })

test('phát truyện, chữ sáng theo, tua, đổi tốc độ', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /Bắt đầu: nghe truyện/ }).click()
  await page.getByRole('button', { name: 'Phát', exact: true }).click()
  await expect(page.locator('[aria-current=true]')).toContainText('Nam was very nervous')
  await expect(page.locator('[aria-current=true]')).toContainText('He had a job interview', { timeout: 6000 })
  await page.getByRole('button', { name: /The manager smiled/ }).click()
  await expect(page.locator('[aria-current=true]')).toContainText('The manager smiled')
  await page.getByRole('button', { name: /Tốc độ 1\./ }).click()
  await expect(page.getByRole('button', { name: /Tốc độ 1\.1/ })).toBeVisible()
  await page.getByRole('button', { name: 'Dừng' }).click()
  await expect(page.getByRole('button', { name: 'Phát', exact: true })).toBeVisible()
})

test('lặp câu giữ nguyên một câu', async ({ page }) => {
  await page.goto('/#/bai/01/truyen')
  await page.getByRole('button', { name: 'Lặp lại câu này' }).click()
  await page.getByRole('button', { name: 'Phát', exact: true }).click()
  await page.waitForTimeout(5000)
  await expect(page.locator('[aria-current=true]')).toContainText('Nam was very nervous')
})

test('tua tới cuối không được tính là đã học', async ({ page }) => {
  await page.goto('/#/bai/01/truyen')
  await page.getByRole('button', { name: 'Phát', exact: true }).click()
  await page.waitForTimeout(600)
  await seek(page, 77)
  await page.waitForTimeout(2500)
  expect(await page.evaluate(() => localStorage.getItem('progress'))).toBeNull()
})

test('nghe gần hết truyện thì được tích xong', async ({ page }) => {
  await page.goto('/#/bai/01/truyen')
  // Tăng tốc máy phát để khỏi đợi hết bài.
  await page.evaluate(() => {
    const d = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'playbackRate')!
    Object.defineProperty(HTMLMediaElement.prototype, 'playbackRate', { ...d, set(this: HTMLMediaElement) { d.set!.call(this, 8) } })
  })
  await page.getByRole('button', { name: /Tốc độ/ }).click()
  await page.getByRole('button', { name: 'Phát', exact: true }).click()
  await expect(page.getByText('Xong phần: Nghe truyện')).toBeVisible({ timeout: 20000 })
  await page.goto('/#/')
  await expect(page.getByText('1 ngày')).toBeVisible()
  await expect(page.getByRole('button', { name: /Học tiếp: học cụm từ/ })).toBeVisible()
})

test('hỏi đáp: tới lượt mình, chế độ chờ dừng đến khi bấm', async ({ page }) => {
  await page.goto('/#/bai/01/hoi-dap')
  await page.getByRole('button', { name: 'Chờ tôi đáp' }).click()
  await page.getByRole('button', { name: 'Phát', exact: true }).click()
  await expect(page.getByText('Was Nam nervous?')).toBeVisible()
  const go = page.getByRole('button', { name: 'Đáp rồi, nghe đáp án' })
  await expect(go).toBeVisible({ timeout: 6000 })
  await page.waitForTimeout(5000)
  await expect(page.getByText('Yes. He was very nervous.')).toBeHidden()
  await go.click()
  await expect(page.getByText('Yes. He was very nervous.')).toBeVisible()
  await expect(page.getByText('Was he calm or nervous?')).toBeVisible({ timeout: 8000 })
})

test('chế độ chờ vẫn được tích xong phần hỏi đáp', async ({ page }) => {
  test.setTimeout(100_000)
  await page.goto('/#/bai/01/hoi-dap')
  await page.evaluate(() => {
    const d = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'playbackRate')!
    Object.defineProperty(HTMLMediaElement.prototype, 'playbackRate', { ...d, set(this: HTMLMediaElement) { d.set!.call(this, 8) } })
  })
  await page.getByRole('button', { name: /Tốc độ/ }).click()
  await page.getByRole('button', { name: 'Chờ tôi đáp' }).click()
  await page.getByRole('button', { name: 'Phát', exact: true }).click()
  const next = page.getByRole('button', { name: 'Đáp rồi, nghe đáp án' })
  // Thông báo "Xong phần" tự tắt, nên xem tiến độ đã lưu.
  const done = () => page.evaluate(() => Boolean(JSON.parse(localStorage.getItem('progress') ?? '{}').done?.['01']?.includes('qa')))
  await expect(async () => {
    if (await next.isVisible()) await next.click({ timeout: 1000 })
    expect(await done()).toBe(true)
  }).toPass({ timeout: 80_000, intervals: [100] })
})

test('tải bài rồi ngắt mạng: mở lại, phát và tua được; bài chưa tải thì báo', async ({ page, context }) => {
  await page.goto('/#/bai/01/truyen')
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.getByRole('button', { name: 'Tải bài 1 về máy' }).click()
  await expect(page.getByRole('button', { name: /Đã tải bài 1/ })).toBeVisible()
  await context.setOffline(true)
  await page.reload()
  await page.getByRole('button', { name: 'Phát', exact: true }).click()
  await seek(page, 60)
  await expect.poll(() => position(page)).toBeGreaterThan(61)
  await page.goto('/#/bai/02/truyen')
  await page.getByRole('button', { name: 'Phát', exact: true }).click()
  await expect(page.getByText(/Không phát được tiếng/)).toBeVisible()
  await page.getByRole('button', { name: 'Tải bài 2 về máy' }).click()
  await expect(page.getByText(/Chưa tải được/)).toBeVisible()
})

test('nói nhại: nghe một câu rồi dừng, thu, nghe lại, đủ 5 câu thì xong', async ({ page }) => {
  await page.goto('/#/bai/01/noi-nhai')
  await page.getByRole('button', { name: 'Nghe mẫu' }).click()
  for (let i = 0; i < 5; i++) {
    await page.getByRole('button', { name: 'Thu âm', exact: true }).click()
    await page.waitForTimeout(900)
    await page.getByRole('button', { name: 'Dừng thu âm' }).click()
    await expect(page.getByRole('button', { name: 'Nghe tôi' })).toBeEnabled()
    if (i < 4) await page.getByRole('button', { name: 'Câu sau' }).click()
  }
  await expect(page.getByText('Xong phần: Nói nhại')).toBeVisible()
})

test('nhập API: báo địa chỉ sai, lưu, thử kết nối, trò chuyện, góp ý', async ({ page }) => {
  const bodies: any[] = []
  await page.route('https://ai.test/**', (r) => {
    if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors })
    if (r.request().method() === 'GET') return r.fulfill({ status: 404, headers: cors })
    const b = r.request().postDataJSON()
    bodies.push(b)
    const last = b.messages.at(-1).content
    return r.fulfill(sse(last.includes('conversation is over') ? 'Ý một\nÝ hai\nÝ ba' : last === 'He was late' ? 'Oh, he was late! What did he wear?' : 'Hello!'))
  })
  await page.goto('/#/ai')
  await page.getByRole('link', { name: 'Cài đặt' }).last().click()
  await page.getByLabel('Base URL').fill('abc')
  await expect(page.getByText(/Địa chỉ chưa đúng/)).toBeVisible()
  await page.getByLabel('Base URL').fill('https://ai.test/v1/chat/completions/')
  await page.getByLabel('API key', { exact: true }).fill('k')
  await page.getByLabel('Model', { exact: true }).fill('m')
  await page.getByRole('button', { name: 'Lưu và thử kết nối' }).click()
  await expect(page.getByText(/kết nối được/)).toBeVisible()
  await expect(page.getByLabel('Base URL')).toHaveValue('https://ai.test/v1')
  await page.getByRole('main').getByRole('button', { name: 'Nói với AI' }).click()
  await page.getByRole('button', { name: /Kể lại bài 1/ }).click()
  await page.getByLabel('Gõ câu tiếng Anh').fill('He was late')
  await page.getByRole('button', { name: 'Gửi' }).click()
  await expect(page.getByText('Oh, he was late! What did he wear?')).toBeVisible()
  expect(bodies.at(-1).messages[0].content).toContain('Nam was very nervous')
  await page.getByRole('button', { name: 'Kết thúc' }).click()
  await expect(page.getByText('Ý hai')).toBeVisible()
})

test('API lỗi: báo rõ, giữ câu, gửi lại được', async ({ page }) => {
  await useApi(page)
  let n = 0
  await page.route('https://ai.test/**', (r) => {
    if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors })
    return r.fulfill(n++ ? sse('Nice!') : { status: 401, headers: cors, json: { error: { message: 'bad key' } } })
  })
  await page.goto('/#/ai')
  await page.getByRole('button', { name: /Nói tự do/ }).click()
  await page.getByLabel('Gõ câu tiếng Anh').fill('Hello there')
  await page.getByRole('button', { name: 'Gửi' }).click()
  await expect(page.getByText(/API key sai/)).toBeVisible()
  await page.getByRole('button', { name: 'Gửi lại' }).click()
  await expect(page.getByText('Nice!')).toBeVisible()
  await expect(page.getByText('Hello there')).toHaveCount(1)
})

test('nói bằng micro qua model nhận giọng', async ({ page }) => {
  await useApi(page, { sttModel: 's' })
  await page.route('https://ai.test/**', (r) => {
    if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors })
    return r.fulfill(r.request().url().includes('transcriptions') ? { headers: cors, json: { text: 'I had a good day' } } : sse('Great! What did you do?'))
  })
  await page.goto('/#/ai')
  await page.getByRole('button', { name: /Nói tự do/ }).click()
  await page.getByRole('button', { name: 'Bắt đầu nói' }).click()
  await page.waitForTimeout(600)
  await page.getByRole('button', { name: 'Nói xong' }).click()
  await expect(page.getByText('I had a good day')).toBeVisible()
  await expect(page.getByText('Great! What did you do?')).toBeVisible()
})

test('cài được như ứng dụng và không tràn ngang ở máy nhỏ', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  for (const h of ['', 'bai', 'bai/08/truyen', 'bai/08/cum-tu', 'bai/08/hoi-dap', 'bai/08/ke-lai', 'bai/08/noi-nhai', 'ai', 'cai-dat']) {
    await page.goto(`/#/${h}`)
    await page.waitForTimeout(250)
    expect(await page.evaluate(() => document.documentElement.scrollWidth), h).toBeLessThanOrEqual(320)
  }
  const m = await (await page.request.get('/manifest.webmanifest')).json()
  expect(m).toMatchObject({ display: 'standalone', start_url: './' })
  for (const i of m.icons) expect((await page.request.get(`/${i.src}`)).ok()).toBe(true)
})

test('Cài đặt tự tải danh sách model để chọn', async ({ page }) => {
  const seen: string[] = []
  await page.route('https://ai.test/**', (r) => {
    if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors })
    if (r.request().url().endsWith('/models')) {
      seen.push(r.request().headers().authorization)
      return r.fulfill({ headers: cors, json: { data: [{ id: 'gpt-b' }, { id: 'gpt-a' }, { id: 'whisper-1' }] } })
    }
    return r.fulfill(sse('Hello!'))
  })
  await page.goto('/#/cai-dat')
  await page.getByLabel('Base URL').fill('https://ai.test/v1')
  await page.getByLabel('API key', { exact: true }).fill('k')
  expect(seen).toEqual([])
  await page.getByLabel('API key', { exact: true }).blur()
  await expect(page.getByText('Có 3 model.')).toBeVisible()
  expect(seen.at(-1)).toBe('Bearer k')
  await page.getByLabel('Model', { exact: true }).selectOption('gpt-b')
  await page.getByLabel(/Model nhận giọng nói/).selectOption('whisper-1')
  await page.getByRole('button', { name: 'Lưu và thử kết nối' }).click()
  await expect(page.getByText(/kết nối được/)).toBeVisible()
  await page.reload()
  await expect(page.getByLabel('Model', { exact: true })).toHaveValue('gpt-b')
  await expect(page.getByText('Có 3 model.')).toBeVisible()
  const n = seen.length
  await page.getByLabel('Base URL').fill('https://other.test/v1')
  await page.getByLabel('Base URL').blur()
  await page.waitForTimeout(500)
  expect(seen).toHaveLength(n)
})

test('API không có danh sách model thì gõ tay', async ({ page }) => {
  await useApi(page)
  await page.route('https://ai.test/**', (r) => r.fulfill(r.request().method() === 'OPTIONS' ? { status: 204, headers: cors } : { status: 404, headers: cors }))
  await page.goto('/#/cai-dat')
  await expect(page.getByText(/Không lấy được danh sách/)).toBeVisible()
  await page.getByLabel('Model', { exact: true }).fill('tay')
  await expect(page.getByLabel('Model', { exact: true })).toHaveValue('tay')
})

test('không có API: AI miễn phí bận thì nói bằng câu mẫu; tắt đi thì không gửi ra ngoài', async ({ page }) => {
  let calls = 0
  await page.route('https://text.pollinations.ai/**', (r) => {
    if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors })
    calls++
    return r.fulfill(calls === 1 ? sse('Cool! What did you eat?') : { status: 402, headers: cors, json: { error: { message: 'Free limit reached' } } })
  })
  await page.goto('/#/bai/01/ke-lai')
  await page.getByRole('button', { name: 'Đến lượt bạn kể' }).click()
  await page.getByRole('button', { name: 'Kể với AI' }).click()
  const say = async (t: string) => {
    await page.getByLabel('Gõ câu tiếng Anh').fill(t)
    await page.getByRole('button', { name: 'Gửi' }).click()
  }
  await say('Nam was very nervous')
  await expect(page.getByText('Cool! What did you eat?')).toBeVisible()
  await say('He woke up late')
  await expect(page.getByText(/câu này là câu mẫu/)).toBeVisible()
  await page.getByRole('button', { name: 'Kết thúc' }).click()
  await expect(page.getByText(/chưa sửa được lỗi/)).toBeVisible()
  await page.goto('/#/cai-dat')
  await page.getByRole('checkbox', { name: /Dùng AI miễn phí/ }).uncheck()
  const before = calls
  await page.goto('/#/ai')
  await page.getByRole('button', { name: 'Nói chuyện khác' }).click()
  await page.getByRole('button', { name: 'Gọi món ở quán' }).click()
  await say('I want a coffee please')
  await expect(page.getByText(/What size would you like|anything to eat/)).toBeVisible()
  expect(calls).toBe(before)
})
