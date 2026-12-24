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
	let current = null;

	const tagLabel = {
		guideline: "Brand guideline",
		logo: "Logo",
		mockup: "Mockup",
		signage: "Signage",
		merch: "Merchandise",
		stationery: "Stationery",
		color: "Color identity",
	};
	const kindLabel = { cup: "Gelas take-away", signbox: "Sign box", tote: "Tote bag", tshirt: "Kaos", stationery: "Stationery", logo: "Logo" };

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

	/* ---------- theme ---------- */
	function initTheme() {
		const btn = $("[data-theme-toggle]");
		const isDark = () =>
			root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
		// Keeps the phone's browser bar the same color as the page.
		const syncThemeColor = () => {
			if (root.dataset.theme) $$('meta[name="theme-color"]').forEach((m) => (m.content = isDark() ? "#0f0f0e" : "#fafaf8"));
		};
		syncThemeColor();
		btn.addEventListener("click", () => {
			const next = isDark() ? "light" : "dark";
			root.dataset.theme = next;
			try { localStorage.setItem("theme", next); } catch {}
			syncThemeColor();
			if (current) $("[data-viewer]").style.setProperty("--brand", brandAccent(byId(current)) || "var(--text)");
		});
	}

	/* ---------- toast ---------- */
	let toastTimer;
	function toast(msg) {
		const t = $("[data-toast]");
		const dlg = $("[data-viewer]");
		const host = dlg.open ? dlg : document.body;
		if (t.parentNode !== host) host.appendChild(t);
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
			srcset = `${o.src.replace(/-1600\./, "-800.")} 800w, ${o.src} 1600w`;
		}
		const attrs = [
			`src="${esc(o.src)}"`,
			`alt="${esc(o.alt || alt || "")}"`,
			srcset && `srcset="${esc(srcset)}"`,
			srcset && `sizes="${esc(o.sizes || "(min-width: 1360px) 900px, (min-width: 860px) 66vw, 100vw")}"`,
			size && `width="${+size[0]}" height="${+size[1]}"`,
			eager ? 'fetchpriority="high"' : 'loading="lazy"',
		].filter(Boolean);
		return `<img ${attrs.join(" ")} decoding="async" />`;
	}

	// Legacy "images" array: [cover, logo, ...mockups]. Falls back to drawings.
	function visual(p, kind, i = 0) {
		const im = p.images && p.images[i];
		if (im) return img(im, `${p.name}: ${kindLabel[kind] || "karya"}`, p);
		return Mockups.draw[kind](p);
	}
	const coverKind = (p) => (p.tags.includes("signage") && !p.tags.includes("mockup") ? "signbox" : p.mockups?.[0] || "logo");
	const coverHtml = (p, eager) =>
		p.cover ? img(p.cover, p.coverAlt || p.name, p, eager) : visual(p, coverKind(p), 0);
	const hoverHtml = (p) => (p.hover ? img(p.hover, "", p) : visual(p, "logo", 1));

	/* ---------- site info ---------- */
	const firstName = () => site.name.split(" ")[0];
	const waLink = (msg) => `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(msg || site.whatsappMessage)}`;

	function fillSite() {
		$$("[data-name]").forEach((el) => (el.textContent = site.name));
		$$("[data-initials]").forEach((el) => (el.textContent = site.initials));
		$$("[data-avail]").forEach((el) => (el.hidden = !site.available));
		if (site.lead) $("[data-lead]").textContent = site.lead;
		$$("[data-avatar]").forEach(
			(el) => {
				el.hidden = !site.photo;
				if (site.photo) el.innerHTML = `<img src="${esc(site.photo)}" alt="Foto ${esc(site.name)}" loading="lazy" />`;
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

		const stats = site.stats || [];
		$("[data-stats]").hidden = !stats.length;
		$("[data-stats]").innerHTML = stats
			.map((s) => `<div><dt>${esc(s.label)}</dt><dd>${esc(s.value)}${esc(s.suffix)}</dd></div>`)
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

	/* ---------- hero showcase ---------- */
	const smooth = () => (reduceMotion ? "auto" : "smooth");
	// Index of the slide nearest the left edge of a horizontal snap track.
	const slideAt = (track) => Math.round(track.scrollLeft / track.clientWidth);
	const goTo = (track, i, behavior = smooth()) => track.scrollTo({ left: i * track.clientWidth, behavior });

	function initShowcase() {
		const show = site.showcase;
		const stage = $("[data-stage]");
		const p = show && byId(show.project);
		if (!p) return stage.remove();
		const track = $("[data-stage-track]");
		const chips = $("[data-stage-chips]");
		const sizes = "(min-width: 960px) 58vw, 100vw";
		track.innerHTML = show.items
			.map((o, i) => `<li>${img({ sizes, ...o }, o.label, p, i === 0)}</li>`)
			.join("");
		chips.innerHTML = show.items
			.map((o, i) => `<button class="chip" data-slide="${i}" aria-pressed="${i === 0}">${esc(o.label)}</button>`)
			.join("");
		stage.insertAdjacentHTML(
			"beforeend",
			`<p class="stage-cap">Logo ${esc(p.name)} untuk ${esc(p.client.toLowerCase())}. <button class="link" data-open="${esc(p.id)}">Buka studi kasus</button></p>`,
		);
		const buttons = $$("[data-slide]", chips);
		let active = 0;
		const mark = (i) => {
			if (i === active || !buttons[i]) return;
			active = i;
			buttons.forEach((b, k) => b.setAttribute("aria-pressed", String(k === i)));
			const b = buttons[i];
			chips.scrollTo({ left: b.offsetLeft - (chips.clientWidth - b.offsetWidth) / 2, behavior: smooth() });
		};
		track.addEventListener("scroll", () => mark(slideAt(track)), { passive: true });
		chips.addEventListener("click", (e) => {
			const b = e.target.closest("[data-slide]");
			if (b) goTo(track, +b.dataset.slide);
		});
		addEventListener("resize", () => goTo(track, active, "instant"));
	}

	/* ---------- grid ---------- */
	const typeOf = (p) => (p.tags.includes("guideline") ? "Brand guideline" : tagLabel[p.tags[0]] || "Karya");

	function cardHtml(p, opts = {}) {
		const media = `<span class="card-media">
				<span class="media-a">${coverHtml(p)}</span>
				${opts.lead ? "" : `<span class="media-b" aria-hidden="true">${hoverHtml(p)}</span>`}
			</span>`;
		const meta = [p.client, p.city].filter(Boolean).join(", ");
		if (opts.lead) {
			return `<li class="lead-item" data-id="${esc(p.id)}"><button class="card card-lead" data-open="${esc(p.id)}">
				${media}
				<span class="card-body">
					<span class="card-name">${esc(p.name)}</span>
					<span class="card-sum">${esc(p.summary)}</span>
					<span class="palette" aria-hidden="true">${p.colors.map((c) => `<i style="background:${esc(c.hex)}"></i>`).join("")}</span>
					<span class="card-meta">${esc(typeOf(p))} untuk ${esc(meta.toLowerCase())}, ${esc(p.year)}</span>
					<span class="btn btn-line">Buka studi kasus</span>
				</span>
			</button></li>`;
		}
		return `<li data-id="${esc(p.id)}"><button class="card" data-open="${esc(p.id)}">
			${media}
			<span class="card-cap">
				<span class="card-title">${esc(p.name)}</span>
				${p.concept ? '<span class="tag">Contoh konsep</span>' : ""}
				<span class="card-meta">${esc(meta)}</span>
			</span>
		</button></li>`;
	}

	function renderGrid() {
		$("[data-grid]").innerHTML = projects.map((p) => cardHtml(p, { lead: p.featured })).join("");
		document.addEventListener("click", (e) => {
			const card = e.target.closest("[data-open]");
			if (card) openFrom(card);
		});
	}

	// Opens a case study and lets the clicked image grow into its cover.
	function openFrom(card) {
		const id = card.dataset.open;
		const media = $(".card-media", card);
		if (!media || reduceMotion || !document.startViewTransition || $("[data-viewer]").open) return openDetail(id);
		media.style.viewTransitionName = "cover";
		const t = document.startViewTransition(() => {
			media.style.viewTransitionName = "";
			openDetail(id);
			$(".v-cover").style.viewTransitionName = "cover";
		});
		t.finished.finally(() => {
			const cover = $(".v-cover");
			if (cover) cover.style.viewTransitionName = "";
		});
	}

	function initFilters() {
		const used = new Set(projects.flatMap((p) => p.tags));
		// A tag every project has would filter nothing, so it gets no button.
		const useful = (k) => used.has(k) && !projects.every((p) => p.tags.includes(k));
		const keys = ["all", ...Object.keys(tagLabel).filter(useful)];
		const bar = $("[data-filters]");
		bar.innerHTML = keys
			.map((k) => `<button class="tab" data-filter="${k}" aria-pressed="${k === "all"}">${k === "all" ? "Semua" : tagLabel[k]}</button>`)
			.join("");
		bar.addEventListener("click", (e) => {
			const b = e.target.closest("[data-filter]");
			if (!b) return;
			$$("[data-filter]", bar).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
			b.scrollIntoView({ inline: "center", block: "nearest", behavior: smooth() });
			const f = b.dataset.filter;
			let shown = 0;
			for (const li of $$("[data-grid] > li")) {
				const ok = f === "all" || byId(li.dataset.id).tags.includes(f);
				li.hidden = !ok;
				if (ok) shown++;
			}
			$("[data-count-label]").textContent = `${shown} dari ${projects.length} karya`;
		});
	}

	/* ---------- case study ---------- */
	const byId = (id) => projects.find((p) => p.id === id);

	function swatchesHtml(p) {
		return `<p class="hint">Ketuk warna untuk menyalin kode HEX.</p>
			<div class="swatches">${p.colors
				.map((c) => {
					const rgb = hexToRgb(c.hex), cmyk = rgbToCmyk(rgb);
					const ink = luminance(rgb) > 0.4 ? "#111110" : "#ffffff";
					return `<button class="sw" data-copy="${c.hex}" style="--c:${c.hex};--ink:${ink}" aria-label="Salin ${esc(c.name)} ${c.hex}">
						<span class="sw-name">${esc(c.name)}</span>
						<span class="sw-code">${c.hex}</span>
						<span class="sw-sub">RGB ${rgb.join(" ")}</span>
						<span class="sw-sub">CMYK ${cmyk.join(" ")}</span>
					</button>`;
				})
				.join("")}</div>`;
	}

	// Projects without "chapters" get the same guideline structure from
	// their logo shape, palette and mockups.
	function chaptersOf(p) {
		if (p.chapters) return p.chapters;
		const r = Mockups.roles(p);
		const onDark = luminance(hexToRgb(r.b)) < 0.2 ? r.b : "#111110";
		const variants = `<div class="variants">
			<div style="background:${r.light}"><svg viewBox="0 0 100 100" aria-hidden="true">${Mockups.markShape(p.mark.shape, r.b, r.a)}</svg><span style="color:${r.b}">Latar terang</span></div>
			<div style="background:${onDark}"><svg viewBox="0 0 100 100" aria-hidden="true">${Mockups.markShape(p.mark.shape, r.light, r.a)}</svg><span style="color:${r.light}">Latar gelap</span></div>
			<div style="background:${r.a}"><svg viewBox="0 0 100 100" aria-hidden="true">${Mockups.markShape(p.mark.shape, r.light, r.b)}</svg><span style="color:${r.light}">Warna utama</span></div>
		</div>`;
		return [
			{ title: "Logo", text: p.story, html: `<figure>${visual(p, "logo", 1)}</figure>${variants}` },
			{ title: "Color identity", text: "Palet warna brand beserta kode HEX, RGB, dan CMYK untuk digital dan cetak.", swatches: true },
			{
				title: "Application",
				text: "Penerapan logo dan warna di media yang dipakai sehari-hari.",
				html: (p.mockups || [])
					.map((k, i) => `<figure>${visual(p, k, i + 2)}<figcaption>${esc(kindLabel[k] || k)}</figcaption></figure>`)
					.join(""),
			},
		];
	}

	function detailHtml(p) {
		const chapters = chaptersOf(p);
		const idx = projects.indexOf(p);
		const next = [1, 2].map((k) => projects[(idx + k) % projects.length]).filter((x) => x !== p);
		const meta = [
			[p.concept ? "Jenis usaha" : "Klien", p.client],
			["Lokasi", p.city],
			["Tahun", p.year],
			["Lingkup", p.role || p.tags.map((t) => tagLabel[t] || t).join(", ")],
		].filter(([, v]) => v);
		let zoomIndex = 0;
		const id = (i) => `ch-${p.id}-${i + 1}`;

		return `<article class="v-doc">
			<header class="v-head">
				<h2>${esc(p.name)}</h2>
				<p class="lead">${esc(p.summary)}</p>
				${p.concept ? '<p class="v-note">Karya ini contoh konsep, bukan proyek klien.</p>' : ""}
			</header>
			<dl class="v-meta">${meta.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
			<figure class="v-cover">${coverHtml(p, true)}</figure>
			${p.chapters ? `<section class="v-story"><h3>Latar belakang</h3><p>${esc(p.story)}</p></section>` : ""}
			<nav class="v-toc" aria-label="Bab">${chapters
				.map((c, i) => `<a href="#${id(i)}" data-toc="${id(i)}"><span>${pad(i + 1)}</span>${esc(c.title)}</a>`)
				.join("")}</nav>
			${chapters
				.map((c, i) => {
					// Long chapters start as a grid of 7; the rest opens on request.
					const list = c.images || [];
					const grid = list.length > 8;
					const extra = grid ? list.length - 7 : 0;
					const figs = list
						.map((src, k) => {
							const alt = `${p.name}: ${c.title}, gambar ${k + 1}`;
							return `<figure${extra && k >= 7 ? " hidden" : ""}><button data-zoom="${zoomIndex++}" aria-label="Perbesar ${esc(alt)}">${img(src, alt, p)}</button></figure>`;
						})
						.join("");
					const imgs =
						(grid ? `<div class="ch-grid">${figs}</div>` : figs) +
						(extra ? `<button class="btn btn-line more" data-more>Tampilkan ${extra} gambar lainnya</button>` : "");
					return `<section class="chapter" id="${id(i)}" aria-labelledby="${id(i)}-t">
						<header class="ch-head"><span class="ch-num" aria-hidden="true">${pad(i + 1)}</span><h3 id="${id(i)}-t">${esc(c.title)}</h3>${c.text ? `<p>${esc(c.text)}</p>` : ""}</header>
						<div class="ch-body">${c.swatches ? swatchesHtml(p) : ""}${c.html || ""}${imgs}</div>
					</section>`;
				})
				.join("")}
			<footer class="v-end">
				<div class="v-cta">
					<p>Mau brand dengan aturan serapi ini?</p>
					<a class="btn btn-solid" target="_blank" rel="noopener" href="${waLink(`Halo Kak ${firstName()}, saya lihat karya ${p.name} di portofolio Kakak dan ingin buat yang serupa untuk usaha saya.`)}">Chat WhatsApp</a>
				</div>
				<section class="v-next" aria-label="Karya berikutnya">
					<h3>Karya berikutnya</h3>
					<ul class="work">${next.map((x) => cardHtml(x)).join("")}</ul>
				</section>
			</footer>
		</article>`;
	}

	let tocObserver;
	function watchToc(dlg) {
		tocObserver?.disconnect();
		const links = $$("[data-toc]", dlg);
		tocObserver = new IntersectionObserver(
			(entries) => {
				for (const e of entries) {
					if (!e.isIntersecting) continue;
					links.forEach((a) => {
						const on = a.dataset.toc === e.target.id;
						a.setAttribute("aria-current", String(on));
						const bar = a.parentNode;
						if (on) bar.scrollTo({ left: a.offsetLeft - (bar.clientWidth - a.offsetWidth) / 2, behavior: smooth() });
					});
				}
			},
			{ root: dlg, rootMargin: "-30% 0px -60% 0px" },
		);
		$$(".chapter", dlg).forEach((s) => tocObserver.observe(s));
	}

	function openDetail(id, push = true) {
		const p = byId(id);
		if (!p) return;
		const dlg = $("[data-viewer]");
		current = id;
		$("[data-v-title]").textContent = p.name;
		$("[data-v-pos]").textContent = `${projects.indexOf(p) + 1} / ${projects.length}`;
		$("[data-v-body]").innerHTML = detailHtml(p);
		const wasOpen = dlg.open;
		if (!wasOpen) {
			dlg.showModal();
			document.body.classList.add("locked");
		}
		dlg.style.setProperty("--brand", brandAccent(p) || "var(--text)");
		dlg.scrollTop = 0;
		$("[data-v-body]").focus({ preventScroll: true });
		watchToc(dlg);
		document.title = `${p.name} · ${site.name}`;
		// One history entry per visit, so the phone's back button closes the viewer.
		if (push) history[wasOpen ? "replaceState" : "pushState"]({ viewer: wasOpen ? !!history.state?.viewer : true }, "", `#karya/${id}`);
	}

	function step(dir) {
		if (!current) return;
		const i = projects.findIndex((p) => p.id === current);
		openDetail(projects[(i + dir + projects.length) % projects.length].id);
	}

	function initDetail() {
		const dlg = $("[data-viewer]");
		const baseTitle = document.title;
		$("[data-close]").addEventListener("click", () => dlg.close());
		$("[data-prev]").addEventListener("click", () => step(-1));
		$("[data-next]").addEventListener("click", () => step(1));
		dlg.addEventListener("keydown", (e) => {
			if (e.key === "ArrowLeft") step(-1);
			if (e.key === "ArrowRight") step(1);
		});
		dlg.addEventListener("click", (e) => {
			const toc = e.target.closest("[data-toc]");
			if (toc) {
				e.preventDefault();
				$(`#${toc.dataset.toc}`, dlg).scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
			}
			const more = e.target.closest("[data-more]");
			if (more) {
				const hidden = $$("figure[hidden]", more.parentNode);
				hidden.forEach((f) => (f.hidden = false));
				more.remove();
				$("button", hidden[0]).focus({ preventScroll: true });
			}
			const zoom = e.target.closest("[data-zoom]");
			if (zoom) openZoom(+zoom.dataset.zoom);
			const sw = e.target.closest("[data-copy]");
			if (sw) {
				navigator.clipboard?.writeText(sw.dataset.copy).then(
					() => toast(`${sw.dataset.copy} disalin`),
					() => toast(sw.dataset.copy),
				);
			}
			if (e.target.closest("[data-share]") && current) {
				const p = byId(current);
				const url = location.href.split("#")[0] + `#karya/${current}`;
				const data = { title: `${p.name} · ${site.name}`, text: p.summary, url };
				if (navigator.share) navigator.share(data).catch(() => {});
				else navigator.clipboard?.writeText(url).then(() => toast("Link karya disalin"));
			}
		});
		dlg.addEventListener("close", () => {
			current = null;
			tocObserver?.disconnect();
			document.body.classList.remove("locked");
			document.title = baseTitle;
			if (!location.hash.startsWith("#karya/")) return;
			if (history.state?.viewer) history.back();
			else history.replaceState(null, "", location.pathname + location.search);
		});
		const fromHash = () => {
			const m = location.hash.match(/^#karya\/(.+)$/);
			if (m) openDetail(decodeURIComponent(m[1]), false);
			else if (dlg.open) dlg.close();
		};
		addEventListener("popstate", fromHash);
		fromHash();
	}

	/* ---------- image zoom ---------- */
	// Guideline pages hold small text, so every image opens full screen:
	// swipe between images, tap once more to magnify and pan.
	function openZoom(i) {
		const p = byId(current);
		const track = $("[data-zoom-track]");
		const items = chaptersOf(p).flatMap((c) => (c.images || []).map((src) => ({ src, title: c.title })));
		track.classList.remove("magnified");
		track.innerHTML = items
			.map((o, k) => `<li><button aria-label="Perbesar atau perkecil gambar">${img({ src: o.src, sizes: "100vw" }, `${p.name}: ${o.title}, ${k + 1}`, p)}</button></li>`)
			.join("");
		$("[data-zoom-view]").showModal();
		goTo(track, i, "instant");
		zoomPos();
	}
	function zoomPos() {
		const track = $("[data-zoom-track]");
		const i = slideAt(track);
		$("[data-zoom-pos]").textContent = `Gambar ${i + 1} dari ${track.children.length}`;
		$("[data-zoom-prev]").disabled = i === 0;
		$("[data-zoom-next]").disabled = i === track.children.length - 1;
	}
	function initZoom() {
		const dlg = $("[data-zoom-view]");
		const track = $("[data-zoom-track]");
		const reset = () => {
			track.classList.remove("magnified");
			$$(".big", track).forEach((li) => li.classList.remove("big"));
		};
		const move = (d) => {
			reset();
			goTo(track, slideAt(track) + d);
		};
		$("[data-zoom-close]").addEventListener("click", () => dlg.close());
		$("[data-zoom-prev]").addEventListener("click", () => move(-1));
		$("[data-zoom-next]").addEventListener("click", () => move(1));
		track.addEventListener("scroll", zoomPos, { passive: true });
		dlg.addEventListener("keydown", (e) => {
			if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
			e.preventDefault();
			move(e.key === "ArrowLeft" ? -1 : 1);
		});
		track.addEventListener("click", (e) => {
			const li = e.target.closest("li");
			const pic = li && $("img", li);
			if (!pic) return;
			if (li.classList.contains("big")) return reset();
			// Keep the tapped spot in the middle of the screen.
			const r = pic.getBoundingClientRect();
			const fx = e.clientX ? (e.clientX - r.left) / r.width : 0.5;
			const fy = e.clientY ? (e.clientY - r.top) / r.height : 0.5;
			li.classList.add("big");
			track.classList.add("magnified");
			li.scrollTo(pic.offsetLeft + fx * pic.offsetWidth - li.clientWidth / 2, pic.offsetTop + fy * pic.offsetHeight - li.clientHeight / 2);
		});
		addEventListener("popstate", () => dlg.open && dlg.close());
	}

	/* ---------- current section in the navigation ---------- */
	function initNavState() {
		const links = $$(".nav-links a, [data-dock] a:not([data-wa])");
		const io = new IntersectionObserver(
			(entries) => {
				for (const e of entries) {
					const hash = `#${e.target.id}`;
					for (const a of links) {
						if (a.hash !== hash) continue;
						if (e.isIntersecting) a.setAttribute("aria-current", "true");
						else a.removeAttribute("aria-current");
					}
				}
			},
			{ rootMargin: "-45% 0px -54% 0px" },
		);
		$$("main > section[id]").forEach((s) => io.observe(s));
	}

	/* ---------- boot ---------- */
	initTheme();
	Promise.all([
		fetch("data/site.json").then((r) => r.json()),
		fetch("data/projects.json").then((r) => r.json()),
	])
		.then(([s, p]) => {
			site = s;
			projects = p;
			fillSite();
			initShowcase();
			renderGrid();
			initFilters();
			initDetail();
			initZoom();
			initNavState();
		})
		.catch((err) => {
			console.error(err);
			$("[data-grid]").innerHTML =
				'<li class="note">Karya belum bisa dimuat. Muat ulang halaman, atau buka lewat server (bukan file langsung).</li>';
		});
})();
