import puppeteer from 'puppeteer';
import fs from 'fs';

const PROFILES = ['explorer', 'social', 'passive', 'chaotic', 'mobile'];
const METRICS = {};

const wait = (ms) => new Promise(r => setTimeout(r, ms));

async function runSession(profile, isMobile = false) {
  console.log(`Starting session for profile: ${profile}`);
  
  const browser = await puppeteer.launch({
    headless: "new",
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  
  const page = await browser.newPage();
  if (isMobile) {
    await page.setViewport({ width: 375, height: 812, isMobile: true, hasTouch: true });
  }

  const startTime = Date.now();
  let firstInteractionTime = null;
  let openedWatchr = false;
  let openedJournal = false;
  let interactions = 0;
  
  await page.goto('http://127.0.0.1:4173/');
  await wait(3000); // startup

  const getHeap = async () => {
    return await page.evaluate(() => Math.round(performance.memory.usedJSHeapSize / 1024 / 1024));
  };

  for (let i = 0; i < 20; i++) { // 100 seconds simulation
    if (profile === 'explorer') {
      await page.keyboard.press('w');
      await wait(500);
      await page.keyboard.press('a');
    } else if (profile === 'social') {
      await page.keyboard.press('w');
      await wait(500);
      await page.keyboard.press('e');
      interactions++;
      if (!firstInteractionTime) firstInteractionTime = Date.now() - startTime;
    } else if (profile === 'chaotic') {
      await page.keyboard.press('w');
      await page.keyboard.press('e');
      interactions++;
    } else if (profile === 'passive') {
      // do nothing, just wait
    }

    if (i === 10) {
      await page.keyboard.press('r');
      openedWatchr = true;
      await wait(1000);
      await page.keyboard.press('r');
      
      await page.keyboard.press('j');
      openedJournal = true;
      await wait(1000);
      await page.keyboard.press('j');
    }

    await wait(4500);
  }

  const finalHeap = await getHeap();
  
  METRICS[profile] = {
    duration: Date.now() - startTime,
    firstInteractionTime,
    openedWatchr,
    openedJournal,
    interactions,
    finalHeapMB: finalHeap
  };

  await browser.close();
}

async function runLab() {
  for (const p of PROFILES) {
    await runSession(p, p === 'mobile');
  }
  
  fs.writeFileSync('synthetic-results.json', JSON.stringify(METRICS, null, 2));
  console.log('Lab complete. Results saved to synthetic-results.json');
}

runLab();
