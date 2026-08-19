import puppeteer from 'puppeteer';

(async () => {
  console.log('Launching browser...');
  const browser = await puppeteer.launch({
    headless: "new",
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  const page = await browser.newPage();
  
  // Navigate to local Vite preview server
  await page.goto('http://127.0.0.1:4173/');
  
  const getPerf = async (label) => {
    const metrics = await page.evaluate(() => {
      return {
        heapMB: Math.round(performance.memory.usedJSHeapSize / 1024 / 1024),
        fps: parseInt(document.getElementById('perf-fps')?.innerText || '0', 10)
      };
    });
    console.log(`[${label}] Heap: ${metrics.heapMB} MB | FPS: ${metrics.fps}`);
    return metrics;
  };

  const wait = ms => new Promise(r => setTimeout(r, ms));
  // Wait for load and initial render
  await wait(3000);
  await getPerf('Startup');
  
  // Open WATCHR
  await page.keyboard.press('r');
  await wait(2000);
  await getPerf('After WATCHR Open');
  await page.keyboard.press('r'); // Close
  
  // Simulate 3 minutes of gameplay (we will do 30s to simulate fast)
  console.log('Simulating gameplay...');
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('w');
    await wait(5000);
    await getPerf(`Gameplay +${(i+1)*5}s`);
  }
  
  await getPerf('Final');
  
  await browser.close();
  console.log('Test complete.');
})();
