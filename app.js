"use strict";
const $ = (s, r = document) => r.querySelector(s), view = $("#view");
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem("sti:" + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem("sti:" + k, JSON.stringify(v)); } catch {} } };
const nf = n => Number(n).toLocaleString("en-IN");
const plural = (n, one, many) => `${nf(n)} ${n === 1 ? one : many || one + "s"}`;
const cache = {};
const load = n => cache[n] ||= fetch(`data/${n}.json?v=3`).then(r => { if (!r.ok) throw new Error(n); return r.json(); }).then(d => { if (n === "hymns") d.forEach(r => IX[r[12]] = r); return d; }).catch(e => { delete cache[n]; throw e; });

/* spelling-blind search: Śiva = Shiva = siva, Vṛndāvana = Vrindavan */
const fold = s => String(s).toLowerCase().replace(/ṛ|ṝ/g, "ri").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/chh|ch/g, "c").replace(/sh/g, "s").replace(/aa/g, "a").replace(/ee/g, "i").replace(/oo/g, "u").replace(/w/g, "v").replace(/m(?=[bp])/g, "n").replace(/[^a-z0-9\u0900-\u097f]+/g, " ").trim();
const words = q => fold(q).split(" ").filter(Boolean).map(w => w.length > 4 ? w.replace(/a$/, "") : w);
const match = (hay, ws) => { const j = hay.replace(/ /g, ""); return ws.every(w => hay.includes(w)) || (ws.length > 1 && j.includes(ws.join(""))); };

/* roman (IAST) to Devanagari */
const V = { a: ["अ", ""], "ā": ["आ", "ा"], i: ["इ", "ि"], "ī": ["ई", "ी"], u: ["उ", "ु"], "ū": ["ऊ", "ू"], "ṛ": ["ऋ", "ृ"], "ṝ": ["ॠ", "ॄ"], "ḷ": ["ऌ", "ॢ"], e: ["ए", "े"], ai: ["ऐ", "ै"], o: ["ओ", "ो"], au: ["औ", "ौ"] };
const C = { kh: "ख", gh: "घ", ch: "छ", jh: "झ", "ṭh": "ठ", "ḍh": "ढ", th: "थ", dh: "ध", ph: "फ", bh: "भ", k: "क", g: "ग", "ṅ": "ङ", c: "च", j: "ज", "ñ": "ञ", "ṭ": "ट", "ḍ": "ड", "ṇ": "ण", t: "त", d: "द", n: "न", p: "प", b: "ब", m: "म", y: "य", r: "र", l: "ल", v: "व", "ś": "श", "ṣ": "ष", s: "स", h: "ह" };
const O = { "ṃ": "ं", "ṁ": "ं", "ḥ": "ः", "'": "ऽ", "’": "ऽ", "/": "।" };
function deva(s) {
  s = s.toLowerCase().normalize("NFC").replace(/m̐/g, "ṃ"); let o = "", i = 0, open = false;
  while (i < s.length) {
    const two = s.slice(i, i + 2), one = s[i];
    const v = V[two] ? two : V[one] ? one : null, c = C[two] ? two : C[one] ? one : null;
    if (v) { o += V[v][open ? 1 : 0]; open = false; i += v.length; }
    else if (c) { if (open) o += "्"; o += C[c]; open = true; i += c.length; }
    else { if (open) o += "्"; open = false; o += O[one] ?? (/[0-9]/.test(one) ? String.fromCharCode(0x966 + +one) : one); i++; }
  }
  return (o + (open ? "्" : "")).replace(/।\s*।/g, "॥");
}
const isIast = s => !/[fqwxz]|sh|oo|ee/i.test(s);

const PAGES = [["works", "Main works"], ["hymns", "Hymns"], ["tirthas", "Tirthas"], ["texts", "Texts"], ["separate", "Separate hymns"], ["shankara", "Adi Shankaracharya"], ["uma", "Uma Sahasram"], ["about", "About"]];
$("#nav").innerHTML = PAGES.map(([k, n]) => `<a href="#${k}" data-k="${k}">${n}</a>`).join("");
const petal = (h, w) => `M0-14C${w}-${h * .45} ${w * .8}-${h * .8} 0-${h}C-${w * .8}-${h * .8}-${w}-${h * .45} 0-14Z`;
$("#logo").innerHTML = `<svg viewBox="-50 -50 100 100"><g fill="none" stroke="currentColor" stroke-width="3.5">${[0, 45, 90, 135, 180, 225, 270, 315].map(a => `<path d="M0-10C13-22 12-38 0-46C-12-38-13-22 0-10Z" transform="rotate(${a})"/>`).join("")}</g></svg>`;

