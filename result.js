// 結果発表：3位→1位の順に、採点の中身を見せながら発表する。クリック（タップ）で次へ
// 採点データ SCORES は scores.js（発表時刻に公開）。?test を付けると時刻を無視して確認できる
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const AXES = ["アイデア", "完成度", "生成AIの使い方"];
const JUDGES = [["cc", "Claude Code"], ["gpt", "ChatGPT"]];
const test = location.search.includes("test");
const open = test || Date.now() >= RESULT_AT;

if (!open) {
  $("#wait").hidden = false;
  const tick = () => {
    const s = Math.max(0, Math.floor((RESULT_AT - Date.now()) / 1000));
    if (!s) return location.reload();
    const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
    $("#countdown").textContent = `${d}日 ${h}時間 ${String(m).padStart(2, "0")}分 ${String(s % 60).padStart(2, "0")}秒`;
  };
  tick(); setInterval(tick, 1000);
} else if (typeof SCORES === "undefined") {
  $("#wait").hidden = false;
  $("#wait-title").textContent = "集計中です。しばらくしてから開き直してください";
} else start();

function start() {
  $("#show").hidden = false;
  const E = APPS.filter(a => a.battle && SCORES[a.id]);
  const max = Math.max(...E.map(a => a.pts), 0);
  const r1 = x => Math.round(x * 10) / 10;
  // 投票点＝最多の作品を100点とした比例。合計＝Claude Code 30％＋ChatGPT 30％＋投票 40％
  const rows = E.map(a => {
    const s = SCORES[a.id], v = max ? r1(a.pts / max * 100) : 0;
    return { a, s, v, total: r1(.3 * s.cc.total + .3 * s.gpt.total + .4 * v) };
  }).sort((x, y) => y.total - x.total || y.a.votes - x.a.votes);

  // ---- 演出の部品 ----
  let go = null, fast = false;
  const sleep = ms => new Promise(r => setTimeout(r, fast ? 0 : ms));
  const tap = () => new Promise(r => go = r);
  // クリック：待機中なら次へ。演出の途中なら一気に完了させる
  $("#stage-wrap").onclick = () => { if (go) { const g = go; go = null; g(); } else fast = true; };
  const show = (html, hint = "クリックで次へ") => { $("#stage").innerHTML = html; $("#hint").textContent = hint; fast = false; };
  const type = async (el, text) => { el.textContent = ""; for (const c of text) { if (fast) { el.textContent = text; return; } el.textContent += c; await sleep(35); } };
  const count = (el, to) => new Promise(res => {
    const t0 = performance.now(), ms = 1100;
    const step = t => {
      const p = fast ? 1 : Math.min(1, (t - t0) / ms);
      el.textContent = (to * (1 - (1 - p) ** 3)).toFixed(1);
      p < 1 ? requestAnimationFrame(step) : res();
    };
    requestAnimationFrame(step);
  });
  const bar = (label, n) => `<div class="axis"><span>${label}</span><div class="bar"><i data-w="${n}"></i></div><b>${n}</b></div>`;
  const fill = () => requestAnimationFrame(() => document.querySelectorAll(".bar i").forEach(i => i.style.width = i.dataset.w + "%"));
  const thumb = a => a.imgs[0] ? `<img class="rthumb" src="${a.imgs[0]}" alt="">` : a.video ? `<video class="rthumb" src="${a.video}" muted autoplay loop playsinline></video>` : "";

  async function announce(row, rank) {
    const { a, s, v, total } = row;
    show(`<div class="big">第${rank}位</div><p class="mid">発表します……</p>`, "");
    await sleep(1200);
    $("#stage").insertAdjacentHTML("beforeend", `<div class="reveal">${thumb(a)}<h2>${esc(a.title)}</h2><p>${esc(a.by)}</p></div>`);
    $("#hint").textContent = "クリックで次へ";
    await tap();
    for (const [k, name] of JUDGES) {
      const j = s[k];
      show(`<div class="win"><h3>${name}</h3><p class="say"></p></div>
        ${AXES.map((x, i) => bar(x, j.final[i])).join("")}
        <p class="sub">${name}の採点：<b class="num">0.0</b>点（3つの平均）</p>`, "");
      fill();
      await type($(".say"), j.why);
      await count($(".num"), j.total);
      $("#hint").textContent = "クリックで次へ";
      await tap();
    }
    show(`<div class="win"><h3>来場者の投票</h3></div>
      <p class="mid"><b>${a.votes}票</b>（最も多かった作品を100点として換算）</p>
      <p class="sub">投票の点数：<b class="num">0.0</b>点</p>`, "");
    await count($(".num"), v);
    $("#hint").textContent = "クリックで次へ";
    await tap();
    show(`<div class="win"><h3>合計</h3></div>
      <p class="mid">Claude Code ${s.cc.total.toFixed(1)} × 30％ ＋ ChatGPT ${s.gpt.total.toFixed(1)} × 30％ ＋ 投票 ${v.toFixed(1)} × 40％</p>
      <p class="total"><b class="num">0.0</b><small>点</small></p>`, "");
    await count($(".num"), total);
    $("#stage").insertAdjacentHTML("beforeend", `<div class="stamp">第${rank}位</div>`);
    $("#hint").textContent = "クリックで次へ";
    await tap();
  }

  async function main() {
    show(`<div class="big">Degitail Expo<br>結果発表</div><p class="mid">${rows.length}作品の中から、TOP3を発表します</p>`, "クリックではじめる");
    await tap();
    for (const rank of [3, 2, 1]) await announce(rows[rank - 1], rank);
    $("#stage-wrap").hidden = true;
    summary();
  }

  function summary() {
    const f = $("#final");
    const podium = rows.slice(0, 3).map((r, i) => `<a class="card" href="w/${r.a.id}.html"><div class="thumb"${r.a.imgs[0] ? ` style="background-image:url(${r.a.imgs[0]})"` : ""}>${r.a.imgs[0] ? "" : esc(r.a.title)}<span class="count">${i + 1}位 ${r.total.toFixed(1)}点</span></div><div class="body"><h3>${i + 1}位　${esc(r.a.title)}</h3><p>${esc(r.a.short)}</p><div class="tags">${esc(r.a.by)}</div></div></a>`).join("");
    const t1 = rows.map((r, i) => `<tr><td>${i + 1}</td><td><a href="w/${r.a.id}.html">${esc(r.a.title)}</a></td><td>${r.s.cc.total.toFixed(1)}</td><td>${r.s.gpt.total.toFixed(1)}</td><td>${r.a.votes}</td><td>${r.v.toFixed(1)}</td><td><b>${r.total.toFixed(1)}</b></td></tr>`).join("");
    const avg = a => r1(a.reduce((x, y) => x + y) / 3).toFixed(1);
    const t2 = rows.map(r => `<tr><td>${esc(r.a.title)}</td>${JUDGES.map(([k]) => `<td>${r.s[k].final.join(" / ")}</td><td>${avg(r.s[k].first)}→${r.s[k].total.toFixed(1)}</td><td class="why">${esc(r.s[k].why)}</td>`).join("")}</tr>`).join("");
    f.hidden = false;
    f.innerHTML = `<h2>TOP 3</h2><div class="grid">${podium}</div>
      <h2>全作品の結果</h2>
      <p>合計点 ＝ Claude Code × 30％ ＋ ChatGPT × 30％ ＋ 投票の点数 × 40％。同点のときは票数が多い作品が上です。</p>
      <div class="scroll"><table class="rtable"><tr><th>順位</th><th>作品</th><th>Claude Code</th><th>ChatGPT</th><th>票数</th><th>投票の点数</th><th>合計</th></tr>${t1}</table></div>
      <h2>採点の内訳</h2>
      <p>観点は アイデア / 完成度 / 生成AIの使い方（各100点）。「協議前→協議後」は、2人が互いの理由を見せ合う前後の平均点です。</p>
      <div class="scroll"><table class="rtable"><tr><th rowspan="2">作品</th><th colspan="3">Claude Code</th><th colspan="3">ChatGPT</th></tr><tr><th>観点別</th><th>協議前→後</th><th>理由</th><th>観点別</th><th>協議前→後</th><th>理由</th></tr>${t2}</table></div>
      <p><button class="btn" id="again">もう一度見る</button></p>`;
    $("#again").onclick = () => { f.hidden = true; $("#stage-wrap").hidden = false; main(); };
  }
  main();
}
