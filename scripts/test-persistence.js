const puppeteer = require('puppeteer');

(async () => {
  const url = 'http://localhost:8101';
  let browser;
  try {
    browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox','--disable-setuid-sandbox'] });
  } catch (e) {
    // fallback to common Chrome executables on Windows
    const common = [
      'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
      'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe'
    ];
    for (const p of common) {
      try {
        browser = await puppeteer.launch({ headless: true, executablePath: p, args: ['--no-sandbox','--disable-setuid-sandbox'] });
        break;
      } catch (err) {
        // continue
      }
    }
    if (!browser) throw e;
  }
  const page = await browser.newPage();
  page.setDefaultTimeout(20000);

  try {
    // Ensure server is reachable
    await page.goto(url, { waitUntil: 'networkidle2' });

    // Seed localStorage: set currentUser and a chat message
    await page.evaluate(() => {
      const cur = 'justine';
      localStorage.setItem('currentUser', cur);
      const chat = JSON.parse(localStorage.getItem('chat') || '{}');
      chat['justine-karl'] = [{ sender: 'justine', msg: 'integration-test-message', time: '00:00', status: 'sent' }];
      localStorage.setItem('chat', JSON.stringify(chat));
    });

    // Navigate directly to chat page
    await page.goto(url + '/chat?friend=karl', { waitUntil: 'networkidle2' });

    // Wait for message bubble to render
    await page.waitForSelector('.bubble .text');
    const texts = await page.$$eval('.bubble .text', els => els.map(e => e.textContent.trim()));
    console.log('Messages on first load:', texts);

    if (!texts.includes('integration-test-message')) {
      throw new Error('Initial message not found in chat UI');
    }

    // Reload page and verify persistence
    await page.reload({ waitUntil: 'networkidle2' });
    await page.waitForSelector('.bubble .text');
    const texts2 = await page.$$eval('.bubble .text', els => els.map(e => e.textContent.trim()));
    console.log('Messages after reload:', texts2);

    if (!texts2.includes('integration-test-message')) {
      throw new Error('Message not present after reload — persistence failed');
    }

    // Check localStorage directly for chat key
    const chatObj = await page.evaluate(() => JSON.parse(localStorage.getItem('chat') || '{}'));
    console.log('Chat keys in localStorage:', Object.keys(chatObj));
    if (!chatObj['justine-karl'] || chatObj['justine-karl'].length === 0) {
      throw new Error('LocalStorage chat key missing or empty after reload');
    }

    console.log('Persistence test passed');
  } catch (err) {
    console.error('Persistence test failed:', err.message || err);
    process.exitCode = 2;
  } finally {
    await browser.close();
  }
})();