const head = (label, title, lede, dv) => `<header class="ph"><p class="label">${label}</p><h1>${title}${dv ? `<span class="dvn" lang="sa">${dv}</span>` : ""}</h1>${lede ? `<p class="lede">${lede}</p>` : ""}</header>`;
const sec = (h, note, body) => `<section class="sec"><header><h2>${h}</h2>${note ? `<p>${note}</p>` : ""}</header><div class="body">${body}</div></section>`;
const out = (u, t) => u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${t}</a>` : "";
const slug = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const ED = { "English translation": "English translation", "Sanskrit (Wikisource)": "Sanskrit, Wikisource", "Sanskrit (GRETIL)": "Sanskrit, GRETIL" };
const TYPE = { "Hymn (stotra / stuti)": "Stotra", "Kavacha / Panjara": "Kavacha", "List of names (sahasranama etc.)": "List of names", "Gita": "Gita", "Mentioned only": "Mentioned only" };
const DEITY = [["Shiva", /shiva|siva|rudra|mahadev|mahesh|bhairav|linga/], ["Krishna", /krishna|krsna|kṛṣṇa|govinda|gopal/], ["Rama", /\brama\b/], ["Vishnu", /vishnu|visnu|narayan|hari\b|varaha|narasi|nrisi|vamana|vasudeva|janardan|purushottam|jagannath|achyut|acyut|madhava|kurma|matsya|hayagriv/], ["Devi", /devi|durga|parvati|kali|lalita|lakshmi|sarasvat|radha|savitri|gayatri|goddess|uma\b|gauri|chandi|tulasi|mother|ambika|tripur|vindhya/], ["Ganesha", /ganesh|ganapati|vinayak|gajanan/], ["Surya", /surya|sun|savitr|aditya|bhaskar/], ["Skanda", /skanda|kartik|kumara|guha/], ["Brahma", /brahma/], ["Rivers and tirthas", /ganga|narmada|reva|yamuna|river|tirtha|godavari/]];
const deities = s => { const f = s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); return DEITY.filter(([, r]) => r.test(f)).map(d => d[0]); };
const chap = c => /^[\d.]+$/.test(c) ? "Chapter " + c.split(".").map(Number).join(".") : c;
const where = r => [r[2], chap(r[3])].filter(Boolean).join(" · ");
const dash = v => v.replace(/^(\d+)–\1$/, "$1");
const verse = v => { v = dash(String(v)); const para = /para/.test(v), n = v.replace(/para\s*/g, ""); return n ? `<div class="v${n.length > 9 ? " long" : ""}"><small>${para ? "Paragraph" : /[–,]/.test(n) ? "Verses" : "Verse"}</small>${esc(n)}</div>` : `<div class="v long"><small>Verses</small>not given</div>`; };
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const hymnTitle = r => { const [, , , , , ty, dy, , nm] = r, k = TYPE[ty]; return nm ? cap(nm) : k === "Mentioned only" ? `Mention of a hymn${dy ? " to " + dy : ""}` : `${k}${dy ? (k === "List of names" ? " of " : k === "Gita" ? ": " : " to ") + dy : ""}`; };
const hasPage = r => r[5] !== "Mentioned only";
const HAS = ["Find the text and its meaning", "Full Sanskrit", "Meaning in English", "Full Sanskrit and meaning"];
function hymnRow(r) {
  const [t, , , , v, ty, dy, sp, nm, note, ed, url, id, , fl] = r, k = TYPE[ty], title = hymnTitle(r);
  return `<li class="row">${verse(v)}<div><h3>${hasPage(r) ? `<a href="#hymn/${id}">${esc(title)}</a>` : esc(title)}</h3><p class="said">${[k, nm && dy, sp].filter(Boolean).map(esc).join(" · ")}</p>${note ? `<p class="note">${esc(note)}</p>` : ""}<p class="meta">${esc(t)}${where(r) ? " · " + esc(where(r)) : ""} · ${out(url, ED[ed])}</p>${hasPage(r) ? `<p class="go"><a href="#hymn/${id}">${HAS[fl]}</a></p>` : ""}</div></li>`;
}
/* a list that shows a part first and more on request */
function paged(el, rows, draw, size = 40, tag = "ol") {
  let n = 0; el.innerHTML = `<${tag} class="rows"></${tag}><p class="more"></p>`; const ul = el.firstChild, m = el.lastChild;
  const step = () => { const from = n; ul.insertAdjacentHTML("beforeend", rows.slice(n, n += size).map(draw).join("")); m.innerHTML = n < rows.length ? `<button class="btn ghost">Show ${Math.min(size, rows.length - n)} more of ${nf(rows.length - n)}</button>` : ""; if (n < rows.length) m.firstChild.onclick = step; if (from) { const a = ul.children[from]?.querySelector("a,summary"); a && a.focus({ preventScroll: true }); } };
  step();
}
const workItem = x => `<details class="work"><summary><h3>${esc(x[2])}</h3><span>${esc(x[3])} · ${esc(x[0])}, ${esc(x[1])}</span></summary><dl>${[["Deity or subject", x[4]], ["Who speaks to whom", x[5]], ["Where it comes in the larger story", x[6]], ["What happens", x[7]]].filter(d => d[1] && d[1] !== "—").map(d => `<div><dt>${d[0]}</dt><dd>${esc(d[1])}</dd></div>`).join("")}${x[8] && x[8] !== "—" ? `<div><dt>Takes a person from → to</dt><dd class="fromto">${esc(x[8])}</dd></div>` : ""}${linksOf(x) ? `<div><dt>The text and its meaning</dt><dd>${linksOf(x)}</dd></div>` : `<div><dt>The text and its meaning</dt><dd>No free text or translation was found for this one.</dd></div>`}<div><dt>How sure</dt><dd>${esc(SURE[x[9]] || x[9])}</dd></div></dl></details>`;
const IX = {}; /* hymn id -> row, filled when the hymns load */
const linksOf = x => { const h = x[10].map(i => IX[i]).filter(Boolean), li = [...h.map(r => `<li><a href="#hymn/${r[12]}">${esc(hymnTitle(r))}</a> <small>${esc([/English/.test(r[10]) ? "from the translation" : "from the Sanskrit", chap(r[3]), r[4] && "verses " + dash(r[4])].filter(Boolean).join(" · "))}</small></li>`), ...x[11].map(([t, u]) => `<li>${out(u, esc(t))} <small>${/wisdomlib|sacred-texts/.test(u) ? "English" : "Sanskrit"}, ${esc(new URL(u).hostname.replace("www.", ""))}</small></li>`)]; return li.length ? `<ul class="links">${li.join("")}</ul>` : ""; };
const SURE = { "Read in the text": "The hymn or story was found in the text at this place.", "Chapter title matches": "The chapter title confirms the place. The story here is a summary from general knowledge.", "Separate text names this Purana": "It circulates on its own, and its closing line names this Purana. It was not found inside the copy of the Purana used here.", "Text found, names no Purana": "The full text was found on its own. It does not say which Purana it belongs to; the one shown is what tradition says.", "Traditional attribution only": "Tradition names this Purana, but it was not found among the chapters used here." };
const placeItem = (p, n) => `<li><a href="#tirtha/${p[1]}"><span><b>${esc(p[0])}</b>${p[5] ? `<small>${esc(p[5])}</small>` : ""}</span><span class="n">${plural(n ?? p[3], "verse")}</span></a></li>`;
const sepItem = r => `<li class="row"><div class="v long"><small>${esc(r[1].split(" /")[0])}</small>${r[3] ? plural(+r[3], "verse") : ""}</div><div><h3>${esc(r[0])}</h3><p class="said">${r[2] === "(names no Purana)" ? "Its closing line names no source" : "Its closing line names the " + esc(r[2])}${r[4] !== "Not found" ? ` · Found in ${esc(r[4])}` : ""}</p>${r[5] ? `<p class="meta"><i>${esc(r[5])}</i></p>` : ""}<p class="meta">${out(r[6], "Read the hymn")}</p></div></li>`;
const deb = (f, t = 160) => { let h; return (...a) => { clearTimeout(h); h = setTimeout(() => f(...a), t); }; };
const opts = (a, all) => `<option value="">${all}</option>` + a.map(x => `<option>${esc(x)}</option>`).join("");
const searchForm = q => `<form class="search" role="search"><label><span class="sr-only">Search the index</span><input type="search" name="q" value="${esc(q || "")}" placeholder="A hymn, a deity or a place" autocomplete="off" spellcheck="false"></label><button class="btn">Search</button></form>`;
const wireSearch = () => { const f = $(".search"); f.onsubmit = e => { e.preventDefault(); const q = f.q.value.trim(); if (q) location.hash = "search/" + encodeURIComponent(q); }; };

const R = {
  async home() {
    const [T, H, P, M] = await Promise.all(["texts", "hymns", "places", "main"].map(load)); const rows = T.reduce((a, t) => a + t.t, 0), found = H.filter(h => h[5] !== "Mentioned only").length;
    const L = T.filter(t => t.h).sort((a, b) => b.h - a.h), mx = Math.sqrt(L[0].h), N = L.length, half = Math.ceil(N / 2), ring = [], arc = a => { const o = []; a.forEach((t, i) => i % 2 ? o.push(t) : o.unshift(t)); return o; }, big = arc(L.slice(0, half)), small = arc(L.slice(half)); for (let i = 0; i < half; i++) { ring.push(big[i]); if (small[i]) ring.push(small[i]); } const top = ring.indexOf(L[0]);
    const lotus = `<svg class="lotus" viewBox="-240 -240 480 480" role="group" aria-label="The texts, by number of hymns"><circle r="236" fill="none" stroke-dasharray="1 5"/>${ring.map((t, i) => `<a href="#text/${t.s}" aria-label="${esc(t.n)}: ${plural(t.h, "hymn passage")}" data-n="${esc(t.n)}" data-h="${t.h}"><path d="${petal(112 + 116 * Math.sqrt(t.h) / mx, i % 2 ? 13 : 20)}" transform="rotate(${((i - top) * 360 / N).toFixed(2)})"><title>${esc(t.n)}: ${plural(t.h, "hymn passage")}</title></path></a>`).join("")}<circle r="66"/><text y="-9" font-size="21" id="ln">${N} texts</text><text y="15" class="lm" id="lm">${nf(found)} PASSAGES</text></svg>`;
    view.innerHTML = `<section class="hero"><div><p class="label">Purana · Mahabharata · Ramayana</p><h1>Stotra <em>and Tirtha</em></h1><p class="lede">Where each hymn, kavacha, sahasranama, gita and holy place is found in the old texts, down to the verse.</p>${searchForm()}<p class="try">Try<a href="#search/Narayana%20Kavacha">Narayana Kavacha</a><a href="#search/Vindhyachal">Vindhyachal</a><a href="#search/Gajendra">Gajendra</a></p></div><figure>${lotus}<figcaption class="label">Each petal is a text · a longer petal holds more hymns</figcaption></figure></section>
