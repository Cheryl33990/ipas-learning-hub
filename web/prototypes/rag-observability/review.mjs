import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, readFileSync, writeFileSync, mkdirSync, mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

const origin = process.env.IPAS_PROTOTYPE_ORIGIN || "http://127.0.0.1:5173";
const prototype = origin + "/prototypes/rag-observability/";
const output = resolve("data/review/rag-workspace-phase-1-6");
const temp = realpathSync(tmpdir());
const profile = mkdtempSync(join(temp, "ipas-visual-review-"));
const chrome = spawn(process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe", [
  "--headless", "--disable-gpu", "--disable-background-networking", "--no-first-run",
  "--remote-debugging-port=0", "--remote-debugging-address=127.0.0.1",
  "--user-data-dir=" + profile, "about:blank",
], { stdio: "ignore" });
mkdirSync(output, { recursive: true });

async function until(check, label) {
  for (let attempt = 0; attempt < 100; attempt++) {
    const value = await check();
    if (value) return value;
    await delay(100);
  }
  throw Error("Timed out: " + label);
}

async function connect() {
  const info = join(profile, "DevToolsActivePort");
  const port = await until(() => existsSync(info) && readFileSync(info, "utf8").split(/\r?\n/)[0], "Chrome");
  const tabs = await (await fetch("http://127.0.0.1:" + port + "/json/list")).json();
  const socket = new WebSocket(tabs.find(tab => tab.type === "page").webSocketDebuggerUrl);
  await new Promise((done, fail) => {
    socket.addEventListener("open", done, { once: true });
    socket.addEventListener("error", fail, { once: true });
  });
  let id = 0;
  const requests = new Map();
  const errors = [];
  const network = [];
  socket.addEventListener("message", event => {
    const message = JSON.parse(event.data);
    if (message.method === "Runtime.exceptionThrown") errors.push(message.params.exceptionDetails.text);
    if (message.method === "Network.requestWillBeSent") network.push({ url: message.params.request.url, method: message.params.request.method });
    const request = requests.get(message.id);
    if (request) {
      requests.delete(message.id);
      message.error ? request.reject(Error(message.error.message)) : request.resolve(message.result);
    }
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    requests.set(++id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
  return { socket, send, errors, network };
}

const reference = JSON.parse(readFileSync("examples/ipas/eval/heldout-summary-2026-11-18.json", "utf8"));
const captures = [];
let client;

try {
  client = await connect();
  const { send, errors, network } = client;
  const evaluate = async expression => {
    const result = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
    return result.result.value;
  };
  const wait = (expression, name) => until(() => evaluate(expression), name);
  const has = (selector, words) => "document.querySelector(" + JSON.stringify(selector) + ")?.innerText.includes(" + JSON.stringify(words) + ")";
  const click = selector => evaluate("document.querySelector(" + JSON.stringify(selector) + ").click()");
  const link = label => ".primary-nav a[aria-label=" + JSON.stringify(label) + "]";
  const select = (selector, value) => evaluate(`(() => {
    const element = document.querySelector(${JSON.stringify(selector)});
    element.value = ${JSON.stringify(value)};
    element.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
  const type = (selector, value) => evaluate(`(() => {
    const element = document.querySelector(${JSON.stringify(selector)});
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(element), 'value').set.call(element,${JSON.stringify(value)});
    element.dispatchEvent(new Event('input',{bubbles:true}));
  })()`);
  async function viewport(width, height) {
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
  }
  async function screen(name) {
    await wait("document.querySelector('main')?.dataset.screen === " + JSON.stringify(name), name);
  }
  async function open(name, query = "", expected = name) {
    await send("Page.navigate", { url: prototype + "#/" + name + (query ? "?" + query : "") });
    await screen(expected);
    await evaluate("document.fonts.ready.then(() => scrollTo(0,0))");
  }
  async function geometry(label) {
    const result = await evaluate(`(() => {
      const width = document.documentElement.clientWidth;
      const overflow = [...document.querySelectorAll('[data-fit]')].filter(node => {
        if (!node.getClientRects().length) return false;
        const box = node.getBoundingClientRect();
        return box.right > width + 1 || box.left < -1 || node.scrollWidth > node.clientWidth + 1;
      }).map(node => node.innerText);
      const overlapping = [...document.querySelectorAll('.accuracy-axis,.interval-axis')].some(axis => {
        const marks = [...axis.children].filter(node => node.getClientRects().length).map(node => node.getBoundingClientRect());
        return marks.some((mark,index) => index > 0 && mark.left < marks[index - 1].right);
      });
      return { width, total: document.documentElement.scrollWidth, overflow, overlapping };
    })()`);
    assert.equal(result.total, result.width, label + " viewport overflow");
    assert.deepEqual(result.overflow, [], label + " box overflow");
    assert.equal(result.overlapping, false, label + " chart axis labels");
  }
  async function screenshot(name, verify = true) {
    if (verify) await geometry(name);
    const result = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
    writeFileSync(join(output, name + ".png"), Buffer.from(result.data, "base64"));
    captures.push(name);
  }
  async function realBefore(hash, label, condition) {
    await send("Page.navigate", { url: origin + "/" + hash });
    await wait(condition, label);
    await screenshot(label, false);
  }
  async function contrast() {
    return evaluate(`(() => {
      const root = getComputedStyle(document.documentElement);
      const values = name => root.getPropertyValue('--'+name).trim().slice(1).match(/../g).map(x => parseInt(x,16)/255)
        .map(x => x <= .04045 ? x/12.92 : ((x+.055)/1.055)**2.4);
      const l = key => { const [r,g,b] = values(key); return .2126*r + .7152*g + .0722*b; };
      const ratio = (a,b) => (Math.max(l(a),l(b))+.05)/(Math.min(l(a),l(b))+.05);
      const backgrounds = ['canvas','surface','soft','rail'];
      return [Math.min(...backgrounds.flatMap(bg => ['ink','muted','accent'].map(fg=>ratio(bg,fg))), ratio('button','inverse')),
        Math.min(...backgrounds.map(bg => ratio(bg,'focus')))];
    })()`);
  }
  await send("Runtime.enable");
  await send("Network.enable");
  await viewport(1440, 900);
  await realBefore("#/", "before-documents", "!!document.querySelector('main tbody tr')");
  await realBefore("#/chat", "before-chat", "!!document.querySelector('main textarea')");
  network.length = 0;
  errors.length = 0;

  await open("overview");
  assert.equal(await evaluate("document.querySelector('[data-dataset]').value"), "248");
  for (const key of ["original", "reparsed"]) {
    const dataset = key === "original" ? "243" : "248";
    await select("[data-dataset]", dataset);
    await wait(has(".summary-value", dataset === "248" ? "+5.65" : "+5.35"), dataset);
    const values = await evaluate("[...document.querySelectorAll('.plot-values dd')].map(node => node.innerText)");
    assert.deepEqual(values,Object.values(reference[key].methods).map(row => Math.round(row.retrieval_ms_p50) + " ms · " + (row.accuracy * 100).toFixed(1) + "%"));
    const counts = await evaluate("[...document.querySelectorAll('.analysis-grid .count-row')].map(row => [...row.querySelectorAll('dd')].slice(1).map(n=>Number(n.innerText)))");
    assert.deepEqual(counts,Object.values(reference[key].paired).map(row => [row.improved,row.regressed,row.same]));
    const ci = await evaluate("[...document.querySelectorAll('.interval-value strong')].map(node => node.innerText)");
    assert.deepEqual(ci,Object.values(reference[key].paired).map(row => "+" + (row.accuracy_diff * 100).toFixed(2) + " pp"));
  }
  await click(".performance-details summary");
  await click("[data-action=filter-wrong]");
  await wait(has(".outcome-feedback", "混合 11 題"), "outcome filter");
  await click(".performance-details summary");
  await click("main .plot-values + details summary");
  await wait("!!document.querySelector('.analysis-grid details[open] .latency-row')", "latency details");
  await click("main .plot-values + details summary");
  const light = await contrast();
  assert(light[0] >= 4.5 && light[1] >= 3, "light contrast " + light);
  await screenshot("overview-desktop-light");
  await click(".rail-toggle");
  assert(await evaluate("document.querySelector('.shell').classList.contains('rail-collapsed')"));
  await click(".rail-toggle");
  await click("[data-action=compare]");
  await screen("compare");
  await screenshot("compare-desktop-light");
  await click("[data-action=diagnose]");
  await screen("diagnose");
  await screenshot("diagnose-desktop-light");
  await click("[data-action=evidence]");
  await screen("evidence");
  await wait("!!document.querySelector('.pdf-hit.exact') && !!document.querySelector('.right .overlap')", "diagnose evidence");
  await click("[data-action=return]");
  await screen("diagnose");
  assert.equal(await evaluate("document.activeElement.dataset.action"), "evidence");

  await send("Network.emulateNetworkConditions", { offline: false, latency: 700, downloadThroughput: -1, uploadThroughput: -1 });
  await click(link("文件管理"));
  await screen("documents");
  await wait(has(".workspace-status.loading", "載入"), "live documents loading");
  await send("Network.emulateNetworkConditions", { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await wait("!!document.querySelector('[data-document]')", "live document list");
  await screenshot("documents-desktop-light");
  await type("input[type=search]", "no-result-known");
  await wait(has(".workspace-status.empty", "沒有符合"), "document empty");
  await type("input[type=search]", "");
  await wait("!!document.querySelector('[data-document]')", "reset search");
  const liveID = await evaluate("document.querySelector('[data-document]').dataset.document");
  await type("input[type=search]", liveID);
  await wait("document.querySelectorAll('[data-document]').length === 1", "ID query");
  await click("[data-document]");
  await screen("document");
  await wait("!!document.querySelector('[data-action=document-evidence]')", "live document detail");
  await screenshot("document-detail-desktop-light");
  await click("[data-action=document-evidence]");
  await screen("evidence");
  await wait("!!document.querySelector('.shared-panes .right')", "live page chunks");
  await click("[data-action=return]");
  await screen("document");
  await wait("document.activeElement?.dataset.action === 'document-evidence'", "return to document");
  await click("[data-action=return-documents]");
  await screen("documents");
  await wait("!!document.activeElement?.dataset.document", "return to document list focus");
  assert.equal(await evaluate("document.querySelector('input[type=search]').value"), liveID);

  await send("Network.setBlockedURLs", { urls: [origin + "/api/kb"] });
  await click(link("實驗比較"));
  await screen("compare");
  await click(link("文件管理"));
  await screen("documents");
  await wait(has(".workspace-status.error", "無法載入"), "documents HTTP fault");
  await send("Network.setBlockedURLs", { urls: [] });
  await click(".workspace-status.error button");
  await wait("!!document.querySelector('[data-document]')", "documents retry recovery");

  await click(link("RAG 聊天"));
  await screen("chat");
  assert.equal(await evaluate("document.querySelector('.composer textarea, .composer input')"), null);
  assert.equal(await evaluate("document.querySelector('[data-action=live-chat]').getAttribute('href')"), "/#/chat");
  await screenshot("chat-empty-desktop-light");
  await select(".composer select", "retry");
  await click(".composer button[type=submit]");
  await wait(has(".draft-block", "未核對草稿"), "chat draft");
  await screenshot("chat-draft-desktop-light");
  await wait(has(".retry-note", "已重試"), "chat retry");
  await wait("!!document.querySelector('[data-citation=\"2\"]')", "chat final");
  assert.equal(await evaluate("document.querySelector('.question p').innerText === document.querySelector('.demo-question').innerText"), true);
  await click('[data-citation="2"]');
  await wait(has(".citation-meta", "部分支持"), "citation signals");
  await screenshot("chat-citation-desktop-light");
  await click(".inspector-views button:nth-child(2)");
  assert.equal(await evaluate("document.querySelectorAll('.retrieval-list li').length"), 2);
  await click(".inspector-views button:nth-child(3)");
  await wait(has(".chat-inspector > p", "瀏覽器抵達"), "execution semantics");
  await click('[data-citation="2"]');
  await click("[data-action=chat-evidence]");
  await screen("evidence");
  await wait("!!document.querySelector('.pdf-hit.exact')", "chat PDF citation highlight");
  await click(".source-buttons button:nth-child(2)");
  await wait("!!document.querySelector('.pdf-hit.approximate')", "approximate PDF highlight");
  await click(".source-buttons button:nth-child(3)");
  await wait(has(".match.none", "無法"), "unmatched PDF chunk");
  await click(".source-buttons button:nth-child(1)");
  await wait("!!document.querySelector('.pdf-hit.exact')", "PDF highlight restored");
  await screenshot("evidence-desktop-light");
  await click("[data-action=return]");
  await screen("chat");
  await wait("document.activeElement?.dataset.action === 'chat-evidence'", "return to citation focus");
  assert(await evaluate(has(".citation-meta", "部分支持")));
  await click(".inspector-toggle");
  assert.equal(await evaluate("document.querySelector('#chat-inspector').hidden"), true);
  await click(".inspector-toggle");

  await select(".composer select", "error");
  await click(".composer button[type=submit]");
  await wait(has(".chat-answer .workspace-status.error", "串流中斷"), "chat error state");
  await screenshot("chat-error-desktop-light");
  await click(".chat-answer .workspace-status.error button");
  await wait(has(".draft-block", "未核對草稿"), "retry after error");
  await click(".composer-controls > button");
  await wait(has(".stage.stopped", "已停止顯示"), "stop displaying");
  assert(await evaluate(has(".chat-answer", "沒有取消契約")));

  await viewport(768, 1024);
  await open("overview","theme=dark");
  const dark = await contrast();
  assert(dark[0] >= 4.5 && dark[1] >= 3, "dark contrast " + dark);
  await screenshot("overview-tablet-dark");
  for (const [name, query] of [["compare","theme=dark"],["documents","kb=demo&theme=dark"],["chat","theme=dark"]]) {
    await open(name,query);
    await geometry(name + " tablet");
  }
  await viewport(390, 844);
  await open("overview","theme=light");
  await screenshot("overview-mobile-light");
  await open("documents","kb=demo&theme=light");
  await wait("!!document.querySelector('[data-document]')", "demo document list");
  await screenshot("documents-mobile-light");
  await open("chat","theme=dark");
  await screenshot("chat-mobile-dark");
  await select(".composer select", "normal");
  await click(".composer button[type=submit]");
  await wait("!!document.querySelector('[data-citation=\"1\"]')", "mobile chat final");
  await click('[data-citation="1"]');
  await wait("document.activeElement === document.querySelector('#chat-inspector h2')", "mobile citation focuses visible inspector");
  await open("evidence","kb=demo&doc=mika-service&page=2&theme=dark");
  await wait("!!document.querySelector('.pdf-hit.exact')", "evidence mobile");
  await screenshot("evidence-mobile-dark");
  await open("compare","theme=dark");
  await click(".chart-details summary");
  await geometry("compare mobile table");
  await open("eval","theme=dark","compare");
  await open("kb/ipas/chunks/" + encodeURIComponent("not-a-chunk"),"", "evidence");
  await wait(has(".workspace-status.error", "無法載入"), "legacy chunk URL");

  await viewport(1440, 900);
  await open("overview");
  await send("Page.reload");
  await wait("document.readyState === 'complete' && document.activeElement === document.body && !!document.querySelector('.skip')", "fresh keyboard state");
  await send("Page.bringToFront");
  for (const [key, code] of [["Tab",9],["Enter",13]]) {
    await send("Input.dispatchKeyEvent", { type: "rawKeyDown", key, code: key, windowsVirtualKeyCode: code });
    await send("Input.dispatchKeyEvent", { type: "keyUp", key, code: key, windowsVirtualKeyCode: code });
    assert.equal(await evaluate("document.activeElement.classList.contains('skip') || document.activeElement.id === 'prototype-main'"), true);
  }
  assert.equal(await evaluate("document.activeElement.id"), "prototype-main");
  assert.deepEqual(errors, []);
  assert(!network.some(request => request.method === "POST" || /^https?:/.test(request.url) && new URL(request.url).origin !== origin));
  const figures = captures.map(name => `<figure><a href="${name}.png"><img src="${name}.png" alt="${name}" loading="lazy"></a><figcaption>${name}</figcaption></figure>`).join("");
  writeFileSync(join(output, "index.html"), `<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Phase 1.6 截圖</title><style>body{margin:32px auto;padding:0 20px;max-width:1500px;font:15px system-ui;color:#152033;background:#f8fafc}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,330px),1fr));gap:20px}figure{margin:0;background:white;border:1px solid #ced5e0;padding:12px}img{width:100%;height:240px;object-fit:contain;object-position:top}figcaption{padding-top:8px}</style><h1>Phase 1.6 藍色工作台實拍</h1><p>點選畫面放大。</p><main>${figures}</main></html>`);
  console.log(captures.length + " screenshots; live document, charts, demo chat, PDF, state, keyboard checks passed.");
  console.log("Text and focus contrast [light, dark]:", light, dark);
} finally {
  client?.socket.close();
  chrome.kill();
  await delay(350);
  const checkedProfile = realpathSync(profile);
  if (dirname(checkedProfile).toLowerCase() === temp.toLowerCase() && basename(checkedProfile).startsWith("ipas-visual-review-")) {
    rmSync(checkedProfile, { recursive: true, force: true, maxRetries: 6, retryDelay: 350 });
  }
}
