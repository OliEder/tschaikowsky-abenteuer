/* Offline: Grundpaket im Speicher, Seite und Spiel laufen ohne Netz, Audio bekommt Teilantworten (Range), ein leerer Speicher lässt sich reparieren. */
const { test, expect } = require('@playwright/test');

test('ohne Internet: Seite lädt aus dem Speicher, Spiel startet, Audio mit Teilantwort', async ({ page, context }) => {
  test.setTimeout(120000);
  await page.goto('/index.html?sw=1');
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.locator('#nav [data-v="info"]').click();
  await expect(page.locator('#offtext')).toContainText('Bereit ohne Internet', { timeout: 90000 });

  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('.chap').first()).toBeVisible(); // die Seite kam aus dem Speicher

  const r = await page.evaluate(async () => {
    const x = await fetch('audio/nk/marsch.mp3?v=2', { headers: { Range: 'bytes=0-99' } });
    return { status: x.status, laenge: (await x.arrayBuffer()).byteLength, bereich: x.headers.get('Content-Range') };
  });
  expect(r.status).toBe(206);
  expect(r.laenge).toBe(100);
  expect(r.bereich).toMatch(/^bytes 0-99\//);

  await page.locator('.chap').first().click();
  await expect(page.locator('.hud b')).toContainText('Prolog');
});

test('Notfall: Speicher geleert, "Jetzt laden" stellt ihn wieder her', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('/index.html?sw=1');
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.locator('#nav [data-v="info"]').click();
  await expect(page.locator('#offtext')).toContainText('Bereit ohne Internet', { timeout: 90000 });

  // der Speicher ist weg, die Anmeldung des Service Workers bleibt
  await page.evaluate(async () => { for (const k of await caches.keys()) await caches.delete(k); });
  await page.reload();
  await page.locator('#nav [data-v="info"]').click();
  await expect(page.locator('#offtext')).toContainText('Noch nicht vollständig');

  await page.locator('#offneu').click();
  await expect(page.locator('#offtext')).toContainText('Bereit ohne Internet', { timeout: 60000 });
});
