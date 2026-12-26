(function () {
	const $ = (s, r = document) => r.querySelector(s);
	const $$ = (s, r = document) => [...r.querySelectorAll(s)];
	const root = document.documentElement;
	const esc = (s) =>
		String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
	const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
	const pad = (n) => String(n).padStart(2, "0");

	let site = {};
	let projects = [];
	let accentOf = null;

	// Pages inside /karya/<id>/ set data-root="../../" so data paths still work.
	const base = root.dataset.root || "";
	const url = (path) => (/^(https?:|\/)/.test(path) ? path : base + path);
	const caseUrl = (id) => `${base}karya/${encodeURIComponent(id)}/`;

	const typeLabel = { kemasan: "Kemasan", seragam: "Seragam", merch: "Merchandise", signage: "Signage", sosial: "Media sosial" };

	/* ---------- color helpers ---------- */
	function hexToRgb(hex) {
		const n = parseInt(hex.replace("#", ""), 16);
		return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
	}
	function rgbToCmyk([r, g, b]) {
		const R = r / 255, G = g / 255, B = b / 255;
		const k = 1 - Math.max(R, G, B);
		if (k === 1) return [0, 0, 0, 100];
		const f = (x) => Math.round(((1 - x - k) / (1 - k)) * 100);
		return [f(R), f(G), f(B), Math.round(k * 100)];
	}
	function luminance(rgb) {
		const [r, g, b] = rgb.map((v) => {
			v /= 255;
			return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
		});
		return 0.2126 * r + 0.7152 * g + 0.0722 * b;
	}
	const contrast = (a, b) => {
		const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
		return (x + 0.05) / (y + 0.05);
	};
	const cssRgb = (c) => (c.match(/\d+(\.\d+)?/g) || [0, 0, 0]).slice(0, 3).map(Number);
	// The brand color used for chapter numbers: the first palette color
	// (in the brand's own order) that reads as large text (3:1) on the page.
	function brandAccent(p) {
		const bg = cssRgb(getComputedStyle(document.body).backgroundColor);
		const hit = p.colors.find((c) => contrast(hexToRgb(c.hex), bg) >= 3);
		return hit ? hit.hex : "";
	}

	const applyAccent = () => accentOf && root.style.setProperty("--brand", brandAccent(accentOf) || "var(--text)");

	/* ---------- theme ---------- */
	function initTheme() {
		const btn = $("[data-theme-toggle]");
		const isDark = () =>
			root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
		btn.addEventListener("click", () => {
			const next = isDark() ? "light" : "dark";
			root.dataset.theme = next;
			try { localStorage.setItem("theme", next); } catch {}
			applyAccent();
		});
	}

	/* ---------- toast ---------- */
	let toastTimer;
	function toast(msg) {
		const t = $("[data-toast]");
		t.textContent = msg;
		t.classList.add("show");
		clearTimeout(toastTimer);
		toastTimer = setTimeout(() => t.classList.remove("show"), 1800);
	}

	/* ---------- images ---------- */
	// "name-1600.webp" automatically gets "name-800.webp" as a smaller source.
	function img(src, alt, p, eager = false) {
		const o = typeof src === "string" ? { src } : src;
		const size = o.width ? [o.width, o.height] : p && p.imageSize;
		let srcset = o.srcset;
		if (!srcset && /-1600\.(webp|jpe?g|png)$/.test(o.src)) {
			srcset = `${url(o.src.replace(/-1600\./, "-800."))} 800w, ${url(o.src)} 1600w`;
		}
		const attrs = [
			`src="${esc(url(o.src))}"`,
			`alt="${esc(o.alt || alt || "")}"`,
			srcset && `srcset="${esc(srcset)}"`,
			srcset && `sizes="${esc(o.sizes || "(min-width: 1360px) 900px, (min-width: 860px) 66vw, 100vw")}"`,
			size && `width="${+size[0]}" height="${+size[1]}"`,
			eager ? 'fetchpriority="high"' : 'loading="lazy"',
		].filter(Boolean);
		return `<img ${attrs.join(" ")} decoding="async" />`;
	}

	// Every work image is a button that opens the zoomable viewer.
	const zoomBtn = (o, p, inner) =>
		`<button class="zoom" data-zoom="${esc(url(o.src))}" data-title="${esc(o.label || o.alt || p.name)}" aria-label="Perbesar: ${esc(o.label || o.alt || p.name)}">${inner}</button>`;

	/* ---------- site info ---------- */
	const firstName = () => site.name.split(" ")[0];
	const waLink = (msg) => `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(msg || site.whatsappMessage)}`;

	function fillSite() {
		$$("[data-name]").forEach((el) => (el.textContent = site.name));
		$$("[data-initials]").forEach((el) => (el.textContent = site.initials));
		$$("[data-role]").forEach((el) => (el.textContent = site.role));
		$$("[data-avail]").forEach((el) => (el.hidden = !site.available));
		if (site.lead) $("[data-lead]").textContent = site.lead;
		$$("[data-avatar]").forEach(
			(el) => {
				el.hidden = !site.photo;
				if (site.photo) el.innerHTML = `<img src="${esc(url(site.photo))}" alt="Foto ${esc(site.name)}" loading="lazy" />`;
			},
		);
		$$("[data-wa]").forEach((el) => {
			el.href = waLink();
			el.target = "_blank";
			el.rel = "noopener";
		});
		$$("[data-email]").forEach((el) => (el.href = `mailto:${site.email}`));
		$$("[data-email-text]").forEach((el) => (el.textContent = site.email));
		$$("[data-instagram]").forEach((el) => (el.href = site.instagram));
		$$("[data-behance]").forEach((el) => (el.href = site.behance));
		$$("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));

		if (!$("[data-grid]")) return;

		const hero = site.hero && byId(site.hero.project);
		if (hero) {
			const el = $("[data-hero]");
			el.href = caseUrl(hero.id);
			// The first hero image is already in the HTML so it loads early.
			if ($("img", el).getAttribute("src") !== url(site.hero.src)) {
				$("img", el).outerHTML = img(site.hero, hero.name, hero, true);
			}
			$("span", el).textContent = hero.name;
		}

		const stats = site.stats || [];
		$("[data-stats]").hidden = !stats.length;
		$("[data-stats]").innerHTML = stats
			.map((s) => `<div><dt>${esc(s.label)}</dt><dd>${esc(s.value)}${esc(s.suffix)}</dd></div>`)
			.join("");
		const quotes = site.testimonials || [];
		$("[data-testimonials]").hidden = !quotes.length;
		$("[data-quotes]").innerHTML = quotes
			.map((q) => `<figure><blockquote>${esc(q.text)}</blockquote><figcaption>${esc([q.name, q.business].filter(Boolean).join(", "))}</figcaption></figure>`)
			.join("");
		$("[data-bio]").innerHTML = (site.bio || []).map((t) => `<p>${esc(t)}</p>`).join("");
		$("[data-tools]").innerHTML = (site.tools || []).map((t) => `<li>${esc(t)}</li>`).join("");

		$("[data-packages]").innerHTML = site.packages
			.map(
				(p) => `<article class="pkg${p.featured ? " featured" : ""}">
				<div class="pkg-top"><h3>${esc(p.name)}</h3>${p.featured ? '<span class="badge">Disarankan</span>' : ""}</div>
				<p class="price">${esc(p.price)}</p>
				<p class="muted">${esc(p.desc)}</p>
				<ul>${p.items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>
				<a class="btn ${p.featured ? "btn-solid" : "btn-line"}" target="_blank" rel="noopener"
					href="${waLink(`Halo Kak ${firstName()}, saya tertarik dengan paket ${p.name}. Boleh tanya-tanya dulu?`)}">Pesan paket ${esc(p.name)}</a>
			</article>`,
			)
			.join("");
	}

	/* ---------- grid ---------- */
	const cardSizes = "(min-width: 1080px) 420px, 50vw";

	function caseCard(p) {
		return `<li class="wide" data-case-card>
			<a class="card" href="${caseUrl(p.id)}">
				<span class="card-media"><span class="media-a">${img(p.cover, p.coverAlt || p.name, p)}</span></span>
				<span class="card-cap">
					<span class="card-title">${esc(p.name)} <span class="muted">— ${esc(p.type)}</span><span class="card-arrow" aria-hidden="true">→</span></span>
					<span class="card-meta">${esc([p.client, p.year].filter(Boolean).join(" · "))}</span>
				</span>
			</a>
		</li>`;
	}
	function mediaCard(p, o) {
		return `<li data-type="${esc(o.type)}" data-project="${esc(p.id)}"${o.home ? " data-home" : " hidden"}>
			<div class="card">
				${zoomBtn({ ...o, label: `${o.label}, ${p.name}` }, p, `<span class="card-media"><span class="media-a">${img({ sizes: cardSizes, ...o, alt: "" }, "", p)}</span></span>`)}
				<span class="card-cap"><span class="card-title">${esc(o.label)}</span></span>
			</div>
		</li>`;
	}

	function renderGrid() {
		$("[data-grid]").innerHTML = projects
			.map((p) => caseCard(p) + (p.gallery || []).map((o) => mediaCard(p, o)).join(""))
			.join("");
	}

	function initFilters() {
		const items = $$("[data-grid] > li");
		const used = new Set(items.map((li) => li.dataset.type));
		const keys = ["all", ...Object.keys(typeLabel).filter((k) => used.has(k))];
		const bar = $("[data-filters]");
		bar.innerHTML = keys
			.map((k) => `<button class="tab" data-filter="${k}" aria-pressed="${k === "all"}">${k === "all" ? "Semua" : typeLabel[k]}</button>`)
			.join("");
		bar.addEventListener("click", (e) => {
			const b = e.target.closest("[data-filter]");
			if (!b) return;
			$$("[data-filter]", bar).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
			b.scrollIntoView({ inline: "center", block: "nearest", behavior: reduceMotion ? "auto" : "smooth" });
			const f = b.dataset.filter;
			$("[data-grid]").toggleAttribute("data-filtered", f !== "all");
			for (const li of items) {
				// "Semua" shows the case studies plus the images marked "home".
				li.hidden = f === "all" ? !("home" in li.dataset || "caseCard" in li.dataset) : li.dataset.type !== f;
				li.classList.remove("reveal");
			}
			$("[data-count-label]").textContent = `${items.filter((li) => !li.hidden).length} gambar ditampilkan`;
		});
	}

	/* ---------- case study ---------- */
	const byId = (id) => projects.find((p) => p.id === id);

	function swatchesHtml(p) {
		return `<p class="hint">Ketuk warna untuk menyalin kode HEX.</p>
			<div class="swatches">${p.colors
				.map((c) => {
					const rgb = hexToRgb(c.hex), cmyk = rgbToCmyk(rgb);
					const ink = contrast(rgb, [17, 17, 16]) >= 4.5 ? "#111110" : "#ffffff";
					return `<button class="sw" data-copy="${c.hex}" style="--c:${c.hex};--ink:${ink}">
						<span class="sr">Salin</span>
						<span class="sw-name">${esc(c.name)}</span>
						<span class="sw-code">${c.hex}</span>
						<span class="sw-sub">RGB ${rgb.join(" ")}</span>
						<span class="sw-sub">CMYK ${cmyk.join(" ")}</span>
					</button>`;
				})
				.join("")}</div>`;
	}

	function chapterImages(p, c) {
		const show = c.show || c.images.length;
		const figs = c.images
			.map((o, i) => `<figure${i >= show ? ' class="extra"' : ""}>${zoomBtn(o, p, img({ ...o, alt: "" }, "", p))}</figure>`)
			.join("");
		const more = c.images.length > show
			? `<button class="btn btn-line more" data-more aria-expanded="false">Lihat semua ${c.images.length} gambar</button>`
			: "";
		return `<div class="figs${c.layout === "grid" ? " figs-grid" : ""}">${figs}</div>${more}`;
	}

	function caseHtml(p) {
		const meta = [
			["Klien", p.client],
			["Lokasi", p.city],
			["Tahun", p.year],
			["Lingkup", p.role],
		].filter(([, v]) => v);
		const others = projects.filter((x) => x !== p).slice(0, 3);
		const id = (i) => `bab-${i + 1}`;

		return `<article class="v-doc">
			<header class="v-head">
				<p class="label">${esc(p.type)}</p>
				<h1>${esc(p.name)}</h1>
				<p class="lead">${esc(p.summary)}</p>
				<div><button class="btn btn-line" data-share>Bagikan karya</button></div>
			</header>
			<dl class="v-meta">${meta.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
			<figure class="v-cover">${zoomBtn({ src: p.cover, alt: p.coverAlt }, p, img({ src: p.cover, sizes: "100vw" }, "", p, true))}</figure>
			<section class="v-story"><h2 class="label">Latar belakang</h2><p>${esc(p.story)}</p></section>
			<nav class="v-toc" aria-label="Bab">${p.chapters
				.map((c, i) => `<a href="#${id(i)}"><span>${pad(i + 1)}</span>${esc(c.title)}</a>`)
				.join("")}</nav>
			${p.chapters
				.map(
					(c, i) => `<section class="chapter" id="${id(i)}" aria-labelledby="${id(i)}-t">
						<header class="ch-head"><span class="ch-num" aria-hidden="true">${pad(i + 1)}</span><h2 id="${id(i)}-t">${esc(c.title)}</h2>${c.text ? `<p>${esc(c.text)}</p>` : ""}</header>
						<div class="ch-body">${c.swatches ? swatchesHtml(p) : ""}${c.images ? chapterImages(p, c) : ""}</div>
					</section>`,
				)
				.join("")}
			<footer class="v-end">
				<div class="v-cta">
					<p>Mau brand dengan aturan serapi ini?</p>
					<a class="btn btn-solid" target="_blank" rel="noopener" href="${waLink(`Halo Kak ${firstName()}, saya lihat karya ${p.name} di portofolio Kakak dan ingin buat yang serupa untuk usaha saya.`)}">Chat via WhatsApp</a>
				</div>
				${others.length ? `<section class="v-next"><h2 class="label">Karya lainnya</h2><ul class="work">${others.map(caseCard).join("")}</ul></section>` : ""}
				<a class="back" href="${base}#karya">← Semua karya</a>
			</footer>
		</article>`;
	}

	function watchToc() {
		const bar = $(".v-toc");
		const links = $$("a", bar);
		const io = new IntersectionObserver(
			(entries) => {
				for (const e of entries) {
					if (!e.isIntersecting) continue;
					for (const a of links) {
						const on = a.hash === `#${e.target.id}`;
						a.setAttribute("aria-current", String(on));
						if (on) bar.scrollTo({ left: a.offsetLeft - 20, behavior: reduceMotion ? "auto" : "smooth" });
					}
				}
			},
			{ rootMargin: "-30% 0px -60% 0px" },
		);
		$$(".chapter").forEach((c) => io.observe(c));
	}

	function initCase(main) {
		const p = byId(main.dataset.case);
		if (!p) return;
		main.innerHTML = caseHtml(p);
		accentOf = p;
		applyAccent();
		watchToc();
		// Chapters are rendered after load, so a "#bab-3" link needs a nudge.
		if (/^#bab-/.test(location.hash)) $(location.hash)?.scrollIntoView();

		main.addEventListener("click", (e) => {
			const more = e.target.closest("[data-more]");
			if (more) {
				const figs = more.previousElementSibling;
				figs.classList.add("open");
				$(".extra button", figs).focus({ preventScroll: true });
				more.remove();
			}
			const sw = e.target.closest("[data-copy]");
			if (sw) {
				navigator.clipboard?.writeText(sw.dataset.copy).then(
					() => toast(`${sw.dataset.copy} disalin`),
					() => toast(sw.dataset.copy),
				);
			}
			if (e.target.closest("[data-share]")) {
				const link = location.href.split("#")[0];
				if (navigator.share) navigator.share({ title: document.title, text: p.summary, url: link }).catch(() => {});
				else navigator.clipboard?.writeText(link).then(() => toast("Link karya disalin"));
			}
		});
	}

	/* ---------- image viewer ---------- */
	function initBox() {
		const dlg = $("[data-box]");
		const track = $("[data-box-track]");
		const zoomToggle = $("[data-box-zoom]");
		const link = $("[data-box-link]");
		let items = [];
		let at = 0;

		const setZoom = (on, point) => {
			const slide = track.children[at];
			if (!slide) return;
			slide.classList.toggle("zoomed", on);
			track.classList.toggle("locked", on);
			zoomToggle.setAttribute("aria-pressed", String(on));
			zoomToggle.setAttribute("aria-label", on ? "Perkecil gambar" : "Perbesar gambar");
			if (on) {
				// Keep the tapped spot (or the middle) in view.
				const { x, y } = point || { x: 0.5, y: 0.5 };
				slide.scrollTo(x * slide.scrollWidth - slide.clientWidth / 2, y * slide.scrollHeight - slide.clientHeight / 2);
			}
		};
		const update = () => {
			$("[data-box-title]").textContent = items[at].dataset.title;
			$("[data-box-pos]").textContent = `${at + 1} / ${items.length}`;
			$("[data-box-prev]").disabled = at === 0;
			$("[data-box-next]").disabled = at === items.length - 1;
			const project = items[at].closest("[data-project]")?.dataset.project;
			link.hidden = !project;
			if (project) link.href = caseUrl(project);
		};
		const go = (i, smooth = true) => {
			if (i < 0 || i >= items.length) return;
			setZoom(false);
			track.scrollTo({ left: i * track.clientWidth, behavior: smooth && !reduceMotion ? "smooth" : "instant" });
		};

		document.addEventListener("click", (e) => {
			const b = e.target.closest("[data-zoom]");
			if (!b) return;
			items = $$("[data-zoom]", b.closest("[data-zoom-group]")).filter((x) => !x.closest("li[hidden]"));
			track.innerHTML = items
				.map((x) => `<li><img src="${esc(x.dataset.zoom)}" alt="${esc(x.dataset.title)}" width="1600" height="900" loading="lazy" decoding="async" /></li>`)
				.join("");
			at = items.indexOf(b);
			dlg.showModal();
			document.body.classList.add("locked");
			// A history entry lets the phone's Back button close the viewer.
			history.pushState({ box: true }, "");
			go(at, false);
			update();
		});
		track.addEventListener("scroll", () => {
			const i = Math.round(track.scrollLeft / track.clientWidth);
			if (i === at || !items[i]) return;
			setZoom(false);
			at = i;
			update();
		}, { passive: true });
		track.addEventListener("click", (e) => {
			if (e.target.tagName !== "IMG") return;
			const r = e.target.getBoundingClientRect();
			const on = !e.target.parentNode.classList.contains("zoomed");
			setZoom(on, { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height });
		});
		zoomToggle.addEventListener("click", () => setZoom(zoomToggle.getAttribute("aria-pressed") !== "true"));
		$("[data-box-prev]").addEventListener("click", () => go(at - 1));
		$("[data-box-next]").addEventListener("click", () => go(at + 1));
		$("[data-box-close]").addEventListener("click", () => dlg.close());
		dlg.addEventListener("keydown", (e) => {
			if (e.key === "ArrowLeft") { e.preventDefault(); go(at - 1); }
			if (e.key === "ArrowRight") { e.preventDefault(); go(at + 1); }
		});
		addEventListener("resize", () => dlg.open && go(at, false));

		dlg.addEventListener("close", () => {
			document.body.classList.remove("locked");
			track.classList.remove("locked");
			track.innerHTML = "";
			if (history.state?.box) history.back();
		});
		addEventListener("popstate", () => {
			if (dlg.open && !history.state?.box) dlg.close();
		});
		// Leaving through the link replaces the viewer's history entry.
		link.addEventListener("click", (e) => {
			if (e.metaKey || e.ctrlKey || e.shiftKey) return;
			e.preventDefault();
			location.replace(link.href);
		});
		if (history.state?.box) history.replaceState(null, "");
	}

	/* ---------- reveal on scroll ---------- */
	function initReveal() {
		if (reduceMotion || !("IntersectionObserver" in window)) return;
		const io = new IntersectionObserver(
			(entries) =>
				entries.forEach((e) => {
					if (e.isIntersecting) {
						e.target.classList.add("in");
						io.unobserve(e.target);
					}
				}),
			{ rootMargin: "0px 0px -6% 0px" },
		);
		$$("main .sec-head, [data-grid] > li:not([hidden]), .pkg, .steps li, .split-body").forEach((el) => {
			if (el.getBoundingClientRect().top < innerHeight) return;
			el.classList.add("reveal");
			io.observe(el);
		});
	}

	/* ---------- boot ---------- */
	const main = $("[data-case]");
	// Old links pointed at "#karya/<id>" on the home page.
	const old = !main && location.hash.match(/^#karya\/(.+)$/);
	if (old) return location.replace(caseUrl(decodeURIComponent(old[1])));

	initTheme();
	$("#menu").addEventListener("click", (e) => e.target.closest("a") && $("#menu").hidePopover());
	Promise.all(["data/site.json", "data/projects.json"].map((f) => fetch(url(f)).then((r) => r.json())))
		.then(([s, p]) => {
			site = s;
			projects = p;
			fillSite();
			if (main) initCase(main);
			else {
				renderGrid();
				initFilters();
				initReveal();
				// The grid changes the page height, so go to the section again.
				if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: "instant" });
			}
			initBox();
		})
		.catch((err) => {
			console.error(err);
			(main || $("[data-grid]")).insertAdjacentHTML(
				"beforeend",
				`<${main ? "p" : "li"} class="note wrap">Karya belum bisa dimuat. Muat ulang halaman, atau buka lewat server (bukan file langsung).</${main ? "p" : "li"}>`,
			);
		});
})();
