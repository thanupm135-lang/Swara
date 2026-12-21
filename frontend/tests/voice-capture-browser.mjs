import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const chrome = process.env.CHROME_PATH || "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const profile = await mkdtemp(path.join(os.tmpdir(), "swara-capture-test-"));
const cache = await mkdtemp(path.join(root, "node_modules", ".vite-capture-test-"));
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function until(check, label) {
  for (let i = 0; i < 300; i++) {
    try { const value = await check(); if (value) return value; } catch { /* starting up */ }
    await delay(200);
  }
  throw new Error(`Timed out: ${label}`);
}

let vite, browser, socket;
let inspectPage;
const errors = [];
try {
  vite = await createServer({ configFile: path.join(root, "vite.config.js"), root, cacheDir: cache, server: { host: "127.0.0.1", port: 0 } });
  await vite.listen();
  const port = vite.httpServer.address().port;
  browser = spawn(chrome, ["--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check",
    "--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--autoplay-policy=no-user-gesture-required",
    "--remote-debugging-port=0", `--user-data-dir=${profile}`, "about:blank"],
    { windowsHide: true, stdio: ["ignore", "ignore", "pipe"] });
  let spawnError;
  let browserLog = "";
  browser.stderr.on("data", (chunk) => { browserLog = (browserLog + chunk).slice(-4000); });
  browser.on("exit", (code) => { if (code) console.error(`Chrome exited ${code}: ${browserLog}`); });
  browser.on("error", (error) => { spawnError = error; });
  const debugPort = await until(async () => {
    if (spawnError) throw spawnError;
    return (await readFile(path.join(profile, "DevToolsActivePort"), "utf8")).split("\n")[0];
  }, "Chrome debugging port").catch((error) => { throw new Error(`${error.message}. ${browserLog || spawnError || "No Chrome output"}`); });
  const page = await until(async () => {
    const response = await fetch(`http://127.0.0.1:${debugPort}/json/new?about:blank`, { method: "PUT" });
    return response.ok ? response.json() : null;
  }, "test page");
  console.log("Browser test page ready.");
  socket = new WebSocket(page.webSocketDebuggerUrl);
  await Promise.race([
    new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; }),
    delay(10000).then(() => { throw new Error("Browser debugging connection timed out."); }),
  ]);
  console.log("Browser debugging connection ready.");
  let id = 0;
  const pending = new Map();
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (message.id && pending.has(message.id)) {
      const { resolve, reject } = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) reject(new Error(message.error.message)); else resolve(message.result);
    }
    if (message.method === "Runtime.exceptionThrown") errors.push(message.params.exceptionDetails.text);
    if (message.method === "Runtime.consoleAPICalled" && message.params.type === "error") {
      errors.push(message.params.args.map((arg) => arg.value || arg.description || "").join(" "));
    }
    if (message.method === "Log.entryAdded" && message.params.entry.level === "error") {
      errors.push(`${message.params.entry.text} ${message.params.entry.url || ""}`);
    }
  };
  function send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const requestId = ++id;
      const timer = setTimeout(() => { pending.delete(requestId); reject(new Error(`Timed out: ${method}`)); }, 60000);
      pending.set(requestId, { resolve: (value) => { clearTimeout(timer); resolve(value); }, reject: (error) => { clearTimeout(timer); reject(error); } });
      socket.send(JSON.stringify({ id: requestId, method, params }));
    });
  }
  async function evaluate(expression) {
    const result = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true, userGesture: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
    return result.result.value;
  }
  inspectPage = () => evaluate(`({ url: location.href, state: document.readyState, body: document.body?.innerText.slice(0, 1200), scripts: Array.from(document.scripts, s => s.src), resources: performance.getEntriesByType('resource').filter(r => r.responseStatus >= 400).map(r => [r.name, r.responseStatus]) })`);
  const button = (label) => `Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes(${JSON.stringify(label)}))`;
  const click = (label) => evaluate(`(${button(label)}).click()`);
  await send("Runtime.enable");
  console.log("Runtime enabled.");
  await send("Log.enable");
  await send("Page.navigate", { url: `http://127.0.0.1:${port}/tests/voice-capture.html` });
  await until(() => evaluate(`!!(${button("Start Recording")})`), "recorder mounted");
  console.log("Recorder mounted.");
  await click("Start Recording");
  await until(() => evaluate(`!!(${button("Stop Recording")})`), "recording started");
  await delay(1200);
  await click("Stop Recording");
  await until(() => evaluate("!!document.querySelector('audio')?.src.startsWith('blob:')"), "audio generated");
  const playback = await evaluate(`(async () => { const a = document.querySelector('audio'); await a.play(); await new Promise(r => setTimeout(r, 450)); a.pause(); const b = await (await fetch(a.src)).blob(); return { time: a.currentTime, size: b.size, type: b.type }; })()`);
  assert.ok(playback.time > 0, "audio playback progressed");
  assert.ok(playback.size > 0 && playback.type.startsWith("audio/"), "recording is a nonempty audio blob");
  await click("Attach Voice Audio");
  await until(() => evaluate("window.captureUploads.length === 1"), "upload callback");
  const [upload] = await evaluate("window.captureUploads");
  assert.equal(upload.language, "kn");
  assert.ok(upload.size > 0 && /[.](webm|ogg|m4a|wav|mp3)$/.test(upload.filename));
  await click("Record Again");
  assert.equal(await evaluate("!!document.querySelector('audio')"), false);
  await click("Start Recording");
  await until(() => evaluate(`!!(${button("Stop Recording")})`), "second recording started");
  await delay(600);
  await click("Stop Recording");
  await until(() => evaluate("!!document.querySelector('audio')"), "second audio generated");
  await evaluate(`navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('Denied', 'NotAllowedError'); }`);
  await click("Start Recording");
  await until(() => evaluate("document.body.textContent.includes('Microphone permission denied')"), "permission error");
  await send("Page.navigate", { url: `http://127.0.0.1:${port}/tests/voice-capture.html?workflow` });
  await until(() => evaluate(`!!(${button("Kannada")})`), "complaint page mounted");
  await click("Kannada");
  await click("Start Recording");
  await until(() => evaluate(`!!(${button("Stop Recording")})`), "workflow recording started");
  await delay(800);
  await click("Stop Recording");
  await until(() => evaluate("document.querySelector('#english-complaint')?.value.includes('My hall ticket has not arrived yet')"), "automatic translation");
  const workflow = await evaluate(`({ original: document.querySelector('#selected-complaint').value, english: document.querySelector('#english-complaint').value, events: window.workflowEvents })`);
  assert.equal(workflow.original, "ನನ್ನ ಹಾಲ್ ಟಿಕೆಟ್ ಇನ್ನೂ ಬಂದಿಲ್ಲ");
  assert.equal(workflow.events[0].language, "kn");
  assert.equal(workflow.events[1].text, workflow.original);
  assert.equal(workflow.events[1].language, "kn");
  if (process.env.LIVE_SPEECH_TEST === "1") {
    for (const [language, label] of [["kn", "Kannada"], ["hi", "Hindi"], ["ta", "Tamil"], ["te", "Telugu"], ["en", "English"]]) {
      await send("Page.navigate", { url: `http://127.0.0.1:${port}/tests/voice-capture.html?workflow&live&lang=${language}` });
      await until(() => evaluate(`!!(${button(label)}) && Array.isArray(window.liveEvents)`), `${label} mounted`);
      await click(label);
      await click("Start Recording");
      await until(() => evaluate(`!!(${button("Stop Recording")})`), `${label} recording`);
      await delay(16000);
      const events = await evaluate("window.liveEvents");
      assert.ok(events.length >= 5, `${label} live segments`);
      assert.ok(events.every((event) => event.language === language && event.type === "audio/wav"));
      assert.ok(await evaluate("!!document.querySelector('#selected-complaint').value.trim()"));
      assert.equal(await evaluate("window.workflowEvents.filter(e => e.step === 'translate').length"), 0, `${label} no translation while recording`);
      assert.equal(await evaluate("!!document.querySelector('#english-complaint').value.trim()"), false);
      await click("Stop Recording");
      await until(() => evaluate("!!document.querySelector('audio') && !Array.from(document.querySelectorAll('button')).some(b => b.textContent.includes('Saving Audio'))"), `${label} final flush`);
      await until(() => evaluate("!!document.querySelector('#english-complaint').value.trim()"), `${label} final English`);
      if (language !== "en") {
        const translations = await evaluate("window.workflowEvents.filter(e => e.step === 'translate')");
        assert.equal(translations.length, 1, `${label} translates once`);
        assert.equal(translations[0].text, await evaluate("document.querySelector('#selected-complaint').value"));
      }
    }
  }
  assert.deepEqual(errors, [], "browser console errors");
  console.log(JSON.stringify({ result: "PASS", playback, upload, repeatRecording: true, permissionDenied: true, workflow: "record → upload → original → English (API mocked)", consoleErrors: errors }, null, 2));
} catch (error) {
  console.error(error);
  if (inspectPage) console.error("Page state:", await inspectPage().catch(() => "unavailable"));
  console.error("Browser errors:", errors);
  process.exitCode = 1;
} finally {
  if (socket?.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify({ id: 999999, method: "Browser.close" }));
    await delay(500);
  }
  socket?.close();
  browser?.kill();
  await Promise.race([vite?.close(), delay(3000)]);
  // Remove only the unique profile created by this test under the OS temp directory.
  if (path.dirname(profile) === os.tmpdir() && path.basename(profile).startsWith("swara-capture-test-")) {
    await Promise.race([rm(profile, { recursive: true, force: true, maxRetries: 2, retryDelay: 300 }).catch(() => {}), delay(3000)]);
  }
  if (path.dirname(cache) === path.join(root, "node_modules") && path.basename(cache).startsWith(".vite-capture-test-")) {
    await rm(cache, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }).catch(() => {});
  }
}
process.exit(process.exitCode || 0);
