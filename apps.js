// 応募フォームの URL（フォームを作ったら差し替える）。作品データ APPS は data.js（build.py が生成）
const APPLY_URL = "https://docs.google.com/forms/d/e/1FAIpQLScEji_qMJN-BxBYaiNHoy4ybokrVzFev1Lb0x0jSaS6IVyVNw/viewform";

// 結果発表の日時。変えるのはここだけ（トップとルールの表示が変わる）
const RESULT_AT = new Date("2026-12-01T20:00:00+09:00");
document.querySelectorAll(".result-at").forEach(e => e.textContent = RESULT_AT.toLocaleString("ja-JP", { timeZone:"Asia/Tokyo", month:"long", day:"numeric", weekday:"short", hour:"2-digit", minute:"2-digit" }));

document.querySelectorAll(".apply").forEach(a => a.href = APPLY_URL);

// rank を渡すと順位を表示する。投票バトル参加作品はサムネ右上に票数
function render(list, rank) {
  list.forEach((a, i) => {
    const card = document.createElement("a");
    card.className = "card";
    card.href = `w/${a.id}.html`;
    card.innerHTML = `<div class="thumb"></div><div class="body"><h3></h3><p></p><div class="tags"></div></div>`;
    const t = card.querySelector(".thumb");
    const img = a.imgs[0] || (a.yt && `https://i.ytimg.com/vi/${a.yt}/hqdefault.jpg`);
    if (img) t.style.backgroundImage = `url(${img})`;
    else t.textContent = a.title;
    if (a.video) {
      // 動画はサムネとして常に再生（画面外では止めて軽くする）
      const v = Object.assign(document.createElement("video"), { src:a.video, muted:true, autoplay:true, loop:true, playsInline:true });
      t.append(v);
      new IntersectionObserver(([e]) => e.isIntersecting ? v.play() : v.pause()).observe(card);
    }
    if (isWeb(a)) { card.dataset.web = 1; t.insertAdjacentHTML("beforeend", `<span class="web">ブラウザで開ける</span>`); }
    if (a.battle) card.dataset.battle = 1;
    if (isNew(a)) t.insertAdjacentHTML("beforeend", `<span class="new">NEW</span>`);
    if (a.battle) t.insertAdjacentHTML("beforeend", `<span class="count" data-n="${a.votes}">${a.votes}票</span>`);
    card.querySelector("h3").textContent = (rank ? `${i + 1}位　` : "") + a.title;
    card.querySelector("p").textContent = a.short;
    card.querySelector(".tags").textContent = a.by + (rank ? ` ／ ${a.votes}票` : "");
    document.getElementById("grid").append(card);
  });
}

// リンクがあり、アプリストアではない＝インストールなしで開ける
const isWeb = a => a.url && !/apps\.apple\.com|play\.google\.com/.test(a.url);

// 掲載（フォーム送信）から3日以内か。start は「2026/11/03 7:07:45」形式の日本時間
function isNew(a) {
  const [y, mo, d, h, mi, se] = a.start.split(/\D+/).map(Number);
  return Date.now() - (Date.UTC(y, mo - 1, d, h, mi, se) - 9 * 36e5) < 3 * 864e5;
}
