// Parte 3 — diálogo único "Registrar": estudo, questões e erros na mesma tela.
// Novos registros usam este diálogo; editar um lançamento já existente continua usando o diálogo original.
(function () {
  const esc = mpEscapeHtml;
  const REASONS = ['Falta de atenção', 'Não sabia'];
  const shortDate = d => fmt(d).slice(0, 5);
  const openLegacy = logQuestions;

  // ---------- Campo de busca no lugar de listas enormes ----------
  // Esconde o <select> (que continua guardando o valor) e mostra um campo para digitar,
  // com sugestões filtradas. O restante do app continua lendo/gravando select.value normalmente.
  window.mpSearchSelect = function (select, opts = {}) {
    if (!select || select.dataset.searchable) return;
    select.dataset.searchable = '1';
    const placeholder = opts.placeholder || 'Digite para buscar…';
    const noun = opts.noun || 'resultado';
    const MAX = opts.max || 30;
    const norm = x => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const uid = 'ss_' + Math.random().toString(36).slice(2, 8);

    const wrap = document.createElement('div');
    wrap.className = 'ss-wrap';
    const input = document.createElement('input');
    input.type = 'text'; input.className = 'ss-input'; input.autocomplete = 'off';
    input.placeholder = placeholder;
    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-autocomplete', 'list');
    input.setAttribute('aria-expanded', 'false');
    input.setAttribute('aria-controls', uid);
    const list = document.createElement('div');
    list.className = 'ss-list'; list.id = uid; list.hidden = true;
    list.setAttribute('role', 'listbox');
    wrap.append(input, list);
    select.before(wrap);
    select.style.display = 'none';
    select.tabIndex = -1;

    const label = () => select.value ? (select.selectedOptions[0]?.text || '') : '';
    const sync = () => { input.value = label(); };
    // Quando o app muda o valor por código, o texto do campo acompanha.
    const desc = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
    Object.defineProperty(select, 'value', {
      configurable: true,
      get() { return desc.get.call(select); },
      set(v) { desc.set.call(select, v); sync(); }
    });
    sync();

    let shown = [], active = -1;
    const isOpen = () => !list.hidden;
    const close = () => { list.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); };
    const open = () => { list.hidden = false; input.setAttribute('aria-expanded', 'true'); };
    const paintActive = () => {
      [...list.querySelectorAll('.ss-opt')].forEach((el, i) => {
        el.classList.toggle('on', i === active);
        el.setAttribute('aria-selected', i === active ? 'true' : 'false');
        if (i === active) { input.setAttribute('aria-activedescendant', el.id); el.scrollIntoView?.({ block: 'nearest' }); }
      });
    };
    function render() {
      const raw = input.value.trim();
      const query = norm(raw === label().trim() ? '' : raw);
      list.innerHTML = '';
      shown = [];
      if (!query) {
        list.innerHTML = `<div class="ss-hint">Digite o nome para buscar.</div>`;
        active = -1; return;
      }
      const words = query.split(/\s+/).filter(Boolean);
      const all = [...select.options].filter(o => o.value !== '').map(o => ({ v: o.value, t: o.text, n: norm(o.text) }))
        .filter(o => words.every(w => o.n.includes(w)))
        .sort((a, b) => (b.n.startsWith(query) - a.n.startsWith(query)) || a.t.localeCompare(b.t, 'pt-BR'));
      shown = all.slice(0, MAX);
      list.innerHTML = shown.map((o, i) => `<div class="ss-opt" role="option" id="${uid}_${i}" data-v="${mpEscapeHtml(o.v)}">${mpEscapeHtml(o.t)}</div>`).join('')
        + (all.length > MAX ? `<div class="ss-hint">Mais ${all.length - MAX} ${noun}s. Continue digitando para refinar.</div>` : '')
        + (!all.length ? `<div class="ss-hint">Nenhum ${noun} encontrado.</div>` : '');
      active = shown.length ? 0 : -1;
      paintActive();
    }
    function choose(v) {
      select.value = v;
      select.dispatchEvent(new Event('change', { bubbles: true }));
      close();
    }
    input.addEventListener('focus', () => { input.select(); render(); open(); });
    input.addEventListener('input', () => { render(); open(); });
    input.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (!isOpen()) { render(); open(); }
        if (shown.length) { active = (active + (e.key === 'ArrowDown' ? 1 : -1) + shown.length) % shown.length; paintActive(); }
      } else if (e.key === 'Enter') {
        if (isOpen() && shown[active]) { e.preventDefault(); choose(shown[active].v); }
      } else if (e.key === 'Escape' && isOpen()) {
        e.preventDefault(); e.stopPropagation(); close(); sync();
      }
    });
    input.addEventListener('blur', () => {
      close();
      if (!input.value.trim()) {
        if (select.value !== '') { select.value = ''; select.dispatchEvent(new Event('change', { bubbles: true })); }
      } else sync();
    });
    // mousedown (e não click) para escolher antes de o campo perder o foco
    list.addEventListener('mousedown', e => {
      const el = e.target.closest('.ss-opt');
      e.preventDefault();
      if (el) choose(el.dataset.v);
    });
  };

  logQuestions = function (id = null, presetCon = '', presetTheme = '') {
    if (id) {
      const result = openLegacy(id, presetCon, presetTheme);
      const dialogs = document.querySelectorAll('dialog.question-log-dialog');
      mpSearchSelect(dialogs[dialogs.length - 1]?.querySelector('#ql_theme'), { placeholder: 'Digite o nome do tema', noun: 'tema' });
      return result;
    }
    return openRegister(presetCon, presetTheme);
  };

  const errorRow = () => `<div class="rg-err-row" data-row>
    <input data-f="topic" maxlength="180" placeholder="Ex.: tratamento da meningite bacteriana" aria-label="Subtópico que errou">
    <select data-f="reason" aria-label="Motivo do erro">${O(REASONS, 'Não sabia')}</select>
    <button type="button" class="x" aria-label="Remover subtópico" onclick="this.closest('[data-row]').remove()">✕</button></div>`;

  function openRegister(presetCon, presetTheme) {
    document.getElementById('mp-register-dialog')?.remove();
    const theme0 = th(presetTheme) || null;
    const c0 = con(presetCon) || mpContentForTheme(theme0) || null;
    const sub0 = c0?.sub || S.subs.find(s => +s.sem === (+S.cfg.sem || 0))?.id || S.subs[0]?.id || '';
    const theme1 = theme0 || mpThemeForContent(c0);

    const d = document.createElement('dialog');
    d.id = 'mp-register-dialog';
    d.className = 'rg-dialog';
    d.innerHTML = `<h3>Registrar</h3>
      <p class="mu rg-intro">Anote o que você fez. Preencha só o que se aplica: as revisões são calculadas automaticamente.</p>
      <div class="q-log-fields">
        <label>Disciplina <select id="rg_sub">${O(S.subs.length ? S.subs.map(s => [s.id, `${s.sem}º · ${s.name}`]) : [['', 'Cadastre uma disciplina primeiro']], sub0)}</select></label>
        <label>Conteúdo <select id="rg_con"></select></label>
        <label>Data <input id="rg_date" type="date" value="${esc(D())}"></label>
        <div class="rg-study" id="rg_study_box"></div>
      </div>
      <div class="rg-block"><h4>Questões <small class="mu">(opcional)</small></h4>
        <div class="q-log-fields">
          <label>Questões feitas <input id="rg_total" type="number" min="1" step="1" inputmode="numeric"></label>
          <label>Acertos <input id="rg_correct" type="number" min="0" step="1" inputmode="numeric"></label>
          <label class="rg-wide">Origem <input id="rg_source" placeholder="Ex.: apostila, simulado"></label>
        </div>
        <div class="q-score" id="rg_preview" hidden></div>
      </div>
      <div class="rg-block" id="rg_errors" hidden><h4>Onde você errou? <small class="mu">(opcional)</small></h4>
        <p class="mu rg-hint" id="rg_hint"></p>
        <div id="rg_rows"></div>
        <button type="button" class="b2" id="rg_add">+ Subtópico</button>
      </div>
      <details class="rg-adv"><summary>Vincular a um tema de residência</summary>
        <label>Tema de residência <select id="rg_theme">${O([['', 'Nenhum'], ...S.themes.map(t => [t.id, t.name])], theme1?.id || '')}</select></label>
      </details>
      <p class="err" id="rg_error" role="alert"></p>
      <div class="row"><button type="button" class="b2" id="rg_cancel">Cancelar</button><span class="gr"></span><button type="button" class="b" id="rg_save">Registrar</button></div>`;
    document.body.append(d);
    d.showModal();
    d.addEventListener('close', () => d.remove());

    const $ = id => d.querySelector('#rg_' + id);
    mpSearchSelect($('theme'), { placeholder: 'Digite o nome do tema', noun: 'tema' });
    const chosen = () => con($('con').value);

    function refreshStudy() {
      const c = chosen(), box = $('study_box');
      if (!c) { box.innerHTML = ''; return; }
      box.innerHTML = studied(c)
        ? `<small class="mu">Estudo iniciado em ${fmt(c.started)}. As revisões seguem essa data.</small>`
        : '<label class="rg-check"><input type="checkbox" id="rg_study" checked> Estudei este conteúdo nesta data</label>';
    }
    function fillContents(prefer) {
      const items = S.cons.filter(c => c.sub === $('sub').value);
      $('con').innerHTML = O([['', items.length ? 'Escolha o conteúdo' : 'Sem conteúdos nesta disciplina'], ...items.map(x => [x.id, x.name])], '');
      $('con').value = items.some(x => x.id === prefer) ? prefer : '';
      refreshStudy();
    }
    function readQuestions() {
      const rawT = $('total').value.trim(), rawC = $('correct').value.trim();
      if (!rawT && !rawC) return { has: false };
      const total = Number(rawT), correct = Number(rawC);
      const ok = rawT !== '' && rawC !== '' && Number.isSafeInteger(total) && total > 0 && Number.isSafeInteger(correct) && correct >= 0 && correct <= total;
      return { has: true, ok, total, correct };
    }
    function refreshQuestions() {
      const q = readQuestions(), preview = $('preview'), box = $('errors');
      preview.hidden = !(q.has && q.ok);
      if (q.has && q.ok) {
        preview.innerHTML = `<strong>${q.correct} acertos</strong><span>·</span><strong>${q.total - q.correct} erros</strong><span>·</span><strong>${Math.round(q.correct / q.total * 100)}% de acertos</strong>`;
      }
      const errors = q.has && q.ok ? q.total - q.correct : 0;
      box.hidden = errors <= 0;
      if (errors > 0) $('hint').textContent = `Você errou ${errors} ${errors === 1 ? 'questão' : 'questões'}. Se quiser, anote os subtópicos (até ${errors}); eles aparecem como foco nas próximas revisões.`;
    }

    $('sub').addEventListener('change', () => { fillContents(''); $('theme').value = ''; });
    $('con').addEventListener('change', () => { refreshStudy(); const t = mpThemeForContent(chosen()); if (t) $('theme').value = t.id; });
    $('theme').addEventListener('change', () => {
      const c = mpContentForTheme(th($('theme').value));
      if (c) { $('sub').value = c.sub; fillContents(c.id); }
    });
    ['total', 'correct'].forEach(k => $(k).addEventListener('input', refreshQuestions));
    $('add').onclick = () => $('rows').insertAdjacentHTML('beforeend', errorRow());
    $('cancel').onclick = () => d.close();

    $('save').onclick = () => {
      const fail = message => { $('error').textContent = message; };
      const c = chosen(), t = th($('theme').value) || mpThemeForContent(c), date = $('date').value, q = readQuestions();
      const study = !!d.querySelector('#rg_study')?.checked;
      if (!c && !t) return fail('Escolha um conteúdo (ou um tema de residência).');
      if (!calendarValidDate(date)) return fail('Informe uma data válida.');
      if (q.has && !q.ok) return fail('Informe o total de questões e os acertos. Os acertos não podem passar do total.');
      if (!study && !q.has) return fail(c && studied(c) ? 'Informe as questões feitas.' : 'Marque que estudou ou informe as questões feitas.');
      const topics = [...d.querySelectorAll('#rg_rows [data-row]')].map(row => ({
        topic: row.querySelector('[data-f="topic"]').value.trim(), reason: row.querySelector('[data-f="reason"]').value
      })).filter(x => x.topic);
      const errors = q.has ? q.total - q.correct : 0;
      if (topics.length > errors) return fail(`Você listou ${topics.length} subtópicos, mas errou ${errors} ${errors === 1 ? 'questão' : 'questões'}.`);

      const wasStudied = !!c && studied(c);
      const startsNow = !!c && !wasStudied;
      if (startsNow) {
        c.status = 'Em andamento'; c.started = date; c.studied = date;
        S.hist.push({ d: D(), con: c.id, ev: 'Início do estudo: ' + fmt(date) });
      }
      if (c && !calendarValidDate(c.started)) c.started = date;
      if (q.has) {
        S.qsessions.push({ id: U(), sub: c?.sub || '', con: c?.id || '', theme: t?.id || '', total: q.total, correct: q.correct, date, source: $('source').value.trim() });
        S.hist.push({ d: D(), con: c?.id || '', ev: `Questões registradas: ${q.correct}/${q.total} (${Math.round(q.correct / q.total * 100)}%)` });
      }
      if (topics.length) {
        const linked = c ? c : mpContentForTheme(t);
        const group = linked ? 'con:' + linked.id : 'theme:' + t.id;
        if (!Array.isArray(S.errorFocus)) S.errorFocus = [];
        topics.forEach(x => S.errorFocus.push({ id: U(), group, topic: x.topic, reason: x.reason, count: 1, date, note: '', resolved: false, updatedAt: D() }));
      }
      if (c) { if (startsNow) mpReviewReset(c); else mpSyncNext(c); }
      d.remove(); save(); go();

      const parts = [];
      if (startsNow) parts.push('Estudo registrado.');
      if (q.has) parts.push(`Questões registradas: ${q.correct} de ${q.total}.`);
      if (topics.length) parts.push(`${topics.length} ${topics.length === 1 ? 'subtópico anotado' : 'subtópicos anotados'}.`);
      if (c && startsNow) {
        const dates = mpReviewSlots(c).filter(x => !x.done).map(x => shortDate(x.due));
        if (dates.length) parts.push(`Revisões em ${dates.join(', ')}.`);
      } else if (c && calendarValidDate(c.next)) parts.push(`Próxima revisão: ${shortDate(c.next)}.`);
      mpToast(parts.join(' '));
    };

    fillContents(c0?.id || '');
    refreshQuestions();
  }
})();
