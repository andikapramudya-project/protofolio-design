(function () {
	const $ = (s, r = document) => r.querySelector(s);
	const $$ = (s, r = document) => [...r.querySelectorAll(s)];
	const root = document.documentElement;
	const esc = (s) =>
		String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
	const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
	const store = {
		get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
		set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
	};

	let site = {};
	let projects = [];
	let baseSeed = getComputedStyle(root).getPropertyValue("--seed").trim();
	let current = null; // id of the open project
	let liked = new Set(store.get("liked", []));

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
			requestAnimationFrame(() => {
				const meta = $('meta[name="theme-color"]');
				if (meta) meta.content = getComputedStyle(document.body).backgroundColor;
			});
		}, 40);
	}

	/* ---------- theme toggle ---------- */
	function initTheme() {
		const btn = $("[data-theme-toggle]");
		const isDark = () =>
			root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
		btn.addEventListener("click", () => {
			const next = isDark() ? "light" : "dark";
			const apply = () => {
				root.dataset.theme = next;
				store.set("theme", next);
				localStorage.setItem("theme", next);
			};
			if (document.startViewTransition && !reduceMotion) document.startViewTransition(apply);
			else apply();
		});
	}

	/* ---------- toast ---------- */
	let toastTimer;
	function toast(msg) {
		const t = $("[data-toast]");
		const dlg = $("[data-detail]");
		const host = dlg && dlg.open ? dlg : document.body;
		if (t.parentNode !== host) host.appendChild(t);
		t.textContent = msg;
		t.classList.add("show");
		clearTimeout(toastTimer);
		toastTimer = setTimeout(() => t.classList.remove("show"), 1800);
	}

	/* ---------- site info ---------- */
	const firstName = () => site.name.split(" ")[0];
	const waLink = (msg) =>
		`https://wa.me/${site.whatsapp}?text=${encodeURIComponent(msg || site.whatsappMessage)}`;

	function avatarHtml() {
		return site.photo
			? `<img src="${esc(site.photo)}" alt="" />`
			: `<span>${esc(site.initials)}</span>`;
	}

	function fillSite() {
		if (site.seed) {
			baseSeed = site.seed;
			root.style.setProperty("--seed", site.seed);
		}
		$$("[data-name]").forEach((el) => (el.textContent = site.name));
		$$("[data-initials]").forEach((el) => (el.textContent = site.initials));
		$$("[data-role]").forEach((el) => (el.textContent = site.role));
		$$("[data-city]").forEach((el) => (el.textContent = site.city));
		$$("[data-avatar]").forEach((el) => (el.innerHTML = avatarHtml()));
		$$("[data-avail]").forEach((el) => (el.hidden = !site.available));
		$$("[data-wa]").forEach((el) => {
			el.href = waLink();
			el.target = "_blank";
			el.rel = "noopener";
		});
		$$("[data-email]").forEach((el) => (el.href = `mailto:${site.email}`));
		$$("[data-instagram]").forEach((el) => (el.href = site.instagram));
		$$("[data-behance]").forEach((el) => (el.href = site.behance));
		$$("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));

		const statHtml = site.stats
			.map(
				(s) =>
					`<div><dt>${esc(s.label)}</dt><dd><span data-count="${s.value}">${reduceMotion ? s.value : 0}</span>${esc(s.suffix)}</dd></div>`,
			)
			.join("");
		$("[data-stats]").innerHTML = statHtml;
		$("[data-profile-stats]").innerHTML = statHtml;
		if (!reduceMotion) countUp(document);

		$("[data-bio]").innerHTML = (site.bio || []).map((p) => `<p>${esc(p)}</p>`).join("");
		$("[data-tools]").innerHTML = (site.tools || []).map((t) => `<li>${esc(t)}</li>`).join("");
		$("[data-clients]").innerHTML = projects
			.map(
				(p) =>
					`<li><button data-open="${p.id}" style="--brand:${seedOf(p)}"><svg viewBox="0 0 100 100" aria-hidden="true">${Mockups.markShape(p.mark.shape, "currentColor", "var(--brand)")}</svg>${esc(p.name)}</button></li>`,
			)
			.join("");

		$("[data-packages]").innerHTML = site.packages
			.map(
				(p) => `<article class="pkg${p.featured ? " featured" : ""}">
				${p.featured ? '<span class="badge">Paling dipilih</span>' : ""}
				<h3>${esc(p.name)}</h3>
				<p class="price">${esc(p.price)}</p>
				<p class="pkg-desc">${esc(p.desc)}</p>
				<ul>${p.items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>
				<a class="btn ${p.featured ? "primary" : "ghost"}" target="_blank" rel="noopener"
					href="${waLink(`Halo Kak ${firstName()}, saya tertarik dengan paket ${p.name}. Boleh tanya-tanya dulu?`)}">Pesan paket ${esc(p.name)}</a>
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
			const o = typeof img === "string" ? { src: img } : img;
			const alt = o.alt || `${p.name}: ${kindLabel[kind] || "karya"}`;
			const attrs = [
				`src="${esc(o.src)}"`,
				`alt="${esc(alt)}"`,
				o.srcset && `srcset="${esc(o.srcset)}"`,
				o.srcset && `sizes="${esc(o.sizes || "(min-width: 1100px) 1000px, 100vw")}"`,
				o.width && `width="${+o.width}"`,
				o.height && `height="${+o.height}"`,
			].filter(Boolean).join(" ");
			return `<img ${attrs} loading="lazy" decoding="async" />`;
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
			.map((p) => `<button style="--c:${seedOf(p)}" aria-label="Coba warna ${esc(p.name)}" data-seed="${seedOf(p)}"></button>`)
			.join("");
		ring.addEventListener("click", (e) => {
			const b = e.target.closest("[data-seed]");
			if (b) { baseSeed = b.dataset.seed; setSeed(baseSeed); }
		});
	}

	/* ---------- grid ---------- */
	const coverKind = (p) =>
		p.tags.includes("mockup") ? p.mockups[0] : p.tags.includes("signage") ? "signbox" : p.mockups[0] || "logo";
	const heart = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7.5-4.6-9.2-9.3C1.7 7.4 3.9 4.5 7 4.5c2 0 3.4 1.1 5 3 1.6-1.9 3-3 5-3 3.1 0 5.3 2.9 4.2 6.2C19.5 15.4 12 20 12 20Z"/></svg>`;

	function cardHtml(p, i) {
		return `<li class="card-li" data-id="${p.id}" style="--i:${i}">
			<button class="card" data-open="${p.id}" style="--brand:${seedOf(p)}">
				<span class="card-media">
					<span class="media-a">${visual(p, coverKind(p))}</span>
					<span class="media-b">${visual(p, "logo", 1)}</span>
					<span class="card-over"><span>${esc(p.name)}</span><span class="view">Lihat proyek →</span></span>
				</span>
				<span class="card-body">
					<span class="card-title">${esc(p.name)}</span>
					<span class="card-meta">${esc(p.client)} · ${esc(p.city)}</span>
					<span class="card-foot">
						<span class="dots" aria-hidden="true">${p.colors.map((c) => `<i style="background:${c.hex}"></i>`).join("")}</span>
						<span class="liked-mark${liked.has(p.id) ? " on" : ""}" data-liked-mark="${p.id}" aria-label="Disukai">${heart}</span>
					</span>
				</span>
			</button>
		</li>`;
	}

	function renderGrid() {
		const grid = $("[data-grid]");
		grid.innerHTML = projects.map(cardHtml).join("");
		const hoverSeed = (e) => {
			const card = e.target.closest("[data-open]");
			if (card) setSeed(seedOf(byId(card.dataset.open)));
		};
		grid.addEventListener("pointerover", hoverSeed);
		grid.addEventListener("focusin", hoverSeed);
		grid.addEventListener("pointerleave", () => current || setSeed(baseSeed));
		document.addEventListener("click", (e) => {
			const card = e.target.closest("[data-open]");
			if (card) openDetail(card.dataset.open);
		});
	}

	function initFilters() {
		const chips = $$("[data-filter]");
		const search = $("[data-search]");
		let filter = "all";
		const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

		const apply = () => {
			const q = norm(search.value.trim());
			let shown = 0;
			for (const li of $$(".card-li")) {
				const p = byId(li.dataset.id);
				const hay = norm([p.name, p.client, p.city, p.summary, ...p.colors.map((c) => c.name)].join(" "));
				const ok = (filter === "all" || p.tags.includes(filter)) && (!q || hay.includes(q));
				li.hidden = !ok;
				if (ok) shown++;
			}
			$("[data-count-label]").textContent = `${shown} dari ${projects.length} karya`;
			$("[data-empty]").hidden = shown > 0;
		};
		const run = (fn) => {
			if (document.startViewTransition && !reduceMotion) document.startViewTransition(fn);
			else fn();
		};

		chips.forEach((chip) =>
			chip.addEventListener("click", () => {
				filter = chip.dataset.filter;
				chips.forEach((c) => c.setAttribute("aria-pressed", String(c === chip)));
				run(apply);
			}),
		);
		search.addEventListener("input", apply);
		$("[data-reset]").addEventListener("click", () => {
			search.value = "";
			chips[0].click();
		});
		apply();
	}

	/* ---------- project viewer ---------- */
	const byId = (id) => projects.find((p) => p.id === id);
	const kindLabel = { cup: "Gelas take-away", signbox: "Sign box", tote: "Tote bag", tshirt: "Kaos / merchandise", stationery: "Stationery", logo: "Logo" };
	const tagLabel = { logo: "Logo", mockup: "Mockup produk", signage: "Sign box", merch: "Merchandise", stationery: "Stationery", color: "Color identity" };

	function detailHtml(p) {
		const r = Mockups.roles(p);
		const c = [r.a, r.b, r.light];
		const onDark = luminance(r.b) < 0.2 ? r.b : "#14110f";
		const extra = p.images && p.images.length > 2 + p.mockups.length ? p.images.slice(2 + p.mockups.length) : [];
		const idx = projects.indexOf(p);
		const more = projects.filter((x) => x !== p).slice(0, 3);
		const tools = p.tools || site.tools || [];

		return `
			<article class="v-doc">
				<header class="v-head">
					<p class="eyebrow">${esc(p.client)} · ${esc(p.city)} · ${p.year}</p>
					<h2>${esc(p.name)}</h2>
					<p class="lead">${esc(p.summary)}</p>
				</header>

				<div class="v-media">
					<figure class="v-full">${visual(p, "logo", 1)}</figure>

					<section class="v-block v-text">
						<h3>Cerita di balik logo</h3>
						<p>${esc(p.story)}</p>
					</section>

					<figure class="v-full variants">
						<div style="background:${c[2]}"><svg viewBox="0 0 100 100">${Mockups.markShape(p.mark.shape, c[1], c[0])}</svg><figcaption style="color:${c[1]}">Latar terang</figcaption></div>
						<div style="background:${onDark}"><svg viewBox="0 0 100 100">${Mockups.markShape(p.mark.shape, c[2], c[0])}</svg><figcaption style="color:${c[2]}">Latar gelap</figcaption></div>
						<div style="background:${c[0]}"><svg viewBox="0 0 100 100">${Mockups.markShape(p.mark.shape, c[2], c[1])}</svg><figcaption style="color:${c[2]}">Warna utama</figcaption></div>
					</figure>

					<section class="v-block">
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

					${p.mockups.map((k, i) => `<figure class="v-full">${visual(p, k, i + 2)}<figcaption>${kindLabel[k] || k}</figcaption></figure>`).join("")}
					${extra.map((_, j) => `<figure class="v-full">${visual(p, "logo", 2 + p.mockups.length + j)}</figure>`).join("")}
				</div>

				<footer class="v-info">
					<div class="v-appreciate">
						<button class="like-big" data-like aria-pressed="${liked.has(p.id)}">${heart}<span>${liked.has(p.id) ? "Disukai" : "Suka karya ini"}</span></button>
						<p>${esc(p.name)} · ${p.year}</p>
					</div>
					<div class="v-meta">
						<div><h4>Kategori</h4><ul class="tags">${p.tags.map((t) => `<li>${tagLabel[t] || t}</li>`).join("")}</ul></div>
						<div><h4>Tools</h4><ul class="tags">${tools.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></div>
					</div>
					<div class="d-cta">
						<p>Mau brand dengan identitas serapi ini?</p>
						<a class="btn primary" target="_blank" rel="noopener" href="${waLink(`Halo Kak ${firstName()}, saya lihat karya ${p.name} di portofolio Kakak dan ingin buat yang serupa untuk usaha saya.`)}">Chat via WhatsApp</a>
					</div>
					<section class="v-more">
						<div class="v-more-head">
							<h3>Karya lain dari <span>${esc(site.name)}</span></h3>
							<span class="v-pos">${idx + 1} / ${projects.length}</span>
						</div>
						<ul class="grid small">${more.map(cardHtml).join("")}</ul>
					</section>
				</footer>
			</article>`;
	}

	function syncLike(id) {
		const on = liked.has(id);
		$$("[data-detail] [data-like]").forEach((b) => {
			b.setAttribute("aria-pressed", String(on));
			const label = b.querySelector("span:not(.sr)");
			if (label) label.textContent = on ? "Disukai" : "Suka karya ini";
		});
		$$(`[data-liked-mark="${id}"]`).forEach((m) => m.classList.toggle("on", on));
	}

	function openDetail(id, push = true) {
		const p = byId(id);
		if (!p) return;
		const dlg = $("[data-detail]");
		const render = () => {
			current = id;
			$("[data-v-title]").textContent = p.name;
			$("[data-detail-body]").innerHTML = detailHtml(p);
			syncLike(id);
			dlg.scrollTop = 0;
		};
		setSeed(seedOf(p));
		if (dlg.open && document.startViewTransition && !reduceMotion) document.startViewTransition(render);
		else render();
		if (!dlg.open) {
			dlg.showModal();
			document.body.classList.add("locked");
		}
		if (push) history.pushState({ id }, "", `#karya/${id}`);
	}

	function step(dir) {
		if (!current) return;
		const i = projects.findIndex((p) => p.id === current);
		openDetail(projects[(i + dir + projects.length) % projects.length].id);
	}

	function initDetail() {
		const dlg = $("[data-detail]");
		$("[data-close]").addEventListener("click", () => dlg.close());
		$("[data-prev]").addEventListener("click", () => step(-1));
		$("[data-next]").addEventListener("click", () => step(1));
		dlg.addEventListener("keydown", (e) => {
			if (e.target.matches("input, textarea")) return;
			if (e.key === "ArrowLeft") step(-1);
			if (e.key === "ArrowRight") step(1);
		});
		dlg.addEventListener("click", (e) => {
			const sw = e.target.closest("[data-copy]");
			if (sw) {
				navigator.clipboard?.writeText(sw.dataset.copy).then(
					() => toast(`${sw.dataset.copy} disalin`),
					() => toast(sw.dataset.copy),
				);
			}
			if (e.target.closest("[data-like]") && current) {
				liked.has(current) ? liked.delete(current) : liked.add(current);
				store.set("liked", [...liked]);
				syncLike(current);
				if (liked.has(current)) toast("Ditandai sebagai favorit");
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
			document.body.classList.remove("locked");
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
		if (reduceMotion || !("IntersectionObserver" in window)) return;
		const io = new IntersectionObserver(
			(entries) =>
				entries.forEach((e) => {
					if (e.isIntersecting) {
						e.target.classList.add("in");
						io.unobserve(e.target);
					}
				}),
			{ rootMargin: "0px 0px -8% 0px" },
		);
		$$("main .sec-head, main .card-li, .pkg, .steps li, .profile").forEach((el) => {
			el.classList.add("reveal");
			io.observe(el);
		});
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
