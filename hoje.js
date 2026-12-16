// Parte 2 — tela "Hoje" e confirmações com as datas das revisões.
// Não altera dados salvos: só lê o estado e embrulha funções existentes para mostrar um aviso.
(function () {
  const esc = mpEscapeHtml;
  const WEEKDAYS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
  const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const shortDate = d => fmt(d).slice(0, 5);
  const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many);

  // ---------- Aviso rápido (toast) ----------
  let toastTimer = null;
  window.mpToast = function (message) {
    let el = document.getElementById('mp-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'mp-toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.append(el);
    }
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 6000);
  };

  const originalMarkStudied = markStudied;
  markStudied = function (id) {
    originalMarkStudied(id);
    const c = con(id);
    if (!c) return;
    const dates = mpReviewSlots(c).filter(x => !x.done).map(x => shortDate(x.due));
    mpToast(dates.length ? `Estudo registrado. Revisões em ${dates.join(', ')}.` : 'Estudo registrado.');
  };

  const previousComplete = completeReview;
  completeReview = function (id, day) {
    const c = con(id), before = c ? Number(c.revs) || 0 : 0;
    previousComplete(id, day);
    if (c && (Number(c.revs) || 0) > before)
      mpToast(calendarValidDate(c.next) ? `Revisão concluída. Próxima: ${shortDate(c.next)}.` : 'Revisão concluída. Ciclo de revisões completo.');
  };

  let questionMark = null;
  const previousLog = logQuestions;
  logQuestions = function (...args) {
    questionMark = (S.qsessions || []).length;
    return previousLog.apply(this, args);
  };

  const previousGo = go;
  go = function () {
    previousGo();
    if (questionMark !== null && (S.qsessions || []).length > questionMark) {
      const last = S.qsessions[S.qsessions.length - 1], c = con(last.con);
      questionMark = null;
      mpToast(`Questões registradas: ${last.correct} de ${last.total}.` +
        (c && calendarValidDate(c.next) ? ` Próxima revisão: ${shortDate(c.next)}.` : ''));
    }
  };

  // ---------- Tela Hoje ----------
  V.hoje = function () {
    const today = D(), now = new Date(today + 'T12:00:00');
    const reviews = mcAutoRevisions().filter(r => !r.done && r.due <= today)
      .sort((a, b) => a.due.localeCompare(b.due) || String(a.txt).localeCompare(String(b.txt), 'pt-BR'));
    const tasks = S.tasks.filter(t => t.date === today && mcVisibleTask(t));
    const overdueTasks = S.tasks.filter(t => !t.done && t.date < today && mcVisibleTask(t) && t.p !== 'Revisão').length;
    const cur = +S.cfg.sem || 0;
    const next = S.cons.filter(c => sub(c.sub)?.sem == cur && !studied(c))
      .map(c => ({ c, s: rel(c).s }))
      .sort((a, b) => (b.s ?? -1) - (a.s ?? -1) || a.c.name.localeCompare(b.c.name, 'pt-BR')).slice(0, 3);
    const reinforce = rec().filter(x => x.p === 1).slice(0, 3);
    const MAX = 6, shown = reviews.slice(0, MAX);

    const header = `<div class="hj-head"><h1>Hoje</h1><div class="hj-sub">${WEEKDAYS[now.getDay()]}, ${now.getDate()} de ${MONTHS[now.getMonth()]}</div></div>`;
    if (!S.subs.length) {
      return header + `<div class="card ok"><b>Comece por aqui</b><p>Cadastre suas disciplinas e conteúdos para ver aqui o que revisar e estudar a cada dia.</p><button class="b" onclick="to('semestres','semestres','sem')">Ir para Semestres</button></div>`;
    }
    const reviewCard = `<div class="card hj-sec"><h3>Revisões <span class="hj-count">${reviews.length}</span></h3>
      ${shown.length ? shown.map(mcRevisionRow).join('') : '<p class="review-empty">Nenhuma revisão para hoje.</p>'}
      ${reviews.length > MAX ? `<div class="hj-more"><button class="b2" onclick="to('cronograma','crono','rev')">Ver mais ${reviews.length - MAX} na Agenda</button></div>` : ''}</div>`;
    const taskCard = `<div class="card hj-sec"><h3>Tarefas de hoje <span class="hj-count">${tasks.length}</span></h3>
      ${tasks.length ? tasks.map(tk).join('') : '<p class="review-empty">Nenhuma tarefa para hoje.</p>'}
      ${overdueTasks ? `<div class="hj-more"><small>${plural(overdueTasks, 'tarefa atrasada', 'tarefas atrasadas')}. </small><button class="b2" onclick="to('cronograma','crono','agenda')">Ver na Agenda</button></div>` : ''}</div>`;
    const nextCard = next.length ? `<div class="card hj-sec"><h3>Para estudar</h3>
      <p class="hj-note">Conteúdos do ${cur}º semestre que você ainda não iniciou, dos mais para os menos relevantes na residência.</p>
      ${next.map(({ c, s }) => `<div class="row tk"><span class="gr"><b>${esc(c.name)}</b><br><small>${esc(sub(c.sub)?.name || '')}</small></span>
        ${s != null ? `<span class="hj-rel" title="Relevância para a residência">${th10(s)}</span>` : ''}
        <button class="b2" onclick="logQuestions(null,'${c.id}')">Registrar</button>
        <button class="b" onclick="markStudied('${c.id}')">Estudei hoje</button></div>`).join('')}</div>` : '';
    const reinforceCard = reinforce.length ? `<div class="card hj-sec"><h3>Reforçar</h3>
      ${reinforce.map(x => `<div class="tk"><b>${esc(x.t)}</b><br><small>${esc(x.w)}</small></div>`).join('')}</div>` : '';
    const empty = !reviews.length && !tasks.length && !next.length && !reinforce.length
      ? '<div class="card ok"><b>Tudo em dia</b><p>Sem revisões nem tarefas para hoje. Registre um estudo ou gere sua semana na Agenda.</p><button class="b2" onclick="to(\'cronograma\',\'crono\',\'agenda\')">Abrir Agenda</button></div>' : '';
    return header + reviewCard + taskCard + nextCard + reinforceCard + empty;
  };

  // "Hoje" passa a ser a primeira aba do Início.
  V.inicio = () => sec('inicio', [['h', 'Hoje'], ['r', 'Resumo'], ['d', 'Desempenho'], ['c', 'Configurações']],
    { h: V.hoje, r: V.dashboard, d: V.desempenho, c: V.config });
})();
