/*
 * Placeholder visuals drawn from each project's data (logo shape + colors).
 * When real photos are added to a project's "images" array in
 * data/projects.json, the site shows those instead of these drawings.
 */
(function () {
	const esc = (s) =>
		String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

	// Logo icon shapes on a 100x100 canvas.
	function markShape(shape, fg, accent) {
		switch (shape) {
			case "sun":
				return `<circle cx="50" cy="58" r="24" fill="${accent}"/>
					<rect x="14" y="58" width="72" height="30" fill="${fg}"/>
					<g stroke="${accent}" stroke-width="5" stroke-linecap="round">
					<path d="M50 18v10M22 30l7 7M78 30l-7 7M10 58h8M82 58h8"/></g>
					<rect x="14" y="66" width="72" height="5" rx="2.5" fill="${accent}" opacity=".6"/>`;
			case "leaf":
				return `<path d="M50 10C78 26 86 58 50 90 14 58 22 26 50 10Z" fill="${fg}"/>
					<path d="M50 22v62" stroke="${accent}" stroke-width="5" stroke-linecap="round"/>
					<path d="M50 44l-14-10M50 60l16-12M50 74l-12-8" stroke="${accent}" stroke-width="4" stroke-linecap="round"/>`;
			case "basket":
				return `<path d="M30 40a20 20 0 0 1 40 0" fill="none" stroke="${fg}" stroke-width="7" stroke-linecap="round"/>
					<path d="M12 40h76l-9 44H21Z" fill="${fg}"/>
					<path d="M28 52l4 22M50 52v22M72 52l-4 22" stroke="${accent}" stroke-width="5" stroke-linecap="round"/>`;
			case "lens":
				return `<circle cx="50" cy="50" r="38" fill="none" stroke="${fg}" stroke-width="8"/>
					<circle cx="50" cy="50" r="20" fill="${accent}"/>
					<path d="M38 66V34l24 32V34" fill="none" stroke="${fg}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/>`;
			case "drop":
				return `<path d="M50 8C66 32 80 46 80 62a30 30 0 0 1-60 0c0-16 14-30 30-54Z" fill="${fg}"/>
					<circle cx="50" cy="62" r="17" fill="${accent}"/>
					<path d="M50 45v34M33 62h34M38 50l24 24M62 50 38 74" stroke="${fg}" stroke-width="3"/>`;
			case "kawung":
				return `<g fill="${fg}"><ellipse cx="50" cy="26" rx="13" ry="22"/><ellipse cx="50" cy="74" rx="13" ry="22"/>
					<ellipse cx="26" cy="50" rx="22" ry="13"/><ellipse cx="74" cy="50" rx="22" ry="13"/></g>
					<circle cx="50" cy="50" r="7" fill="${accent}"/>
					<g fill="${accent}"><circle cx="50" cy="26" r="4"/><circle cx="50" cy="74" r="4"/><circle cx="26" cy="50" r="4"/><circle cx="74" cy="50" r="4"/></g>`;
			default:
				return `<rect x="10" y="10" width="80" height="80" rx="24" fill="${fg}"/>`;
		}
	}

	function mark(p, x, y, size, fg, accent) {
		const s = size / 100;
		return `<g transform="translate(${x} ${y}) scale(${s})">${markShape(p.mark.shape, fg, accent)}</g>`;
	}

	const lum = (hex) => {
		const n = parseInt(hex.slice(1), 16);
		return 0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255);
	};
	// a = main color, b = darkest (ink), light = lightest, d = the remaining accent.
	const C = (p) => {
		const hexes = p.colors.map((c) => c.hex);
		const a = hexes[0];
		const rest = hexes.slice(1).sort((x, y) => lum(x) - lum(y));
		const b = rest[0];
		const light = rest[rest.length - 1];
		const d = rest.length > 2 ? rest[1] : b;
		return { a, b, light, d };
	};

	const svg = (body, label, vb = "0 0 400 300") =>
		`<svg viewBox="${vb}" role="img" aria-label="${esc(label)}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;

	const word = (p, x, y, size, fill, anchor = "middle") =>
		`<text x="${x}" y="${y}" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="${size}" fill="${fill}" text-anchor="${anchor}" letter-spacing="-.02em">${esc(p.name)}</text>`;

	const M = {
		logo(p) {
			const c = C(p);
			return svg(
				`<rect width="400" height="300" fill="${c.light}"/>
				${mark(p, 150, 52, 100, c.b, c.a)}
				${word(p, 200, 210, 34, c.b)}
				<text x="200" y="238" font-family="Plus Jakarta Sans, sans-serif" font-size="13" font-weight="600" fill="${c.a}" text-anchor="middle" letter-spacing=".3em">${esc(p.client.toUpperCase())}</text>`,
				`Logo ${p.name}`,
			);
		},
		cup(p) {
			const c = C(p);
			return svg(
				`<rect width="400" height="300" fill="${c.light}"/>
				<ellipse cx="200" cy="276" rx="80" ry="10" fill="#000" opacity=".12"/>
				<path d="M140 70h120l-14 200h-92Z" fill="#fff"/>
				<path d="M140 70h120l-2 24H142Z" fill="${c.d}" opacity=".12"/>
				<rect x="132" y="52" width="136" height="22" rx="8" fill="${c.b}"/>
				<rect x="146" y="40" width="108" height="16" rx="6" fill="${c.b}"/>
				<path d="M145 130h110l-6 88H151Z" fill="${c.a}"/>
				${mark(p, 176, 142, 48, c.light, c.b)}
				<text x="200" y="208" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="13" fill="${c.light}" text-anchor="middle">${esc(p.name)}</text>`,
				`Mockup gelas ${p.name}`,
			);
		},
		signbox(p) {
			const c = C(p);
			return svg(
				`<rect width="400" height="300" fill="${c.d}"/>
				<g opacity=".18" stroke="${c.light}">${Array.from({ length: 8 }, (_, i) => `<path d="M0 ${i * 40 + 20}h400"/>`).join("")}</g>
				<rect x="56" y="134" width="40" height="10" fill="#888"/>
				<circle cx="190" cy="140" r="98" fill="${c.a}" stroke="${c.b}" stroke-width="10"/>
				<circle cx="190" cy="140" r="98" fill="url(#glow-${p.id})"/>
				<defs><radialGradient id="glow-${p.id}"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
				${mark(p, 152, 78, 76, c.light, c.b)}
				${word(p, 190, 186, 20, c.light)}
				<rect x="96" y="134" width="6" height="10" fill="#666"/>`,
				`Mockup sign box ${p.name}`,
			);
		},
		tote(p) {
			const c = C(p);
			return svg(
				`<rect width="400" height="300" fill="${c.b}"/>
				<path d="M160 96c0-60 80-60 80 0" fill="none" stroke="${c.light}" stroke-width="10" opacity=".9"/>
				<path d="M118 96h164l10 184H108Z" fill="${c.light}"/>
				<path d="M118 96h164l1 14H117Z" fill="#000" opacity=".06"/>
				${mark(p, 165, 140, 70, c.b, c.a)}
				${word(p, 200, 244, 18, c.b)}`,
				`Mockup tote bag ${p.name}`,
			);
		},
		tshirt(p) {
			const c = C(p);
			return svg(
				`<rect width="400" height="300" fill="${c.light}"/>
				<path d="M150 40l-70 36 22 46 30-14v172h136V108l30 14 22-46-70-36c-6 18-24 28-50 28s-44-10-50-28Z" fill="${c.b}"/>
				<path d="M150 40c6 18 24 28 50 28s44-10 50-28" fill="none" stroke="#000" stroke-opacity=".2" stroke-width="4"/>
				${mark(p, 232, 100, 34, c.a, c.light)}`,
				`Mockup kaos ${p.name}`,
			);
		},
		stationery(p) {
			const c = C(p);
			return svg(
				`<rect width="400" height="300" fill="${c.a}"/>
				<g transform="rotate(-8 150 150)">
					<rect x="70" y="40" width="160" height="220" rx="3" fill="#fff"/>
					${mark(p, 86, 56, 26, c.b, c.a)}
					<g fill="${c.b}" opacity=".18"><rect x="86" y="110" width="128" height="5"/><rect x="86" y="124" width="110" height="5"/><rect x="86" y="138" width="120" height="5"/><rect x="86" y="152" width="90" height="5"/></g>
					<rect x="70" y="246" width="160" height="14" fill="${c.b}"/>
				</g>
				<g transform="rotate(6 290 190)">
					<rect x="214" y="150" width="150" height="88" rx="6" fill="${c.b}"/>
					${mark(p, 228, 166, 30, c.light, c.a)}
					<text x="228" y="222" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="13" fill="${c.light}">${esc(p.name)}</text>
				</g>`,
				`Mockup stationery ${p.name}`,
			);
		},
		palette(p) {
			const w = 400 / p.colors.length;
			return svg(
				p.colors
					.map(
						(col, i) =>
							`<rect x="${i * w}" width="${w + 1}" height="300" fill="${col.hex}"/>`,
					)
					.join(""),
				`Palet warna ${p.name}`,
			);
		},
	};

	window.Mockups = { draw: M, mark, markShape, roles: C };
})();
