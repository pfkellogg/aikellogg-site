/* The radial survey chart, after Patrick Kellogg's DVP D3 Survey Charts (SurveyChart), for AIKellogg Enhanced
 * Surveys for LearnDash. It follows the survey's category tree (as many levels as it has): the top categories in the outer,
 * coloured ring, their sub-categories in the next ring in, and so on; the innermost categories are slices filled
 * from the centre to their score (0-100). Hover any slice or ring for its score; "View the survey" shows the
 * questions behind it. Needs D3 v7.
 *
 * Data: [{ name, color, value (0-100 or null), meta: { band, change, note }, questionsAnswers: [{question, answer}],
 *          children: [ …the same, any depth… ] }] */
(function (w) {
	'use strict';
	const A = (w.AIKES = w.AIKES || {});
	const esc = (s) => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

	/** Black or white text, whichever reads better on a colour. */
	const ink = (hex) => {
		const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
		if (!m) return 'currentColor';
		const n = parseInt(m[1], 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
		return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? '#1d1a17' : '#ffffff';
	};

	class SurveyChart {
		constructor({ el, labels }) {
			if (!el) return;
			this.el = el;
			this.labels = Object.assign({ change: 'Change', view: 'View the survey', noScore: 'not answered' }, labels || {});
			['resize', 'entered', 'left', 'clicked', 'showSurvey', 'hideSurvey'].forEach((f) => { this[f] = this[f].bind(this); });
			this.init();
		}

		init() {
			this.id = this.el.id || `aikesChart${w.crypto && w.crypto.randomUUID ? w.crypto.randomUUID().slice(0, 8) : +new Date()}`;
			this.tau = Math.PI * 2;
			this.deg = (rad) => (rad / this.tau) * 360;
			this.margin = 1;
			this.r = d3.scaleLinear().domain([0, 100]).clamp(true);
			this.grown = false;
			this.container = d3.select(this.el).append('div').attr('class', 'survey-chart');
			this.svg = this.container.append('svg').attr('class', 'chart-svg');
			this.tooltip = this.container.append('div').attr('class', 'chart-tooltip')
				.on('click', this.clicked)
				.on('pointerenter', () => this.tooltip.classed('is-visible', true))
				.on('pointerleave', () => this.tooltip.classed('is-visible', false));
			this.modal = this.container.append('div').attr('class', 'chart-modal');
			this.modalDialog = this.modal.append('div').attr('class', 'chart-modal-dialog').attr('role', 'dialog');
			this.modalDialog.append('button').attr('class', 'close-modal').attr('aria-label', 'Close').on('click', this.hideSurvey);
			this.modalBody = this.modalDialog.append('div').attr('class', 'chart-modal-body');
			this.ro = new ResizeObserver(this.resize);
			this.ro.observe(this.container.node());
		}

		/** Ring widths by level (the top level's ring holds the top categories), from the chart's size. */
		resize() {
			this.width = this.container.node().clientWidth;
			if (!this.width) return;
			this.height = this.width;
			this.maxRadius = this.width / 2 - this.margin;
			// ring widths and type size by the chart's size; every level keeps its names (small charts: smaller type)
			const s = this.width >= 960 ? [36, 60, 56, 16] : this.width >= 760 ? [32, 54, 50, 14] : this.width >= 520 ? [28, 46, 42, 12] : this.width >= 380 ? [24, 34, 32, 10] : [22, 28, 26, 9];
			this.ringBase = [s[0], s[1], s[2]];
			this.fontSize = s[3];
			this.innerLabels = true;
			this.svg.attr('width', this.width).attr('height', this.height).attr('viewBox', [-this.width / 2, -this.height / 2, this.width, this.height]);
			if (this.data) this.render();
		}

		/** Each category's ring (by its level) and the slices' radius. */
		layout() {
			// rings by level: the first two as set, every deeper one like the third; if they would leave the slices less
			// than 40% of the radius, the levels below the top share what is left (so any depth fits)
			const want = [];
			for (let lv = 0; lv < this.levels; lv++) want.push(this.ringBase[Math.min(lv, 2)]);
			const room = this.maxRadius * 0.6;
			const total = want.reduce((a, b) => a + b, 0);
			if (total > room && this.levels > 1) {
				const k = Math.max(0.15, (room - want[0]) / (total - want[0]));
				for (let lv = 1; lv < this.levels; lv++) want[lv] = Math.max(10, want[lv] * k);
			}
			this.ringWidth = want;
			let outer = this.maxRadius;
			this.ring = [];
			for (let lv = 0; lv < this.levels; lv++) {
				this.ring.push({ outer, inner: outer - this.ringWidth[lv] });
				outer -= this.ringWidth[lv];
			}
			this.r.range([0, outer]);
		}

		render() {
			this.layout();
			this.renderTicks();
			this.renderSlices();
			this.renderRings();
			this.renderSpokes();
			this.renderRingEdges();
		}

		renderTicks() {
			this.svg.selectAll('.score-ticks').data([0]).join((e) => e.append('g').attr('class', 'score-ticks'))
				.selectAll('.score-tick').data([20, 40, 60, 80]).join((e) => e.append('circle').attr('class', 'score-tick'))
				.attr('r', (d) => this.r(d));
		}

		/** The innermost categories: slices filled from the centre to their score. */
		renderSlices() {
			const arcFor = (d, v) => d3.arc()({ innerRadius: 0, outerRadius: this.r(v), startAngle: d.startAngle, endAngle: d.endAngle });
			const g = this.svg.selectAll('.slices').data([0]).join((e) => e.append('g').attr('class', 'slices'))
				.selectAll('.slice').data(this.leaves, (d) => d.key)
				.join((e) => e.append('g').attr('class', 'slice')
					.call((s) => s.append('path').attr('class', 'slice-bg'))
					.call((s) => s.append('path').attr('class', 'slice-fg'))
					.on('pointerenter', this.entered).on('pointerleave', this.left))
				.attr('fill', (d) => d.fill);
			g.select('.slice-bg').attr('d', (d) => arcFor(d, 100));
			const fg = g.select('.slice-fg');
			if (this.grown) fg.attr('d', (d) => arcFor(d, +d.value || 0));
			else {
				// the first time: each slice grows out from the centre, one after another round the circle
				this.grown = true;
				fg.attr('d', (d) => arcFor(d, 0)).transition().delay((d, i) => 120 + i * 45).duration(900).ease(d3.easeCubicOut)
					.attrTween('d', (d) => { const it = d3.interpolate(0, +d.value || 0); return (k) => arcFor(d, it(k)); });
			}
		}

		/** The rings of category names: the top level coloured, the levels inside tinted with their colour. */
		renderRings() {
			const g = this.svg.selectAll('.rings').data([0]).join((e) => e.append('g').attr('class', 'rings'))
				.selectAll('.ring-cat').data(this.nodes, (d) => d.key)
				.join((e) => e.append('g').attr('class', 'ring-cat')
					.call((s) => s.append('path').attr('class', 'ring-arc'))
					.call((s) => s.append('g').attr('class', 'ring-label'))
					.on('pointerenter', this.entered).on('pointerleave', this.left))
				.attr('class', (d) => `ring-cat ring-level-${d.level + 1}`);
			g.select('.ring-arc')
				// (a category with nothing under it reaches down through the empty rings inside it)
				.attr('d', (d) => d3.arc()({ innerRadius: d.leaf ? this.ring[this.levels - 1].inner : this.ring[d.level].inner, outerRadius: this.ring[d.level].outer, startAngle: d.startAngle, endAngle: d.endAngle }))
				.attr('fill', (d) => d.fill)
				.attr('fill-opacity', (d) => (d.level === 0 ? 1 : 0.16));
			g.select('.ring-label').each((d, i, n) => {
				const show = d.level === 0 || this.innerLabels;
				const sel = d3.select(n[i]);
				if (!show) { sel.selectAll('*').remove(); return; }
				this.addLabel(sel, d, this.ring[d.level].inner, this.ring[d.level].outer, d.level === 0 ? ink(d.fill) : 'currentColor');
			});
		}

		/** Lines between categories: the top level's from the centre to the rim, the others to their own ring. */
		renderSpokes() {
			this.svg.selectAll('.spokes').data([0]).join((e) => e.append('g').attr('class', 'spokes'))
				.selectAll('.spoke').data(this.nodes.filter((d) => d.startAngle > 0 || d.level === 0), (d) => d.key)
				.join((e) => e.append('line').attr('class', 'spoke'))
				.classed('spoke--top', (d) => d.level === 0)
				.attr('x2', (d) => this.ring[d.level].outer)
				.attr('transform', (d) => `rotate(${this.deg(d.startAngle - this.tau / 4)})`);
		}

		renderRingEdges() {
			const radii = [this.r.range()[1]].concat(this.ring.map((r) => r.outer));
			this.svg.selectAll('.ring-edges').data([0]).join((e) => e.append('g').attr('class', 'ring-edges'))
				.selectAll('.ring-edge').data(radii).join((e) => e.append('circle').attr('class', 'ring-edge'))
				.attr('r', (d) => d);
		}

		/** A name written along its arc, wrapped onto as many lines as it needs. */
		addLabel(g, d, innerRadius, outerRadius, fill) {
			g.selectAll('*').remove();
			const maxWidth = ((innerRadius + outerRadius) / 2) * (d.endAngle - d.startAngle) * 0.92;
			// the type shrinks (down to 8px) until the longest word fits the slice
			const probe = g.append('text');
			let size = this.fontSize;
			const longest = String(d.name).split(/\s+/).reduce((a, b) => (b.length > a.length ? b : a), '');
			probe.attr('font-size', size).text(longest);
			while (size > 8 && probe.node().getComputedTextLength() > maxWidth) { size -= 1; probe.attr('font-size', size); }
			probe.remove();
			const lineHeight = size * 1.25;
			const lines = [];
			let line = [], word;
			const words = String(d.name).split(/\s+/).reverse();
			const text = g.append('text').attr('font-size', size);
			while ((word = words.pop())) {
				line.push(word);
				text.text(line.join(' '));
				if (text.node().getComputedTextLength() > maxWidth) {
					if (line.length === 1) { lines.push(line); text.text(''); line = []; }
					else { line.pop(); lines.push(line); text.text(line.join(' ')); line = [word]; }
				}
			}
			if (line.length) lines.push(line);
			// what doesn't fit the ring's depth, or the slice's width even at 8px, ends with "…" (hover shows it all)
			const fits = Math.max(1, Math.floor((outerRadius - innerRadius) / lineHeight));
			let shown = lines.slice(0, fits).map((e) => e.join(' '));
			if (lines.length > fits) shown[fits - 1] += '…';
			shown = shown.map((txt) => {
				text.text(txt);
				while (txt.length > 2 && text.node().getComputedTextLength() > maxWidth) { txt = txt.replace(/…$/, '').slice(0, -1) + '…'; text.text(txt); }
				return txt;
			});
			text.remove();
			const data = shown.map((txt, i, all) => ({ id: `${d.key}-label-${i}`, line: txt, offset: all.length > 1 ? (all.length - 1) / 2 - i : 0 }));
			// on the lower half the text would read upside down: it runs the other way there
			const mid = (d.startAngle + d.endAngle) / 2;
			const flip = mid > this.tau / 4 && mid < (this.tau * 3) / 4;
			data.forEach((e) => {
				const pr = (innerRadius + outerRadius) / 2 + (flip ? -e.offset : e.offset) * lineHeight;
				const a0 = flip ? d.endAngle : d.startAngle, a1 = flip ? d.startAngle : d.endAngle;
				const p = (a) => [pr * Math.sin(a), -pr * Math.cos(a)];
				const [x0, y0] = p(a0), [x1, y1] = p(a1);
				const large = Math.abs(a1 - a0) > Math.PI ? 1 : 0;
				g.append('path').style('display', 'none').attr('id', e.id).attr('d', `M${x0},${y0}A${pr},${pr} 0 ${large} ${flip ? 0 : 1} ${x1},${y1}`);
			});
			g.selectAll('text').data(data).join('text').attr('text-anchor', 'middle')
				.append('textPath').attr('href', (e) => `#${e.id}`).attr('startOffset', '50%').attr('fill', fill).attr('font-size', size)
				.append('tspan').attr('dy', '0.32em').text((e) => e.line);
		}

		pointRadial(a, r) { return [r * Math.sin(a), -r * Math.cos(a)]; }

		clicked(event) {
			if (event.target.tagName !== 'BUTTON') return;
			this.showSurvey(this.tooltip.datum());
		}

		entered(event, d) {
			this.tooltip.datum(d).html(this.tooltipContent(d)).classed('is-visible', true);
			const { width, height } = this.tooltip.node().getBoundingClientRect();
			const a = (d.startAngle + d.endAngle) / 2;
			const r = d.leaf ? this.r(+d.value || 0) : this.ring[d.level].inner;
			let [x, y] = this.pointRadial(a, r);
			if (a > this.tau / 2) x -= width;
			if (a < this.tau / 4 || a > (this.tau / 4) * 3) y -= height;
			x = Math.max(0, Math.min(this.width - width, x + this.width / 2));
			y = Math.max(0, Math.min(this.height - height, y + this.height / 2));
			this.tooltip.style('transform', `translate(${x}px,${y}px)`);
		}

		left() { this.tooltip.classed('is-visible', false); }
		showSurvey(d) { this.modal.classed('is-visible', true); this.modalBody.html(this.surveyContent(d)); }
		hideSurvey() { this.modal.classed('is-visible', false); }

		head(d) {
			const top = d.path[0];
			const rest = d.path.slice(1);
			return `<div class="chart-cat-top" style="background:${esc(top.fill)};color:${ink(top.fill)}">${esc(top.name)}</div>${rest.map((p) => `<div class="chart-cat-name">${esc(p.name)}</div>`).join('<span class="chart-cat-sep">›</span>')}`;
		}

		tooltipContent(d) {
			const m = d.meta || {};
			const has = d.value !== null && d.value !== undefined && !isNaN(+d.value);
			return `
				<div class="chart-cat-path">${this.head(d)}</div>
				<div class="chart-cat-value">${has ? Math.round(+d.value) + '%' : esc(this.labels.noScore)}</div>
				${m.band ? `<div class="chart-cat-band" style="--b:${esc(m.bandColor || '#888')}">${esc(m.band)}</div>` : ''}
				${m.note ? `<div class="chart-cat-note">${esc(m.note)}</div>` : ''}
				${m.change ? `<div class="chart-cat-change">${esc(this.labels.change)}: ${esc(m.change)}</div>` : ''}
				${d.questionsAnswers && d.questionsAnswers.length ? `<div><button class="view-survey">${esc(this.labels.view)}</button></div>` : ''}`;
		}

		surveyContent(d) {
			return `<div class="chart-cat-path">${this.head(d)}</div>
				${(d.questionsAnswers || []).map(({ question, answer }) => `<div class="question-answer"><div>${esc(question)}</div><div><b>${esc(answer)}</b></div></div>`).join('')}`;
		}

		/** The tree, laid out: each category an equal share of its parent's angle; the innermost ones are slices. */
		updateData(data) {
			this.nodes = [];
			this.leaves = [];
			this.levels = 1;
			const place = (list, start, end, level, path, fill) => {
				const keep = list;
				keep.forEach((n, i) => {
					const span = (end - start) / keep.length;
					const node = Object.assign({}, n, {
						key: `${this.id}-${path.map((p) => p.idx).join('-')}${path.length ? '-' : ''}${i}`,
						idx: i, level, startAngle: start + i * span, endAngle: start + (i + 1) * span,
						fill: n.color || fill,
					});
					node.path = path.concat([node]);
					this.levels = Math.max(this.levels, level + 1);
					this.nodes.push(node);
					const kids = (n.children || []).filter((c) => c);
					if (kids.length) place(kids, node.startAngle, node.endAngle, level + 1, node.path, node.fill);
					else { node.leaf = true; this.leaves.push(node); }
				});
			};
			place(data || [], 0, this.tau, 0, [], '#b8862e');
			this.data = data;
			if (this.width) this.render();
		}
	}

	A.SurveyChart = SurveyChart;
})(window);
