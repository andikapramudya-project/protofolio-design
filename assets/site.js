(function () {
	const $ = (s, r = document) => r.querySelector(s);
	const $$ = (s, r = document) => [...r.querySelectorAll(s)];
	const root = document.documentElement;
	const esc = (s) =>
		String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
	const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

	let site = {};
	let projects = [];
	let baseSeed = getComputedStyle(root).getPropertyValue("--seed").trim();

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
	function luminance(hex) {
		const [r, g, b] = hexToRgb(hex).map((v) => {
			v /= 255;
			return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
		});
		return 0.2126 * r + 0.7152 * g + 0.0722 * b;
	}
	// The page seed is the brand's "seed" field, or its first color.
	const seedOf = (p) => p.seed || p.colors[0].hex;

	let seedTimer;
	function setSeed(hex) {
		clearTimeout(seedTimer);
		seedTimer = setTimeout(() => {
			root.style.setProperty("--seed", hex);
			const meta = $('meta[name="theme-color"]');
			if (meta) meta.content = getComputedStyle(document.body).backgroundColor;
		}, 40);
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

	/* ---------- site info ---------- */
	const waLink = (msg) =>
		`https://wa.me/${site.whatsapp}?text=${encodeURIComponent(msg || site.whatsappMessage)}`;

	function fillSite() {
		if (site.seed) {
			baseSeed = site.seed;
			root.style.setProperty("--seed", site.seed);
		}
		$$("[data-name]").forEach((el) => (el.textContent = site.name));
		$$("[data-initials]").forEach((el) => (el.textContent = site.initials));
		$$("[data-role]").forEach((el) => (el.textContent = site.role));
		$$("[data-wa]").forEach((el) => {
			el.href = waLink();
			el.target = "_blank";
			el.rel = "noopener";
		});
		$$("[data-email]").forEach((el) => (el.href = `mailto:${site.email}`));
		$$("[data-instagram]").forEach((el) => (el.href = site.instagram));
		$$("[data-behance]").forEach((el) => (el.href = site.behance));
		$$("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));

		const stats = $("[data-stats]");
		stats.innerHTML = site.stats
			.map(
				(s) =>
					`<div><dt>${esc(s.label)}</dt><dd><span data-count="${s.value}">${reduceMotion ? s.value : 0}</span>${esc(s.suffix)}</dd></div>`,
			)
			.join("");
		if (!reduceMotion) countUp(stats);

		$("[data-packages]").innerHTML = site.packages
			.map(
				(p) => `<article class="pkg${p.featured ? " featured" : ""}">
				${p.featured ? '<span class="badge">Paling dipilih</span>' : ""}
				<h3>${esc(p.name)}</h3>
				<p class="price">${esc(p.price)}</p>
				<p class="pkg-desc">${esc(p.desc)}</p>
				<ul>${p.items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>
				<a class="btn ${p.featured ? "primary" : "ghost"}" target="_blank" rel="noopener"
					href="${waLink(`Halo Kak ${site.name.split(" ")[0]}, saya tertarik dengan paket ${p.name}. Boleh tanya-tanya dulu?`)}">Pesan paket ${esc(p.name)}</a>
			</article>`,
			)
			.join("");
	}

	function countUp(scope) {
		const io = new IntersectionObserver((entries) => {
			for (const e of entries) {
				if (!e.isIntersecting) continue;
				io.unobserve(e.target);
				const el = e.target, end = +el.dataset.count, t0 = performance.now();
				const step = (t) => {
					const k = Math.min(1, (t - t0) / 1200);
					el.textContent = Math.round(end * (1 - (1 - k) ** 3));
					if (k < 1) requestAnimationFrame(step);
				};
				requestAnimationFrame(step);
			}
		});
		$$("[data-count]", scope).forEach((el) => io.observe(el));
	}

	/* ---------- visuals ---------- */
	function visual(p, kind, i = 0) {
		const img = p.images && p.images[i];
		if (img) {
			const src = typeof img === "string" ? img : img.src;
			const alt = typeof img === "string" ? `${p.name}` : img.alt || p.name;
			return `<img src="${esc(src)}" alt="${esc(alt)}" loading="lazy" decoding="async" />`;
		}
		return Mockups.draw[kind](p);
	}

	function heroArt() {
		const picks = [
			[projects[0], "cup"],
			[projects[1] || projects[0], "logo"],
			[projects[2] || projects[0], "signbox"],
		];
		picks.forEach(([p, kind], i) => {
			const slot = $(`[data-hero-slot="${i}"]`);
			if (!slot || !p) return;
			slot.innerHTML = visual(p, kind);
			slot.addEventListener("pointerenter", () => setSeed(seedOf(p)));
			slot.addEventListener("pointerleave", () => setSeed(baseSeed));
		});
		const ring = $("[data-hero-swatches]");
		ring.innerHTML = projects
			.slice(0, 6)
			.map(
				(p) =>
					`<button style="--c:${seedOf(p)}" aria-label="Coba warna ${esc(p.name)}" data-seed="${seedOf(p)}"></button>`,
			)
			.join("");
		ring.addEventListener("click", (e) => {
			const b = e.target.closest("[data-seed]");
			if (b) { baseSeed = b.dataset.seed; setSeed(baseSeed); }
		});
	}

	/* ---------- grid ---------- */
	const coverKind = (p) =>
		p.tags.includes("mockup") ? p.mockups[0] : p.tags.includes("signage") ? "signbox" : p.mockups[0] || "logo";

	function renderGrid() {
		const grid = $("[data-grid]");
		grid.innerHTML = projects
			.map(
				(p, i) => `<li class="card-li" data-tags="${p.tags.join(" ")}" style="--i:${i}">
				<button class="card" data-open="${p.id}" style="--brand:${seedOf(p)}">
					<span class="card-media">
						<span class="media-a">${visual(p, coverKind(p))}</span>
						<span class="media-b">${visual(p, "logo", 1)}</span>
					</span>
					<span class="card-body">
						<span class="card-title">${esc(p.name)}</span>
						<span class="card-meta">${esc(p.client)} · ${esc(p.city)} · ${p.year}</span>
						<span class="dots" aria-hidden="true">${p.colors.map((c) => `<i style="background:${c.hex}"></i>`).join("")}</span>
					</span>
				</button>
			</li>`,
			)
			.join("");

		grid.addEventListener("pointerover", (e) => {
			const card = e.target.closest("[data-open]");
			if (card) setSeed(seedOf(byId(card.dataset.open)));
		});
		grid.addEventListener("pointerleave", () => setSeed(baseSeed));
		grid.addEventListener("focusin", (e) => {
			const card = e.target.closest("[data-open]");
			if (card) setSeed(seedOf(byId(card.dataset.open)));
		});
		grid.addEventListener("click", (e) => {
			const card = e.target.closest("[data-open]");
			if (card) openDetail(card.dataset.open);
		});
	}

	function initFilters() {
		const chips = $$("[data-filter]");
		chips.forEach((chip) =>
			chip.addEventListener("click", () => {
				const f = chip.dataset.filter;
				const apply = () => {
					chips.forEach((c) => c.setAttribute("aria-pressed", String(c === chip)));
					$$(".card-li").forEach((li) => {
						li.hidden = f !== "all" && !li.dataset.tags.split(" ").includes(f);
					});
				};
				if (document.startViewTransition && !reduceMotion) document.startViewTransition(apply);
				else apply();
			}),
		);
	}

	/* ---------- detail ---------- */
	const byId = (id) => projects.find((p) => p.id === id);
	const kindLabel = { cup: "Gelas take-away", signbox: "Sign box", tote: "Tote bag", tshirt: "Kaos / merchandise", stationery: "Stationery / ATK", logo: "Logo" };

	function openDetail(id, push = true) {
		const p = byId(id);
		if (!p) return;
		const dlg = $("[data-detail]");
		const r = Mockups.roles(p);
		const c = [r.a, r.b, r.light];
		const onDark = luminance(r.b) < 0.2 ? r.b : "#14110f";
		const extra = p.images && p.images.length > 2 ? p.images.slice(2) : [];

		$("[data-detail-body]").innerHTML = `
			<header class="d-head">
				<p class="eyebrow">${esc(p.client)} · ${esc(p.city)} · ${p.year}</p>
				<h2 id="detail-title">${esc(p.name)}</h2>
				<p class="lead">${esc(p.summary)}</p>
			</header>
			<div class="d-hero">${visual(p, "logo", 1)}</div>
			<section class="d-sec">
				<h3>Cerita di balik logo</h3>
				<p>${esc(p.story)}</p>
			</section>
			<section class="d-sec">
				<h3>Logo & logo icon</h3>
				<div class="variants">
					<figure style="background:${c[2]}"><svg viewBox="0 0 100 100">${Mockups.markShape(p.mark.shape, c[1], c[0])}</svg><figcaption>Di latar terang</figcaption></figure>
					<figure style="background:${onDark}"><svg viewBox="0 0 100 100">${Mockups.markShape(p.mark.shape, c[2], c[0])}</svg><figcaption style="color:${c[2]}">Di latar gelap</figcaption></figure>
					<figure style="background:${c[0]}"><svg viewBox="0 0 100 100">${Mockups.markShape(p.mark.shape, c[2], c[1])}</svg><figcaption style="color:${c[2]}">Di warna utama</figcaption></figure>
				</div>
			</section>
			<section class="d-sec">
				<h3>Color identity</h3>
				<p class="hint">Ketuk warna untuk menyalin kode HEX.</p>
				<div class="swatches">
					${p.colors
						.map((col) => {
							const rgb = hexToRgb(col.hex), cmyk = rgbToCmyk(rgb);
							const ink = luminance(col.hex) > 0.45 ? "#14110f" : "#fff";
							return `<button class="sw" data-copy="${col.hex}" style="--c:${col.hex};--ink:${ink}">
								<span class="sw-name">${esc(col.name)}</span>
								<span class="sw-code">${col.hex}</span>
								<span class="sw-sub">RGB ${rgb.join(" ")}</span>
								<span class="sw-sub">CMYK ${cmyk.join(" ")}</span>
							</button>`;
						})
						.join("")}
				</div>
			</section>
			<section class="d-sec">
				<h3>Mockup produk</h3>
				<div class="gallery">
					${p.mockups.map((k, i) => `<figure>${visual(p, k, i + 2)}<figcaption>${kindLabel[k] || k}</figcaption></figure>`).join("")}
					${extra.slice(p.mockups.length).map((_, j) => `<figure>${visual(p, "logo", 2 + p.mockups.length + j)}</figure>`).join("")}
				</div>
			</section>
			<div class="d-cta">
				<p>Mau brand dengan identitas serapi ini?</p>
				<a class="btn primary" target="_blank" rel="noopener" href="${waLink(`Halo Kak ${site.name.split(" ")[0]}, saya lihat karya ${p.name} di portofolio Kakak dan ingin buat yang serupa untuk usaha saya.`)}">Chat via WhatsApp</a>
			</div>`;

		setSeed(seedOf(p));
		if (!dlg.open) dlg.showModal();
		dlg.scrollTop = 0;
		if (push) history.pushState({ id }, "", `#karya/${id}`);
	}

	function initDetail() {
		const dlg = $("[data-detail]");
		$("[data-close]").addEventListener("click", () => dlg.close());
		dlg.addEventListener("click", (e) => {
			if (e.target === dlg) dlg.close();
			const sw = e.target.closest("[data-copy]");
			if (sw) {
				navigator.clipboard?.writeText(sw.dataset.copy).then(
					() => toast(`${sw.dataset.copy} disalin`),
					() => toast(sw.dataset.copy),
				);
			}
		});
		dlg.addEventListener("close", () => {
			setSeed(baseSeed);
			if (location.hash.startsWith("#karya/")) history.pushState(null, "", "#karya");
		});
		const fromHash = () => {
			const m = location.hash.match(/^#karya\/(.+)$/);
			if (m) openDetail(decodeURIComponent(m[1]), false);
			else if (dlg.open) dlg.close();
		};
		addEventListener("popstate", fromHash);
		fromHash();
	}

	/* ---------- reveal on scroll ---------- */
	function initReveal() {
		if (reduceMotion) return;
		const io = new IntersectionObserver(
			(entries) =>
				entries.forEach((e) => {
					if (e.isIntersecting) {
						e.target.classList.add("in");
						io.unobserve(e.target);
					}
				}),
			{ rootMargin: "0px 0px -10% 0px" },
		);
		$$(".sec-head, .card-li, .pkg, .steps li").forEach((el) => {
			el.classList.add("reveal");
			io.observe(el);
		});
	}

	/* ---------- boot ---------- */
	Promise.all([
		fetch("data/site.json").then((r) => r.json()),
		fetch("data/projects.json").then((r) => r.json()),
	])
		.then(([s, p]) => {
			site = s;
			projects = p;
			fillSite();
			heroArt();
			renderGrid();
			initFilters();
			initDetail();
			initReveal();
		})
		.catch((err) => {
			console.error(err);
			$("[data-grid]").innerHTML =
				'<li class="error">Karya belum bisa dimuat. Muat ulang halaman, atau buka lewat server (bukan file langsung).</li>';
		});
})();