<section class="contents"><ol>${[["works", "Main works", `${M.length} hymns and gitas, each with its story and where it takes a person from and to.`], ["hymns", "Hymns", `${nf(H.length)} passages inside the chapters, with their verses.`], ["tirthas", "Tirthas", `${nf(P.length)} holy places and every verse found that names them.`], ["texts", "Texts", `The ${T.length} texts, chapter by chapter.`], ["separate", "Separate hymns", "Hymns that circulate on their own, and the source each one names."], ["shankara", "Adi Shankaracharya", "His works, and how certain his authorship is."], ["uma", "Uma Sahasram", "The 40 sections of Ganapati Muni's thousand verses."], ["about", "About", "How it was made, and what can be wrong."]].map(x => `<li><a href="#${x[0]}">${x[1]}</a><p>${x[2]}</p></li>`).join("")}</ol></section>`;
    wireSearch(); const ln = $("#ln"), lm = $("#lm"), put = (a, b) => { ln.textContent = a; ln.setAttribute("font-size", a.length > 14 ? 13 : a.length > 11 ? 16 : 21); lm.textContent = b; };
    view.querySelectorAll(".lotus a").forEach(a => { a.onmouseenter = a.onfocus = () => put(a.dataset.n.replace(/ Purana$/, ""), a.dataset.h + " HYMNS"); a.onmouseleave = a.onblur = () => put(`${N} texts`, `${nf(found)} PASSAGES`); });
  },
  async works() {
    const [M] = await Promise.all([load("main"), load("hymns")]), ty = [...new Set(M.map(x => x[3].split(" /")[0].trim()))].sort(), tx = [...new Set(M.map(x => x[0]))].sort();
    view.innerHTML = head("Main works", "Main works", "Each with its place in the larger story, what happens, and where it takes a person from and to. Open one to read.") + `<div class="find two"><label><span class="label">Find</span><input id="f" type="search" placeholder="Name, deity or story"></label><label><span class="label">Type</span><select id="ty">${opts(ty, "All types")}</select></label><label><span class="label">Text</span><select id="tx">${opts(tx, "All texts")}</select></label></div><p class="count" role="status"></p><div id="l"></div>`;
    const K = M.map(x => fold(x.slice(0, 10).join(" "))), go = () => { const w = words($("#f").value), a = M.filter((x, i) => match(K[i], w) && (!$("#ty").value || x[3].startsWith($("#ty").value)) && (!$("#tx").value || x[0] === $("#tx").value)); $(".count").textContent = plural(a.length, "work"); paged($("#l"), a, x => `<li>${workItem(x)}</li>`, 60); };
    $("#f").oninput = deb(go); $("#ty").onchange = $("#tx").onchange = go; go();
  },
  async hymns() {
    const H = await load("hymns"), tx = [...new Set(H.map(x => x[1]))].sort();
    view.innerHTML = head("Hymns", "Hymns", "Passages found inside the chapters, each read by an AI reader. Open one for its Sanskrit text and a link to its meaning in English. The same hymn appears more than once when it is in both a translation and a Sanskrit edition.") + `<div class="find"><label><span class="label">Find</span><input id="f" type="search" placeholder="Name, deity, speaker or chapter"></label><label><span class="label">Type</span><select id="ty">${opts(Object.values(TYPE).slice(0, 4), "All types")}</select></label><label><span class="label">Deity</span><select id="dy">${opts(DEITY.map(d => d[0]), "All deities")}</select></label><label><span class="label">Text</span><select id="tx">${opts(tx, "All texts")}</select></label></div><label class="check"><input type="checkbox" id="ex"> Only those with a full explanation</label><label class="check"><input type="checkbox" id="mo"> Also show places where a hymn is only mentioned</label><p class="count" role="status"></p><div id="l"></div>`;
    const K = H.map(x => fold(x.slice(0, 10).join(" "))), D = H.map(x => deities(x[6]));
    const go = () => { const w = words($("#f").value), ty = $("#ty").value, dy = $("#dy").value, t = $("#tx").value, mo = $("#mo").checked, ex = $("#ex").checked; const a = H.filter((x, i) => (!ex || x[13]) && (mo || x[5] !== "Mentioned only") && (!ty || TYPE[x[5]] === ty) && (!dy || D[i].includes(dy)) && (!t || x[1] === t) && match(K[i], w)); $(".count").textContent = plural(a.length, "passage"); if (a.length) paged($("#l"), a, hymnRow); else $("#l").innerHTML = `<p class="empty">Nothing matches. Try fewer words, or clear a filter.</p>`; };
    $("#f").oninput = deb(go); ["ty", "dy", "tx", "mo", "ex"].forEach(i => $("#" + i).onchange = go); go();
  },
  async hymn(id) {
    const [H, T] = await Promise.all([load("hymns"), load("texts")]), r = IX[id]; if (!r || !hasPage(r)) return R.none();
    const d = (await load("hymns/" + r[15]))[id], [t, par, , , v, ty, dy, sp, , note, ed, url, , full] = r, tx = T.find(x => x.n === par), title = hymnTitle(r), nm = title.length < 60 && r[8] && isIast(title) && /[āīūṛṅñṭḍṇśṣṃḥ]/.test(title) ? deva(title) : "", vs = v ? "verses " + dash(v) : "";
    const facts = [["Type", TYPE[ty]], ["To", dy], ["Who speaks to whom", sp], ["Text", t], ["Place", where(r)], [/para/.test(v) ? "Paragraphs" : "Verses", dash(v).replace(/para\s*/g, "") || "not given"]].filter(x => x[1]);
    const src = /English/.test(ed), num = src ? "" : " Verse numbers can differ between the Sanskrit and the translation.";
    const mean = d.e ? `<p><a class="btn as" href="${esc(d.e[0])}" target="_blank" rel="noopener">Read the meaning in English</a></p><p class="meta">Opens the translated chapter${d.e[1] ? `, “${esc(d.e[1])}”,` : ""} at wisdomlib.org.${vs && src ? ` Look for ${esc(vs)}.` : ""}${num}</p>`
      : d.o ? `<p><a class="btn as" href="${esc(d.o[0])}" target="_blank" rel="noopener">Read the meaning in English</a></p><p class="meta">Opens a scanned book at archive.org: ${esc(d.o[2])}. Chapter ${d.o[1]} begins ${d.o[3] ? "a few pages after" : "on or near"} the page that opens. Its chapter and verse numbers can differ from the Sanskrit.</p>`
      : d.b ? `<p>${out(d.b, `Open the English translation of the ${esc(par)}`)}</p><p class="meta">The exact chapter could not be matched, because the two editions number their chapters differently.</p>`
      : `<p>No free English translation of this part of the ${esc(par)} was found.</p>`;
    const sk = d.s ? `<div class="full" lang="sa">${d.s.map(x => `<div class="fv"><small>${x[0]}</small><div><p class="dvn">${esc(d.w ? x[1].replace(/।\s*।/g, "॥") : deva(x[1])).replace(/([।॥])\s*/g, "$1<br>").replace(/(<br>\s*)+$/, "")}</p><p class="rom pair">${esc(d.w ? x[2].replace(/।\s*।/g, "॥") : x[1]).replace(/\s*(\/\/?|\|\|?|[।॥])\s*/g, " $1<br>").replace(/(<br>\s*)+$/, "")}</p></div></div>`).join("")}</div>${d.q ? `<p class="meta">Some verses in this range are missing or numbered differently in this edition.</p>` : ""}<p class="meta">Text from ${d.w ? `<a href="https://sa.wikisource.org/" target="_blank" rel="noopener">Sanskrit Wikisource</a> (CC BY-SA)` : `<a href="https://gretil.sub.uni-goettingen.de/" target="_blank" rel="noopener">GRETIL</a> (CC BY-NC-SA)`}; the ${d.w ? "roman" : "Devanagari"} is made by a program.${d.l ? ` ${out(d.l, "The whole chapter in Sanskrit")} is at wisdomlib.org.` : !src ? ` ${out(url, "Open the source")}.` : ""}</p>`
      : d.l ? `<p>${out(d.l, "Read the full Sanskrit text")}</p><p class="meta">Opens the chapter at wisdomlib.org.${vs ? ` The hymn is about ${esc(vs)}; numbers can differ by a few.` : ""}</p>` : !src ? `<p>${out(url, "Read the full Sanskrit text")}</p><p class="meta">Opens the chapter at the source.</p>` : `<p>No Sanskrit text of this chapter could be matched.</p>`;
    view.innerHTML = head(tx ? `<a href="#text/${tx.s}">${esc(par)}</a>` : esc(par), esc(title), "", nm)
      + sec("What it is", full ? "" : note ? "A short note only. The full explanation is still to be written." : "", (full ? `<div class="prose">${note.split("\n").map(x => `<p>${esc(x)}</p>`).join("")}</div>` : note ? `<p>${esc(cap(note))}</p>` : `<p>The explanation of this one is still to be written.</p>`) + `<dl class="facts">${facts.map(f => `<div><dt>${f[0]}</dt><dd>${esc(f[1])}</dd></div>`).join("")}</dl>`)
      + sec("Meaning", "", mean) + sec("Full text", d.s ? plural(d.s.length, "verse") : "", sk)
      + (d.t ? sec("The same hymn", "In the other edition", `<ul class="links">${d.t.map(i => IX[i]).filter(Boolean).map(x => `<li><a href="#hymn/${x[12]}">${esc(hymnTitle(x))}</a> <small>${esc([ED[x[10]], chap(x[3]), x[4] && "verses " + dash(x[4])].filter(Boolean).join(" · "))}</small></li>`).join("")}</ul>`) : "");
  },
  async tirthas() {
    const P = await load("places"), K = P.map(p => fold(p[0] + " " + p[5])), letters = [...new Set(P.map(p => fold(p[0])[0]))].filter(x => /[a-z]/.test(x)).sort(); let L = "";
    view.innerHTML = head("Tirthas", "Tirthas", "Holy places, and the verses that name them. Found by a search for each name, so a few entries are a person or an ordinary word with the same name.") + `<div class="find two"><label><span class="label">Find a place</span><input id="f" type="search" placeholder="Old or modern name"></label><label><span class="label">Order</span><select id="o"><option value="n">Most often named</option><option value="a">A to Z</option></select></label><label class="check"><input type="checkbox" id="s"> Seats of the Goddess</label></div><div class="az" role="group" aria-label="First letter">${letters.map(x => `<button type="button" aria-pressed="false">${x.toUpperCase()}</button>`).join("")}</div><p class="count" role="status"></p><div id="l"></div>`;
    const go = () => { const w = words($("#f").value); let a = P.filter((p, i) => (!L || fold(p[0])[0] === L) && (!$("#s").checked || p[6]) && match(K[i], w)); if ($("#o").value === "n") a = [...a].sort((x, y) => y[3] - x[3]); $(".count").textContent = plural(a.length, "place"); if (a.length) { paged($("#l"), a, p => placeItem(p), 90, "ul"); $("#l ul").className = "plist"; } else $("#l").innerHTML = `<p class="empty">No place by that name. Try another spelling, or its modern name.</p>`; };
    view.querySelectorAll(".az button").forEach(b => b.onclick = () => { const x = b.textContent.toLowerCase(); L = L === x ? "" : x; view.querySelectorAll(".az button").forEach(c => c.setAttribute("aria-pressed", c.textContent.toLowerCase() === L)); go(); });
    $("#f").oninput = deb(go); $("#o").onchange = $("#s").onchange = go; go();
  },
  async tirtha(id, only) {
    const [P, T] = await Promise.all([load("places"), load("texts")]), p = P.find(x => x[1] === id); if (!p) return R.none();
    const d = (await load("places/" + p[2]))[id], mx = p[7][0][1], nm = p[0], dv = isIast(nm) ? deva(nm) : "";
    const sel = only && T.find(t => t.s === only); let rows = d.r; const par = n => T.filter(t => n.startsWith(t.n)).sort((a, b) => b.n.length - a.n.length)[0]?.n || n; if (sel) rows = rows.filter(r => par(r[0]) === sel.n);
    view.innerHTML = head(`<a href="#tirthas">Tirthas</a>`, esc(nm), p[5] ? esc(p[5]) : "", dv) + (p[6] ? sec("Seat of the Goddess", "Chapters that list her seats", `<p>Named in ${esc(p[6].split("; ").join(", "))}.</p>`) : "") + sec("In the texts", `${plural(p[3], "verse")}. Choose a text to see only its verses.`, `<ul class="bars">${p[7].map(([t, n]) => `<li><a href="#tirtha/${id}/${T[t].s}"><span>${esc(T[t].n)}</span><i style="width:${Math.max(1, 100 * n / mx)}%"></i><span class="n">${nf(n)}</span></a></li>`).join("")}</ul>`) + sec(sel ? esc(sel.n) : "The verses", sel ? `<a href="#tirtha/${id}">Show all texts</a>` : "Sanskrit lines are quoted; translations are linked.", `<div id="l"></div>`) + (d.c.length ? sec("Kane's references", "The verses P. V. Kane cites in his list of tirthas, in his own editions", `<div class="scroll"><table><thead><tr><th>Text</th><th>Reference</th></tr></thead><tbody>${d.c.map(c => `<tr><td>${esc(c[0])}</td><td>${esc(c[1])}</td></tr>`).join("")}</tbody></table></div>`) : "");
    const E = ["English translation", "Sanskrit, Wikisource", "Sanskrit, GRETIL"];
    paged($("#l"), rows, r => `<li class="row">${verse(r[3])}<div><h3>${esc(r[0])}</h3><p class="meta">${esc([r[1], chap(r[2])].filter(Boolean).join(" · "))} · ${out(r[8], E[r[7]])}</p>${r[6] ? `<div class="sk" lang="sa"><span class="dvn">${esc(deva(r[6].replace(/:[np] ?\d*/g, "")))}</span><span class="rom pair">${esc(r[6])}</span></div>` : ""}</div></li>`);
    if (only) setTimeout(() => $("#l").closest(".sec").scrollIntoView(), 0);
  },
  async texts() {
    const T = await load("texts");
    view.innerHTML = head("Texts", "Texts", "The Puranas and epics searched for this index.") + `<div class="scroll"><table><thead><tr><th>Text</th><th>Chapters</th><th>Hymn passages</th><th>Verses naming a tirtha</th></tr></thead><tbody>${T.map(t => `<tr><td><a href="#text/${t.s}">${esc(t.n)}</a></td><td>${t.c ? nf(t.c) : "35"}</td><td>${nf(t.h)}</td><td>${nf(t.t)}</td></tr>`).join("")}</tbody></table></div>`;
  },
  async text(id, tab) {
    const [T, H, P, M] = await Promise.all(["texts", "hymns", "places", "main"].map(load)), i = T.findIndex(t => t.s === id), t = T[i]; if (!t) return R.none();
    const tabs = [["hymns", "Hymns"], ["tirthas", "Tirthas"], t.w && ["works", "Main works"], t.c && ["chapters", "Chapters"]].filter(Boolean); tab = tabs.some(x => x[0] === tab) ? tab : "hymns";
    view.innerHTML = head(`<a href="#texts">Texts</a>`, esc(t.n), `${plural(t.h, "hymn passage")}, and ${plural(t.t, "verse")} naming a tirtha.`) + `<nav class="tabs" aria-label="${esc(t.n)}">${tabs.map(x => `<a href="#text/${id}/${x[0]}"${x[0] === tab ? ' aria-current="page"' : ""}>${x[1]}</a>`).join("")}</nav><div id="l"></div>`; const l = $("#l");
    if (tab === "hymns") paged(l, H.filter(h => h[1] === t.n).sort((a, b) => (a[5] === "Mentioned only") - (b[5] === "Mentioned only")), hymnRow);
    if (tab === "tirthas") { const a = P.map(p => [p, (p[7].find(x => x[0] === i) || [])[1]]).filter(x => x[1]).sort((x, y) => y[1] - x[1]); paged(l, a, ([p, n]) => placeItem(p, n).replace(`#tirtha/${p[1]}`, `#tirtha/${p[1]}/${id}`), 90, "ul"); $("ul", l).className = "plist"; }
    if (tab === "works") paged(l, M.filter(x => x[0].includes(t.n)), x => `<li>${workItem(x)}</li>`, 60);
    if (tab === "chapters") { const c = await load("chapters/" + id); paged(l, c, r => `<li class="row"><div class="v long">${esc(r[2] || "")}</div><div><h3>${out(r[6], esc(r[3]))}</h3><p class="meta">${esc([r[0], r[1], r[5] ? "Tirtha chapter" : ""].filter(Boolean).join(" · "))}</p>${r[4].length ? `<ul class="links">${r[4].map(i => IX[i]).map(x => `<li><a href="#hymn/${x[12]}">${esc(hymnTitle(x))}</a>${x[4] ? ` <small>${/para/.test(x[4]) ? esc(x[4]) : "verses " + esc(dash(x[4]))}</small>` : ""}</li>`).join("")}</ul>` : ""}</div></li>`, 60); }
  },
  async separate() {
    const S = await load("separate"), src = [...new Set(S.map(x => x[2]))].sort(), K = S.map(x => fold(x.slice(0, 6).join(" ")));
    view.innerHTML = head("Separate hymns", "Separate hymns", "These circulate on their own. Most say in their closing line which Purana, epic or Tantra they belong to; many are not in the printed Purana.") + `<div class="find two"><label><span class="label">Find</span><input id="f" type="search" placeholder="Name of the hymn"></label><label><span class="label">Source it names</span><select id="tx">${opts(src, "All sources")}</select></label></div><p class="count" role="status"></p><div id="l"></div>`;
    const go = () => { const w = words($("#f").value), a = S.filter((x, i) => match(K[i], w) && (!$("#tx").value || x[2] === $("#tx").value)); $(".count").textContent = plural(a.length, "hymn"); paged($("#l"), a, sepItem); }; $("#f").oninput = deb(go); $("#tx").onchange = go; go();
  },
  async shankara() {
    const S = await load("shankara"), g = [...new Set(S.map(x => x[1]))];
    view.innerHTML = head("Adi Shankaracharya", "Adi Shankaracharya", "Works given to him by tradition, with how certain his authorship is.") + g.map(k => sec(esc(k), "", `<ol class="rows">${S.filter(x => x[1] === k).map(x => `<li class="row"><div class="v long"><small>${/\d/.test(x[2]) ? "Verses" : "Form"}</small>${esc(x[2])}</div><div><h3>${esc(x[0])}</h3><p class="said">${esc(x[4])}</p><p class="meta">${esc(x[3])} · Authorship: ${esc(x[5].toLowerCase())}</p>${x[6].length ? `<p class="go">${x[6].map(([t, u]) => out(u, esc(t))).join("")}</p>` : `<p class="meta">No free text or translation was found at the sites used.</p>`}</div></li>`).join("")}</ol>`)).join("");
  },
  async uma() {
    const U = await load("uma"), H = [...new Set(U.map(x => x[0]))];
    view.innerHTML = head("Uma Sahasram", "Uma Sahasram", "A thousand verses on Uma by Kavyakantha Ganapati Muni: ten hundreds, each of four sections of twenty-five verses.") + `<p class="btns"><a class="btn as" href="https://archive.org/details/umA1000" target="_blank" rel="noopener">Read the verses with their meaning in English</a></p><p class="meta mb">A scanned book at archive.org. Find a section by its hundred and number.</p>` + H.map(h => sec(`Hundred ${esc(h)}`, "", `<ol class="rows">${U.filter(x => x[0] === h).map(x => `<li class="row"><div class="v"><small>Section</small>${esc(x[1])}</div><div><h3>${esc(x[2])}</h3><p class="said">${esc(x[3])}</p><p class="meta">Metre: ${esc(x[4])}</p></div></li>`).join("")}</ol>`)).join("");
  },
  async about() {
    const [H, P, T] = await Promise.all(["hymns", "places", "texts"].map(load)), rows = P.reduce((a, p) => a + p[4], 0);
    const p = (...a) => `<div class="prose">${a.map(x => `<p>${x}</p>`).join("")}</div>`;
    view.innerHTML = head("About", "How it was made", "A program searched the full texts, not only their chapter titles. What it found was then checked, but not all in the same way.") +
      sec("Hymns", "", p(`${nf(H.length)} passages. A program picked them out of the texts and an AI reader checked each one. The reader saw the start and end of long passages, so the first or last verse can be off.`, `Every hymn, gita, armour and list of names here, ${nf(H.filter(x => x[13]).length)} in all, has its own explanation, written by an AI from the text of the passage. The other ${nf(H.filter(x => !x[13]).length)} entries are places where a text only mentions a hymn; they have a short note or none.`, "Left out: strings of ritual syllables, destructive spells, formulas for animal sacrifice, single short bows or pleas inside a conversation, and praise of human kings.")) +
      sec("Text and meaning", "", p("The Sanskrit text is shown in full where a free edition could be matched. The meaning is linked, not copied, because the modern translations are under copyright. For the Brahmavaivarta and Matsya Puranas the link opens a scanned translation from 1916 to 1922.", "No free English translation was found for the Bhavishya, Ganesha, Kalika, Kurma, Vamana, Varaha, Vayu and Vishnudharmottara Puranas, nor for the Ganesha section and the first nineteen chapters of the Krishna section of the Brahmavaivarta.")) +
      sec("Tirthas", "", p(`${nf(rows)} entries for ${nf(P.length)} places. They come from a search for each name and were not read one by one. In a check of 60 taken at random, 3 were wrong and 4 could not be judged from the verse.`, "Wrong entries are mostly names that are also a person or an ordinary word. Names that usually belong to a person, such as Krishna or Sita, are listed only where the text adds a word such as tirtha or kshetra, so some real places are missing.", "Modern locations are given for the best-known places, from general knowledge.")) +
      sec("Main works", "", p("Each entry says how its place was confirmed. Where only the chapter title was matched, the story is a summary from general knowledge.")) +
      sec("Not covered", "", p("The Mudgala, Saura and Samba Puranas: no usable text was found on the sites used. The Brihaddharma Purana is an abridged translation.")) +
      sec("Sources", "", p(`English translations at <a href="https://www.wisdomlib.org/" target="_blank" rel="noopener">wisdomlib.org</a>, which are linked and not quoted; Sanskrit texts from <a href="https://sa.wikisource.org/" target="_blank" rel="noopener">Sanskrit Wikisource</a> and <a href="https://gretil.sub.uni-goettingen.de/" target="_blank" rel="noopener">GRETIL</a>, including the critical edition of the Mahabharata; names and closing lines of separate hymns from <a href="https://stotranidhi.com/" target="_blank" rel="noopener">stotranidhi.com</a>; the list of tirthas in P. V. Kane's History of Dharmasastra, vol. IV; the list of Shankara's works at advaita-vedanta.org; Uma Sahasram, ed. Jayanthi Manohar.`, "Chapter and verse numbers differ between editions. The numbers here follow the edition behind each link."));
  },
  async search(q) {
    q = q || ""; const [M, H, P, S, T] = await Promise.all(["main", "hymns", "places", "separate", "texts"].map(load)), w = words(q);
    const pick = (a, key) => w.length ? a.filter(x => match(fold(key(x)), w)) : [];
    const m = pick(M, x => x.slice(0, 6).join(" ") + " " + x[7]), p = pick(P, x => x[0] + " " + x[5]).sort((a, b) => b[3] - a[3]), h = pick(H, x => x.slice(0, 10).join(" ")).sort((a, b) => (a[5] === "Mentioned only") - (b[5] === "Mentioned only")), s = pick(S, x => x.slice(0, 3).join(" ")), t = pick(T, x => x.n), any = m.length + p.length + h.length + s.length + t.length;
    view.innerHTML = `<header class="ph"><p class="label">Search</p><h1 class="sr-only">Search: ${esc(q)}</h1>${searchForm(q)}</header>` + (any ? "" : `<p class="empty">Nothing found for “${esc(q)}”. Try one word, or another spelling. Marks such as ś or ā are not needed.</p>`) + [[t, "Texts", "t"], [m, "Main works", "m"], [p, "Tirthas", "p"], [h, "Hymns, by verse", "h"], [s, "Separate hymns", "s"]].filter(x => x[0].length).map(([a, n, k]) => sec(n, plural(a.length, "result"), `<div id="r-${k}"></div>`)).join("");
    wireSearch();
    if (t.length) paged($("#r-t"), t, x => `<li class="row"><div class="v long">${plural(x.h, "hymn")}</div><h3><a href="#text/${x.s}">${esc(x.n)}</a></h3></li>`);
    if (m.length) paged($("#r-m"), m, x => `<li>${workItem(x)}</li>`, 12); if (p.length) { paged($("#r-p"), p, x => placeItem(x), 24, "ul"); $("#r-p ul").className = "plist"; } if (h.length) paged($("#r-h"), h, hymnRow, 15); if (s.length) paged($("#r-s"), s, sepItem, 10);
  },
  none() { view.innerHTML = head("Not found", "There is no such page", `<a href="#home">Go to the start</a>`); }
};
let turn = 0;
async function route() {
  const [k, a, b] = (location.hash.slice(1) || "home").split("/"), me = ++turn; if (k === "view") return;
  const nav = { tirtha: "tirthas", text: "texts", hymn: "hymns" }[k] || k; document.querySelectorAll("#nav a").forEach(x => x.dataset.k === nav ? x.setAttribute("aria-current", "page") : x.removeAttribute("aria-current")); $("#navt").checked = false;
  let q = a; try { q = a && decodeURIComponent(a); } catch {}
  try { await (Object.hasOwn(R, k) ? R[k] : R.none)(q, b); } catch (e) { console.error(e); if (me === turn) view.innerHTML = head("Could not load", "This page did not load", "Check your connection, then reload the page."); }
  if (me !== turn) return route();
  document.title = (k === "home" ? "" : (($("h1")?.firstChild?.textContent || "") + " · ")) + "Stotra and Tirtha"; if (!(k === "tirtha" && b)) scrollTo(0, 0);
}
addEventListener("hashchange", route);
const root = document.documentElement, TH = ["light", "dim", "dark"], NAMES = { light: "Light", dim: "Dim", dark: "Dark" }, cur = () => root.dataset.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
const showT = () => { $("#theme").textContent = NAMES[cur()]; $("#theme").setAttribute("aria-label", `Theme: ${NAMES[cur()]}. Change it`); }; $("#theme").onclick = () => { const n = TH[(TH.indexOf(cur()) + 1) % 3]; root.dataset.theme = n; store.set("theme", n); showT(); }; showT();
const SC = ["both", "deva", "roman"], SN = { both: "अ+A", deva: "अ", roman: "A" }, SL = { both: "Devanagari and Roman", deva: "Devanagari", roman: "Roman" }; const showS = () => { const s = root.dataset.script || "both"; $("#scriptbtn").textContent = SN[s]; $("#scriptbtn").title = `Sanskrit script: ${SL[s]}`; $("#scriptbtn").setAttribute("aria-label", `Sanskrit script: ${SL[s]}. Change it`); }; $("#scriptbtn").onclick = () => { const n = SC[(SC.indexOf(root.dataset.script || "both") + 1) % 3]; root.dataset.script = n; store.set("script", n); showS(); }; showS();
const inv = document.querySelectorAll(".inv-rot p"); let ii = 0; if (!matchMedia("(prefers-reduced-motion: reduce)").matches) setInterval(() => { inv[ii].classList.remove("on"); ii = (ii + 1) % inv.length; inv[ii].classList.add("on"); }, 6000);
$("#jump-top").onclick = () => scrollTo({ top: 0, behavior: "smooth" }); addEventListener("scroll", () => { $("#jump-top").hidden = scrollY < 700; }, { passive: true });
route();
