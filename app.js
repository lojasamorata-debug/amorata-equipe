
// ---------- versão e modo hospedado (fora do Google: chama o Apps Script pela internet) ----------
const VERSAO = 'v35';
const HOSPEDADO = !(window.google && google.script && google.script.run);
if (HOSPEDADO) {
  const API = window.API_URL || 'https://script.google.com/macros/s/AKfycbzLVCL9V3HFNC1oovEF80GHdZbCNIsIdBqm8CFZ3ZBSjFAeXrarzUg19-z9go2MgGJuUw/exec';
  const chamar = (fn, args, ok0, falha) => {
    // resposta que chega depois de sair da conta (ou de trocar de usuária) não desenha nada: era a causa de vários erros "tela …"
    const tk0 = S && S.token, ok = ok0 && tk0 && args && args.indexOf(tk0) >= 0 ? (r) => { if (!S || S.token !== tk0) return; ok0(r); } : ok0;
    // limite de 90 s: sem isso um servidor travado deixava botões em "Enviando…" por minutos
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null, tm = ctl ? setTimeout(() => ctl.abort(), (fn === 'postarVideo' || fn === 'finDRE' || fn === 'finConciliacao' || fn === 'finBuscarDrive') ? 300000 : 90000) : null;
    fetch(API, { method: 'POST', body: JSON.stringify({ fn: fn, args: args, pq: 1 }), redirect: 'follow', signal: ctl ? ctl.signal : undefined })
      .then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
      .then((t) => { let j; try { j = JSON.parse(t); } catch (x) { throw new Error('HTTP 5 resposta inválida'); } return j; })
      .then((j) => { if (tm) clearTimeout(tm);
        if (!j.ok) { if (falha) falha(new Error(j.e)); return; }
        if (j.r && j.r._pq) { try { fetch(API, { method: 'POST', body: JSON.stringify({ fn: 'pushFila', args: [j.r._pq] }), redirect: 'follow', keepalive: true }).catch(() => {}); } catch (x) {} }
        // erro ao desenhar a tela não é "sem conexão": registra e não desfaz o que o servidor já gravou
        if (ok) try { ok(j.r); } catch (x) { try { logErro('tela ' + fn, String((x && x.stack) || x).slice(0, 300)); } catch (y) {} console.error(x); } })
      .catch((e) => { if (tm) clearTimeout(tm); if (falha) falha(new Error(e && e.name === 'AbortError' ? 'O sistema demorou demais para responder. Tente de novo.' : /HTTP 5/.test(e.message) ? 'O sistema está muito ocupado agora. Espere um minutinho e tente de novo.' : 'Sem conexão com a internet. Confira o Wi-Fi ou os dados e tente de novo.')); });
  };
  // abertura mais rápida: telas de leitura mostram na hora o último resultado de hoje guardado no aparelho
  // e logo em seguida trocam pelo dado novo do servidor (nada é gravado a partir dessa cópia)
  // ⚡ rapidez: (1) telas de leitura mostram na hora a última cópia de hoje guardada no aparelho e trocam pelo dado novo quando chega;
  // (2) a mesma consulta pedida duas vezes ao mesmo tempo vai ao servidor uma vez só; (3) resposta de menos de 20 s é reaproveitada.
  const LEVE = /^(minhaMetaHoje|comunicados|minhaEscala|meuPlano|inicio|metas|pendencias|ritmoDia|desafios|reuniaoStatus|reunioesRede|statusLista|planosLoja|relatorio|meusRetornos|checklist)$/;
  let ABRINDO_ = true; setTimeout(() => { ABRINDO_ = false; }, 15000);
  const LEITURA = /^(estado|minha|comunicados|minhaEscala|meus|meuPlano|checklist|inicio|metas|pendencias|avisos|rh|estoque|relatorio|rel|produtos|mural|cashback|equipe|desafios|filasRede|reposicao|entradas|perfil|status|campeas|planos|bh|zs|ds|link|tablet|quiz|aprender|statusVendas|metasDoMes|distribuicao|premios|feriados|escala|supervisao|conf|ritmoDia|medalhas|reuniaoStatus|reunioesRede|pde|treino)/;
  const chave = (fn, args) => { try { const tk = S && S.token; if (!tk) return ''; return 'amc_' + fn + '_' + JSON.stringify(args.map((a) => (a === tk ? (S.usuario || '') : a))); } catch (e) { return ''; } };
  const hoje = () => new Date().toDateString();
  const VOO = {}, MEM = {};
  // indicador "Atualizando…" / "Atualizado": a pessoa sempre sabe se ainda está carregando
  let NLEIT = 0, SYNC_T = null; const sync = (d) => { NLEIT = Math.max(0, NLEIT + d); const x = document.getElementById('sync'); if (!x) return; clearTimeout(SYNC_T);
    if (NLEIT > 0) SYNC_T = setTimeout(() => { x.className = 'on'; x.textContent = 'Atualizando…'; }, 350);
    else if (x.className === 'on') { x.className = 'on ok'; x.textContent = '✓ Atualizado'; SYNC_T = setTimeout(() => { x.className = ''; }, 1400); } };
  window.__syncReset = () => { NLEIT = 0; sync(0); };
  const chamar0 = (fn, args, ok, falha) => {
    if (!LEITURA.test(fn) || !ok) return chamar(fn, args, ok, falha);
    const k = chave(fn, args) || ''; if (k && MEM[k] && !/^(estado|tablet|filasRede)/.test(fn) && Date.now() - MEM[k].t < 20000) { const r = MEM[k].r; setTimeout(() => ok(r), 0); return; }
    if (k && VOO[k]) { VOO[k].push([ok, falha]); return; } if (k) VOO[k] = [[ok, falha]]; sync(1);
    const fim = (i, x) => { sync(-1); const l = k ? VOO[k] || [] : [[ok, falha]]; if (k) delete VOO[k]; l.forEach((c) => { if (c[i]) try { c[i](x); } catch (e) { console.error(e); } }); };
    chamar(fn, args, (r) => { if (k) MEM[k] = { t: Date.now(), r: r }; fim(0, r); }, (e) => fim(1, e));
  };
  const chamarC = (fn, args, ok, falha) => {
    if (!LEITURA.test(fn)) { ABRINDO_ = false; for (const x in MEM) delete MEM[x]; try { Object.keys(localStorage).filter((k) => k.indexOf('amc_') === 0).forEach((k) => localStorage.removeItem(k)); } catch (e) {} } // gravou algo: a cópia deixa de valer
    const leve = LEVE.test(fn) || (fn === 'estado' && ABRINDO_);
    if (!leve || !ok) return chamar0(fn, args, ok, falha);
    const k = chave(fn, args); let chegou = false; if (k && MEM[k] && Date.now() - MEM[k].t < 20000) return chamar0(fn, args, ok, falha);
    if (k) { try { const c = JSON.parse(localStorage.getItem(k) || 'null'); if (c && c.d === hoje()) setTimeout(() => { if (chegou) return; window.__DO_CACHE = true; try { ok(c.r); } catch (e) {} window.__DO_CACHE = false; }, 0); } catch (e) {} }
    chamar0(fn, args, (r) => { chegou = true; if (k) { try { const t = JSON.stringify({ d: hoje(), r: r }); if (t.length < 300000) localStorage.setItem(k, t); } catch (e) {} } ok(r); }, falha);
  };
  const mk = (ok, falha) => new Proxy({}, { get: (_, fn) => fn === 'withSuccessHandler' ? (f) => mk(f, falha) : fn === 'withFailureHandler' ? (f) => mk(ok, f) : (...args) => chamarC(fn, args, ok, falha) });
  window.google = { script: { run: mk(null, null) } };
}
const $ = (id) => document.getElementById(id);
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const PCT = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 0 });
let MH = null, VH = null, timerExtra = null;
let S = null;          // sessão {token, usuario, nome, cargo, lojas, motivos}
let loja = null, E = null, skew = 0, ocupado = false, timerPoll = null;
const chefe = () => S && (S.cargo === 'GERENTE' || S.cargo === 'ADMIN');
try { S = JSON.parse(localStorage.getItem('amorata_fila') || 'null'); loja = localStorage.getItem('amorata_fila_loja'); } catch (e) {}

function toast(m) { const t = $('toast'); t.textContent = m; t.classList.remove('hide'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.add('hide'), 3500); }
function salvar() { try { localStorage.setItem('amorata_fila', JSON.stringify(S)); if (loja) localStorage.setItem('amorata_fila_loja', loja); } catch (e) {} }
let PROG = 0;
function prog(d) { const p = $('prog'); if (!p) return; const ant = PROG; PROG = Math.max(0, PROG + d); if (PROG > 0 && ant === 0) { p.className = ''; void p.offsetWidth; p.className = 'on'; } else if (PROG === 0) p.className = 'fim'; }
function tecnico(m) { return /TypeError|ReferenceError|SyntaxError|RangeError|Cannot read|is not a function|is not defined|undefined|Exception:|ScriptError|Internal error|Erro interno/i.test(m); }
function amigavel(m) {
  if (/Failed to fetch|NetworkError|Load failed|network|Sem conex|conexão/i.test(m)) return 'Sem conexão com a internet. Confira o Wi-Fi ou os dados e tente de novo.';
  if (/too many times|invoked too many|Service invoked|quota|Limite excedido|Serviço chamado/i.test(m)) return 'O sistema está muito ocupado agora. Espere um minutinho e tente de novo.';
  if (/Lock|bloqueio|Timeout|timed out|tempo limite/i.test(m)) return 'Demorou mais que o normal. Tente de novo.';
  if (/FORA_HORARIO/.test(m)) { setTimeout(() => foraHorario(m), 0); return '🌙 Fora do seu horário de trabalho.'; }
  if (/SEM_CELULAR/.test(m)) return 'O cadastro da cliente não tem celular: digite o número.';
  if (tecnico(m)) return 'Algo deu errado aqui. Já registramos para o suporte. Tente de novo.';
  return m;
}
function rolarTopo_() { try { window.scrollTo(0, 0); const w = document.querySelector('.wrap'); if (w) w.scrollTop = 0; } catch (e) {} }
let ERR_N = 0;
function logErro(onde, msg) { if (!S && !T && /'(token|cargo|usuario|lojas)'|\.(token|cargo|usuario|lojas)\b/.test(String(msg))) return; /* resposta que chegou depois de sair da conta: não é erro de verdade */ if (ERR_N++ > 8) return; try { google.script.run.withSuccessHandler(() => {}).withFailureHandler(() => {}).registrarErro({ onde: onde, msg: String(msg).slice(0, 500), usuario: (S && S.usuario) || (T && 'tablet ' + T.loja) || '', versao: VERSAO, ua: navigator.userAgent, url: HOSPEDADO ? location.href : 'google' }); } catch (e) {} }
window.addEventListener('error', (ev) => logErro('js', (ev.message || '') + ' @' + (ev.lineno || '') + ':' + (ev.colno || '')));
window.addEventListener('unhandledrejection', (ev) => logErro('promise', (ev.reason && (ev.reason.message || ev.reason)) || ''));
// 🩺 "o app fecha do nada": batimento a cada 5 s; se na abertura o último batimento foi há pouco e a tela estava visível,
// o sistema matou o app com ele aberto (falta de memória). Se estava em segundo plano, foi o iPhone/Android que descartou.
(function () {
  const K = 'amorata_hb', t0 = Date.now(); let prev = null; try { prev = JSON.parse(localStorage.getItem(K) || 'null'); } catch (e) {}
  let navT = ''; try { navT = (performance.getEntriesByType('navigation')[0] || {}).type || ''; } catch (e) {} const descartou = !!document.wasDiscarded;
  if (prev && prev.t && navT === 'reload' && !descartou) { prev = null; } /* recarregou de propósito (puxou a tela, atualizou o app): não é o celular fechando */
  if (prev && prev.t) { const dt = Date.now() - prev.t, info = ' · tela ' + (prev.a || '?') + ' · aberto há ' + Math.round((prev.up || 0) / 60000) + ' min · ' + (prev.n || 0) + ' elementos' + (prev.m ? ' · memória ' + prev.m + ' MB' : '');
    if (!prev.h && dt < 20000) setTimeout(() => logErro('fechou-aberto', 'O app reiniciou com a tela aberta' + info), 8000);
    else if (prev.h && dt < 10 * 60000 && (descartou || dt > 5000)) setTimeout(() => logErro('fechou-fundo', 'O sistema fechou o app em segundo plano após ' + Math.round(dt / 1000) + ' s' + info + (descartou ? ' · descartado pelo sistema' : '') + ' · ' + (navT || '?')), 8000); }
  const bate = (h) => { try { const sh = document.querySelector('#sheet:not(.hide) h2, .sheet:not(.hide) h2'); localStorage.setItem(K, JSON.stringify({ t: Date.now(), h: h ? 1 : 0, a: (typeof aba !== 'undefined' ? aba : '') + (sh ? ' › ' + sh.textContent.slice(0, 40) : ''), up: Date.now() - t0, n: document.getElementsByTagName('*').length, m: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : 0 })); } catch (e) {} };
  setInterval(() => { if (!document.hidden) bate(0); }, 5000); bate(0);
  document.addEventListener('visibilitychange', () => bate(document.hidden)); window.addEventListener('pagehide', () => bate(1));
})();
let FALHAS_BG = 0, TICK_AG = 0; const PEND_EL = document.getElementById('pend');
function rodar(fn, args, ok, erro) {
  prog(1);
  google.script.run.withSuccessHandler((r) => { if (/^(estado|tabletEstado)$/.test(fn)) FALHAS_BG = 0; if (!window.__DO_CACHE) prog(-1); if (ok) ok(r); if (/^(salvarEscala|salvarExcecao|decidirFeriado|marcarCheck|salvarChecklist|responderTroca|aprovarTroca|salvarMetas|importarVendasUSE|marcarSemVendas)$/.test(fn) && typeof carregarPendencias === 'function') setTimeout(carregarPendencias, 300); }).withFailureHandler((e) => {
    prog(-1);
    const m = (e && e.message) || String(e);
    if (/SESSAO_EXPIRADA/.test(m)) { sair('Sua sessão expirou. Entre de novo.'); return; }
    if (/FORA_HORARIO/.test(m)) { foraHorario(m); return; }
    if (/FORA_DA_VEZ/.test(m)) { ocupado = false; if (erro) try { erro(e); } catch (x) {} toast('A fila mudou agora há pouco. Confira de quem é a vez e toque de novo.'); setTimeout(atualizar, 100); return; }
    if (tecnico(m) || /too many|quota|Lock|Timeout/i.test(m)) logErro(fn, m);
    // consultas automáticas (a fila se atualiza sozinha a cada poucos segundos): uma falha de rede passageira não vira aviso; só avisa se repetir
    if (/^(estado|contAvisos|avisos|filasRede|reuniaoStatus|pendencias|ritmoDia|tabletEstado|tabletExtras)$/.test(fn) && /Sem conex|ocupado|demorou|HTTP|Failed|Load failed|network/i.test(amigavel(m) + ' ' + m)) {
      FALHAS_BG = (FALHAS_BG || 0) + 1; if (erro) try { erro(m); } catch (x) {} if (FALHAS_BG === 3) toast('A conexão está instável: a fila pode demorar para atualizar.'); return;
    }
    ocupado = false; toast(amigavel(m)); if (erro) erro(m);
  })[fn].apply(null, args);
}
// o app abre na hora com a cópia guardada; quando sai uma versão nova, ela é baixada por trás e aparece um aviso para atualizar
function versaoNova() { if ($('v-nova')) return; try { if (performance.now() < 15000 && !$('det') && $('sheet').classList.contains('hide') && !(document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName))) { location.reload(); return; } } catch (e) {} /* acabou de abrir: já entra na versão nova */ const b = el('button', 'btn pri', '✨ Saiu uma versão nova do app — toque para atualizar'); b.id = 'v-nova'; b.style.cssText = 'position:fixed;left:50%;top:calc(10px + env(safe-area-inset-top));transform:translateX(-50%);z-index:9950;box-shadow:0 6px 20px rgba(0,0,0,.2);max-width:92%;white-space:normal'; b.addEventListener('click', () => location.reload()); document.body.append(b); }
function tirarSplash() { const sp = $('splash'); if (sp && !sp.classList.contains('sai')) { sp.classList.add('sai'); setTimeout(() => sp.remove(), 450); } }

// ---------- login ----------
function entrar() {
  if ($('lbtn').disabled) return;
  $('lerr').textContent = 'Entrando…'; $('lbtn').disabled = true; SENHA_TMP = $('ls').value;
  google.script.run.withSuccessHandler((s) => {
    S = s; if (S.moodHoje) S.moodDia = hojeStr(); $('lbtn').disabled = false; $('lerr').textContent = ''; $('ls').value = '';
    if (!loja || S.lojas.indexOf(loja) < 0) loja = S.lojas[0];
    salvar(); abrir(); bioOferecer();
  }).withFailureHandler((e) => { $('lbtn').disabled = false; SENHA_TMP = ''; $('lerr').textContent = amigavel((e && e.message) || 'Não foi possível entrar.'); })
    .login($('lu').value, $('ls').value);
}
function sair(msg) {
  document.body.classList.remove('fila-v'); { const sb = $('st-bolha'); if (sb) sb.remove(); const cb = $('camp-bolha'); if (cb) cb.remove(); } CAMP = null; S = null; RR_P = null; RR = null; protecao(false); E = null; MH = null; VH = null; clearInterval(timerPoll); clearInterval(timerExtra); $('pend').replaceChildren(); $('pend').classList.add('hide'); $('cmn-top').replaceChildren();
  try { localStorage.removeItem('amorata_fila'); Object.keys(localStorage).filter((k) => k.indexOf('amc_') === 0).forEach((k) => localStorage.removeItem(k)); } catch (e) {}
  document.querySelectorAll('.tc, #gate, #strec, #tour').forEach((x) => x.remove()); try { AV_N = null; } catch (e) {} try { clearInterval(window.__REU_POLL); } catch (e) {}
  $('v-app').classList.add('hide'); $('v-login').classList.remove('hide'); $('lerr').textContent = msg || ''; try { bioBotao(); } catch (e) {}
}
// 🌙 fora do expediente (vendedoras, estoque e auxiliares): sai da conta e mostra o horário liberado
function foraHorario(m) {
  const tx = String(m || '').replace(/^[\s\S]*FORA_HORARIO:\s*/, '').trim() || 'O app só abre no seu horário de trabalho.';
  if (S) sair(''); if ($('fora-h')) $('fora-h').remove();
  const ov = el('div'); ov.id = 'fora-h'; ov.style.cssText = 'position:fixed;inset:0;z-index:9990;background:rgba(30,20,40,.55);display:flex;align-items:center;justify-content:center;padding:20px';
  const c = el('div', 'card'); c.style.cssText = 'max-width:380px;width:100%;text-align:center;padding:22px';
  const ok = el('button', 'btn pri big', 'Entendi'); ok.addEventListener('click', () => ov.remove());
  c.append(el('div', '', '🌙'), el('b', '', 'Fora do horário de trabalho'), el('p', 'sub', tx), ok); c.firstChild.style.fontSize = '42px'; ov.append(c); document.body.append(ov);
}
// 🕘 1º acesso do dia: declara que está no horário de trabalho e já registrou o ponto
function checarDecl() {
  if (!S || ['VENDEDORA', 'ESTOQUISTA', 'AUXILIAR'].indexOf(S.cargo) < 0 || (typeof T !== 'undefined' && T)) return;
  google.script.run.withSuccessHandler((r) => { if (!r || !r.pend || !S || $('decl-p')) return;
    const ov = el('div'); ov.id = 'decl-p'; ov.style.cssText = 'position:fixed;inset:0;z-index:9980;background:rgba(30,20,40,.6);display:flex;align-items:center;justify-content:center;padding:20px';
    const c = el('div', 'card'); c.style.cssText = 'max-width:400px;width:100%;padding:22px';
    const lb = el('label'); lb.style.cssText = 'display:flex;gap:10px;align-items:flex-start;margin:14px 0;font-size:15px;line-height:1.4'; const ck = el('input'); ck.type = 'checkbox'; ck.style.cssText = 'width:22px;height:22px;flex:none;margin-top:2px';
    lb.append(ck, document.createTextNode('Declaro que estou no meu horário de trabalho e que já registrei o meu ponto de entrada.'));
    const bt = el('button', 'btn pri big', 'Confirmar e entrar'); bt.disabled = true; ck.addEventListener('change', () => { bt.disabled = !ck.checked; });
    bt.addEventListener('click', () => { bt.disabled = true; bt.textContent = 'Salvando…'; rodar('declPonto', [S.token, navigator.userAgent.slice(0, 180)], () => { ov.remove(); toast('Bom trabalho! 💜'); }, () => { bt.disabled = false; bt.textContent = 'Confirmar e entrar'; }); });
    c.append(el('b', '', '🕘 ' + (new Date().getHours() < 12 ? 'Bom dia' : new Date().getHours() < 18 ? 'Boa tarde' : 'Boa noite') + ', ' + (r.nome || '') + '!'), lb, bt, el('div', 'sub', 'Fica registrado com a data, a hora e o aparelho.')); ov.append(c); document.body.append(ov);
  }).withFailureHandler((e) => { const m = (e && e.message) || ''; if (/FORA_HORARIO/.test(m)) foraHorario(m); }).declStatus(S.token);
}
function abrir() {
  setTimeout(checarDecl, 200);
  $('v-login').classList.add('hide'); $('v-app').classList.remove('hide');
  cabecalho(); protecao(true);
  const fazCaminho = S.cargo !== 'ADMIN' && S.cargo !== 'ESTOQUISTA' && !S.trocarSenha && !(typeof T !== 'undefined' && T) && caminhoPendente();
  if (S.trocarSenha) setTimeout(() => trocarSenhaUI(SENHA_TMP, true), 300); else { if (!fazCaminho) mostrarGuia(false); setTimeout(() => exigirTermo(() => exigirApp(false)), 500); }
  if (fazCaminho) iniciarCaminho_();
  MED = null; const tm = $('t-med'); if (tm) tm.remove(); setTimeout(() => checarMedalhas(), 4000);
  setTimeout(checarAvisos, 2500); if (S.cargo !== 'ADMIN') setTimeout(carregarRHBadge, 3000); setTimeout(carregarStatus, 4500); setTimeout(() => carregarTreino(), 6000); try { $('rp-card').classList.toggle('hide', S.cargo === 'VENDEDORA' || S.cargo === 'AUXILIAR'); } catch (e) {} setTimeout(carregarCampeas, 3500); setTimeout(carregarEstoqueInfo, 5000); clearInterval(window.__stT); window.__stT = setInterval(() => { if (!document.hidden && S) carregarStatus(); }, 120000);
  $('t-av').replaceChildren(...avatar(S.foto, S.nome).childNodes); if (!S.foto) $('t-av').textContent = (S.nome || '?').charAt(0);
  nuvemFoto(); desenharMood(); setTimeout(carregarDesafios, 4000); setTimeout(checarAtas, 3000);
  const sel = $('sel-loja'); sel.replaceChildren(...S.lojas.map((l) => new Option(l, l)));
  sel.value = loja; $('sel-loja-box').classList.toggle('hide', S.lojas.length < 2);
  prepararFiltros(); botaoAjudaAba(); { let a0 = '', d0 = null, h0 = ''; try { a0 = sessionStorage.getItem('amorata_aba') || ''; d0 = JSON.parse(sessionStorage.getItem('amorata_det') || 'null'); const vt = JSON.parse(localStorage.getItem('amorata_volta') || 'null'); if (vt && Date.now() - vt.t < 15 * 60000 && (!a0 || a0 === vt.a)) { a0 = vt.a; h0 = vt.h || ''; } } catch (e) {} /* o celular fechou o app há pouco: volta na mesma tela */
  if (a0 === 'hub' && h0 && novoNav_()) { try { abrirHub(h0); } catch (e) { mudarAba(chefe() ? 'ini' : 'dia'); } } else { const ok = a0 && a0 !== 'hub' && $('tab-' + a0) && !$('tab-' + a0).classList.contains('hide'); mudarAba(ok ? a0 : (chefe() ? 'ini' : 'dia')); } if (d0 && typeof window[d0.n] === 'function') setTimeout(() => { try { window[d0.n].apply(null, d0.a || []); } catch (e) {} }, 700); }
  carregarMetaHoje(); carregarVendHoje(); carregarPendencias(); carregarCk(); carregarReuniao(); carregarPlano(); setTimeout(desenharPush, 1200); carregarCmn(); carregarMe(); carregarCart(); clearInterval(timerExtra); timerExtra = setInterval(() => { if (!document.hidden) { carregarMetaHoje(); carregarVendHoje(); carregarPendencias(); carregarCmn(); } }, 900000);
  setTimeout(tirarSplash, 400);
  atualizar(); clearInterval(timerPoll); timerPoll = setInterval(() => { if (!document.hidden && (aba === 'fila' || (aba === casaAba_() && !chefe() && ++TICK_AG % 2 === 0))) { atualizarAuto_(); if (S && S.cargo === 'ADMIN' && ++TICK_REDE % 3 === 0) carregarRedeFila(); } }, 5000);
}
// ---------- checklist ----------
let CK = null, CK_T = null;
const turnoAgora = () => (new Date().getHours() < 15 ? 'ABERTURA' : 'FECHAMENTO');
function carregarCk() { if (S && loja) google.script.run.withSuccessHandler(desenharCk).withFailureHandler(() => {}).checklist(S.token, loja); }
const TURNO_TXT = { ABERTURA: '☀️ abertura', DIA: '🕐 durante o dia', FECHAMENTO: '🌙 fechamento' };
function listaTarefas(box, r, marcarT, conferir) {
  const ts = r.tarefas || []; if (!ts.length) return;
  ts.slice().sort((a, b) => (b.minha - a.minha) || (['ABERTURA', 'DIA', 'FECHAMENTO'].indexOf(a.turno) - ['ABERTURA', 'DIA', 'FECHAMENTO'].indexOf(b.turno))).forEach((t) => {
    const d = el('div', 'ck-it' + (t.feito ? ' ok' : '')); if (t.minha && !t.feito) d.style.background = 'var(--accentbg)';
    const tx = el('span', 't'); tx.append(document.createTextNode(t.texto)); const sb = el('small', '', (t.respNome ? '👤 ' + (t.minha ? 'você' : t.respNome) : '👥 qualquer pessoa') + ' · ' + (TURNO_TXT[t.turno] || '')); sb.style.cssText = 'display:block;opacity:.75'; tx.append(sb);
    d.append(el('i', '', t.feito ? '✓' : ''), tx); if (t.feito) d.append(el('small', '', t.feito.nome + ' ' + t.feito.hora));
    // conferência da gerente
    const cf = t.conf; if (cf) { const st = el('small', 'ck-cf ' + (cf.status === 'CONFERIDO' ? 'ok' : cf.status === 'REFAZER' ? 'bad' : 'esp'), cf.status === 'CONFERIDO' ? '✅ conferido por ' + cf.nome + ' ' + cf.hora : cf.status === 'REFAZER' ? '↩️ refazer (' + cf.nome + '): ' + cf.motivo : '🔎 aguardando conferência'); tx.append(st);
      if (conferir && r.podeEditar && cf.status === 'AGUARDANDO') { const bx = el('span', 'ck-cfb'), ok = el('button', 'btn sm ok', '✅ Conferido'), nv = el('button', 'btn sm', '↩️ Refazer');
        ok.addEventListener('click', (ev) => { ev.stopPropagation(); conferir(t.id, true, ''); });
        nv.addEventListener('click', async (ev) => { ev.stopPropagation(); const m = await pergunta_('O que precisa refazer? (ela recebe um aviso)'); if (m && m.trim()) conferir(t.id, false, m.trim()); });
        bx.append(ok, nv); tx.append(bx); } }
    d.addEventListener('click', () => marcarT(t.id, !t.feito)); box.append(d);
  });
}
function listaCk(box, r, turno, marcar) {
  box.replaceChildren(); box.classList.add('ck-l');
  const tt = el('div', 'tt'); r.turnos.forEach((t) => { const f = t.itens.filter((x) => x.feito).length, b = el('button', t.turno === turno ? 'on' : '', (t.turno === 'ABERTURA' ? '☀️ Abertura ' : '🌙 Fechamento ') + f + '/' + t.itens.length); b.addEventListener('click', (ev) => { ev.preventDefault(); listaCk(box, r, t.turno, marcar); CK_T = t.turno; }); tt.append(b); }); box.append(tt);
  const t = r.turnos.find((x) => x.turno === turno);
  t.itens.forEach((x) => { const d = el('div', 'ck-it' + (x.feito ? ' ok' : '')); d.append(el('i', '', x.feito ? '✓' : ''), el('span', 't', x.texto)); if (x.feito) d.append(el('small', '', x.feito.nome + ' ' + x.feito.hora)); d.addEventListener('click', () => marcar(turno, x.texto, !x.feito)); box.append(d); });
}
function desenharCk(r) {
  CK = r; setTimeout(() => { try { desenharAgora(); } catch (e) {} }, 0); const ts = r.tarefas || [], f = ts.filter((x) => x.feito).length;
  $('ck').classList.toggle('hide', !ts.length); $('ck-tit').textContent = '📋 Tarefas de hoje';
  const n = $('ck-n'); n.textContent = f + '/' + ts.length; n.classList.toggle('ok', ts.length && f === ts.length); $('ck-box').replaceChildren(); $('ck-box').classList.add('ck-l');
  listaTarefas($('ck-box'), r, (id, feito) => { const t = (CK.tarefas || []).find((x) => x.id === id), ant = t ? t.feito : null; if (t) { const d = new Date(); t.feito = feito ? { nome: primeiroNome(S.nome), hora: String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') } : null; desenharCk(CK); }
    rodar('marcarTarefa', [S.token, loja, id, feito], desenharCk, () => { if (t) { t.feito = ant; desenharCk(CK); } }); },
    (id, ok, motivo) => rodar('conferirTarefa', [S.token, loja, id, ok, motivo], (r2) => { desenharCk(r2); toast(ok ? 'Tarefa conferida ✅' : 'Pedido de refazer enviado ↩️'); if (typeof carregarPendencias === 'function') setTimeout(carregarPendencias, 300); }));
  const minhas = ts.filter((t) => t.minha && !t.feito).length; if (minhas) $('ck-tit').textContent += ' · ' + minhas + (minhas === 1 ? ' sua' : ' suas');
}
// ---------- atualizar o app ----------
let URL_APP = '';
function atualizarApp() {
  toast('Atualizando…');
  if (HOSPEDADO) { try { navigator.serviceWorker && navigator.serviceWorker.getRegistrations().then((rs) => rs.forEach((r) => r.update())); } catch (e) {}
    // o service worker baixa a versão nova por trás quando a página é pedida; espera um pouco para ela entrar antes de recarregar
    try { fetch('./index.html?atu=' + Date.now()).catch(() => {}); } catch (e) {} setTimeout(() => location.reload(), 2500); return; }
  const go = (u) => { if (u) { const a = document.createElement('a'); a.href = u; a.target = '_top'; document.body.append(a); a.click(); } else location.reload(); };
  if (URL_APP) go(URL_APP); else google.script.run.withSuccessHandler((u) => { URL_APP = u; go(u); }).withFailureHandler(() => location.reload()).urlDoApp();
}
// ---------- resumo do meu dia (depois das 17h) ----------
let POS_SUG = 0;
function resumoDia(m) {
  const conv = m.at ? m.v / m.at : 0, am = new Date(); am.setDate(am.getDate() + 1); const amIso = new Date(am.getTime() - am.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  const ret = CART ? CART.abertos.filter((c) => c.retorno === amIso).length : 0;
  const frase = conv >= 0.6 ? 'Dia excelente! Você está convertendo muito bem 🔥' : conv >= 0.4 ? 'Bom dia de vendas! Bora fechar com chave de ouro 💪' : m.v ? 'Cada venda conta. Amanhã é dia de virar o jogo 💜' : 'Dia difícil acontece. Use as dicas e chame suas clientes de retorno 💜';
  return '<b>🌙 Seu dia até agora:</b> ' + m.at + (m.at === 1 ? ' atendimento' : ' atendimentos') + ' · ' + m.v + (m.v === 1 ? ' venda' : ' vendas') + ' · conversão ' + PCT.format(conv) + (ret ? ' · ' + ret + (ret === 1 ? ' retorno' : ' retornos') + ' para amanhã' : '') + '<br>' + frase;
}
// ---------- carteira: contatos para retorno ----------
let CART = null;
function carregarCart() { if (S && S.cargo !== 'ADMIN') google.script.run.withSuccessHandler(desenharCart).withFailureHandler(() => {}).meusRetornos(S.token); }
function msgWa(c) { if (c.motivo === 'Pós-venda') return 'Oi, ' + primeiroNome(c.nome) + '! Aqui é a ' + CART.nomeEu + ', da Amorata' + (CART.loja && CART.loja !== 'TODAS' ? ' ' + CART.loja : '') + '. ' + (c.interesse ? 'Como ficou ' + c.interesse + '? ' : 'Gostou das peças? ') + 'Foi um prazer te atender! 💜'; return 'Oi, ' + primeiroNome(c.nome) + '! Aqui é a ' + CART.nomeEu + ', da Amorata' + (CART.loja && CART.loja !== 'TODAS' ? ' ' + CART.loja : '') + '. ' + (c.interesse ? 'Lembrei de você: ' + c.interesse + '. ' : '') + 'Posso te mandar umas fotos?'; }
function abrirFicha(q) {
  rodar('fichaCliente', [S.token, q], (lst) => abrirDet('Ficha da cliente', (b) => {
    if (!lst.length) { b.append(el('div', 'card', 'Nenhuma cliente encontrada com "' + q + '". Ela ainda não foi anotada no app.')); return; }
    lst.forEach((g) => {
      const c = el('div', 'card'), hd = el('div'); hd.style.cssText = 'display:flex;justify-content:space-between;gap:8px;align-items:center';
      const nm = el('div'); nm.append(el('b', '', g.nome), el('div', 'sm', g.whatsapp + ' · ' + g.registros.length + (g.registros.length === 1 ? ' registro' : ' registros') + (g.compras ? ' · comprou ' + g.compras + 'x' : '')));
      hd.append(nm);
      const fone = String(g.whatsapp || '').replace(/\D/g, ''); if (fone.length >= 10) { const wa = el('button', 'btn ok', '💬 WhatsApp'); wa.addEventListener('click', () => window.open('https://wa.me/55' + fone.replace(/^55/, '') + '?text=' + encodeURIComponent('Oi, ' + primeiroNome(g.nome) + '! Tudo bem? Aqui é a ' + primeiroNome(S.nome) + ' da Amorata 💜'), '_blank')); hd.append(wa); }
      c.append(hd);
      g.registros.forEach((x) => { const it = el('div'); it.style.cssText = 'margin-top:8px;border-top:1px solid var(--line);padding-top:6px'; it.append(el('div', 'sm', isoBR(x.quando) + ' · ' + x.loja + ' · com ' + x.quem), el('div', '', x.tipo + (x.texto ? ': ' + x.texto : '')), el('div', 'sm', x.status ? 'Situação: ' + x.status.toLowerCase() : '')); c.append(it); });
      b.append(c);
    });
  }));
}
function desenharCart(r) {
  CART = r; setTimeout(() => { try { desenharAgora(); } catch (e) {} }, 0); const box = $('cart-box'), card = $('cart'); card.classList.remove('hide'); box.replaceChildren();
  const n = $('cart-n'); n.textContent = r.chegaram ? '🛍️ ' + r.chegaram + ' chegou' : r.paraHoje ? r.paraHoje + ' hoje' : (r.abertos.length ? String(r.abertos.length) : ''); n.classList.toggle('ok', !r.paraHoje && !r.chegaram);
  if ((r.paraHoje || r.chegaram) && !desenharCart.aberto) { card.open = true; desenharCart.aberto = true; }
  { const bs = el('div'); bs.style.cssText = 'display:flex;gap:6px;margin:4px 0 10px'; const bi = el('input'); bi.placeholder = '🔎 Buscar cliente (nome ou WhatsApp)'; bi.style.flex = '1'; const bb = el('button', 'btn', 'Ver ficha'); const go = () => { if (bi.value.trim()) abrirFicha(bi.value.trim()); }; bb.addEventListener('click', go); bi.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); }); bs.append(bi, bb); box.append(bs); }
  desenharDesejos(r, box); if ((r.desejos || []).length && r.abertos.length) box.append(el('div', 'des-tit', '📞 Retornos'));
  if (!r.abertos.length && !(r.desejos || []).length) box.append(el('div', 'sub', 'Cliente saiu sem comprar e vai voltar? Anote o contato: o app te lembra no dia certo e você chama no WhatsApp.'));
  r.abertos.slice(0, desenharCart.tudo ? 15 : 3).forEach((c) => {
    const d = el('div', 'cart-it' + (c.atrasado ? ' atr' : c.hoje ? ' hj' : '')), t = el('b', '', c.nome);
    t.append(el('span', 'cart-tag' + (c.atrasado ? ' atr' : ''), c.atrasado ? 'atrasado · ' + isoBR(c.retorno).slice(0, 5) : c.hoje ? 'hoje' : isoBR(c.retorno).slice(0, 5)));
    d.append(t, el('div', 'sub', (c.motivo === 'Pós-venda' ? '📲 pós-venda' + (c.interesse ? ': ' + c.interesse : '') : (c.interesse || 'sem anotação') + (c.motivo ? ' · ' + c.motivo : ''))));
    const acs = el('div', 'acs');
    const wa = el('a', 'btn sm wa', '💬 WhatsApp'); wa.href = 'https://wa.me/55' + c.whatsapp + '?text=' + encodeURIComponent(msgWa(c)); wa.target = '_blank'; wa.rel = 'noopener';
    const fz = (st, txt, ok) => { const b = el('button', 'btn sm', txt); b.addEventListener('click', () => { b.disabled = true; rodar('concluirRetorno', [S.token, c.id, st, ''], (x) => { toast(ok); desenharCart(x); }, () => { b.disabled = false; }); }); return b; };
    const mais = el('button', 'btn sm', '⋯'); mais.addEventListener('click', () => escolher(c.nome, 'O que aconteceu com esse retorno?', [
      ['🛍️ Voltou e comprou', 'ok', () => { fechar(); rodar('concluirRetorno', [S.token, c.id, 'COMPROU', ''], (x) => { toast('Que demais! Retorno que virou venda 🎉'); desenharCart(x); }); }],
      ['⏰ Lembrar de novo em 2 dias', '', () => { fechar(); rodar('concluirRetorno', [S.token, c.id, 'ADIAR', ''], (x) => { toast('Combinado, te lembro de novo.'); desenharCart(x); }); }],
      ['🙅 Não quis', '', () => { fechar(); rodar('concluirRetorno', [S.token, c.id, 'DESISTIU', ''], (x) => { toast('Registrado. Bora para a próxima!'); desenharCart(x); }); }],
    ]));
    acs.append(wa, fz('FEITO', '✅ Falei', 'Retorno feito 👏'), mais); d.append(acs); box.append(d);
  });
  const esc = Math.max(0, (r.desejos || []).length - 3) + Math.max(0, r.abertos.length - 3);
  if (esc && !desenharCart.tudo) { const v = el('button', 'btn sm', 'Ver todas (+' + esc + ')'); v.style.marginTop = '8px'; v.addEventListener('click', () => { desenharCart.tudo = true; desenharCart(CART); }); box.append(v); }
  const rod = el('div', 'acs'); rod.style.display = 'flex'; rod.style.gap = '8px'; rod.style.marginTop = '10px';
  const nv = el('button', 'btn sm pri', '+ Anotar cliente'); nv.addEventListener('click', () => anotarCliente('', '')); rod.append(nv);
  const nd = el('button', 'btn sm', '🛍️ Avisar quando chegar'); nd.addEventListener('click', () => anotarCliente('', '', 0, true)); rod.append(nd); rod.style.flexWrap = 'wrap';
  if (r.feitosMes) rod.append(el('span', 'sub', 'No mês: ' + r.feitosMes + ' retornos · ' + r.compraramMes + ' compraram'));
  box.append(rod);
}
let PRODS = null;
function carregarProds(cb) { if (PRODS) return cb && cb(PRODS); google.script.run.withSuccessHandler((l) => { PRODS = l || []; cb && cb(PRODS); }).withFailureHandler(() => {}).nomesProdutos(S.token); }
function anotarCliente(interesse, motivoTxt, dias, soDesejo) {
  const pos = motivoTxt === 'Pós-venda';
  $('sh-t').textContent = soDesejo ? '🛍️ Avisar quando chegar' : pos ? '📲 Pós-venda' : '📞 Anotar para retorno';
  $('sh-s').textContent = soDesejo ? 'Quando a loja receber essa peça, o app te avisa (🔔) para chamar a cliente.' : 'O app te lembra no dia e abre o WhatsApp com uma mensagem pronta (você pode mudar antes de enviar).';
  const o = $('sh-o'); o.replaceChildren();
  const campo = (t, inp) => { const w = el('div'); w.style.marginBottom = '8px'; w.append(el('div', 'sub', t), inp); return w; };
  const nm = el('input'); nm.placeholder = 'Nome da cliente'; nm.maxLength = 60;
  const fo = el('input'); fo.placeholder = '68 99999-9999'; fo.inputMode = 'tel'; fo.maxLength = 20;
  const it = el('input'); it.placeholder = pos ? 'Ex.: o vestido de linho' : 'Ex.: vestido midi preto M'; it.maxLength = 120; it.value = interesse || '';
  const qd = el('select'); [['1', 'Amanhã'], ['2', 'Em 2 dias'], ['3', 'Em 3 dias'], ['7', 'Em 1 semana'], ['x', 'Escolher data…']].forEach(([v, t]) => qd.append(new Option(t, v))); qd.value = String(dias || 2);
  const dt = el('input'); dt.type = 'date'; dt.classList.add('hide'); qd.addEventListener('change', () => dt.classList.toggle('hide', qd.value !== 'x'));
  // avisar quando chegar: produto da lista (nome do USE) ou descrição da peça
  const av = el('label'); av.style.cssText = 'display:flex;gap:8px;align-items:center;font-weight:600;margin:4px 0'; const ck = el('input'); ck.type = 'checkbox'; ck.style.width = 'auto'; av.append(ck, document.createTextNode('🔔 Avisar quando chegar na loja'));
  const db = el('div', 'des-box'), pc_ = el('input'); pc_.placeholder = 'Nome do produto ou peça (ex.: vestido longo)'; pc_.maxLength = 80; pc_.setAttribute('list', 'dl-prod');
  let dl = $('dl-prod'); if (!dl) { dl = el('datalist'); dl.id = 'dl-prod'; document.body.append(dl); }
  carregarProds((l) => { if (!dl.children.length) l.forEach((n) => dl.append(new Option(n))); });
  const cr = el('input'); cr.placeholder = 'Cor (opcional)'; cr.maxLength = 20; const tm = el('input'); tm.placeholder = 'Tamanho'; tm.maxLength = 10; tm.style.maxWidth = '100px';
  const rw = el('div', 'des-row'); rw.append(cr, tm);
  db.append(el('div', 'sub', 'Escolha o produto da lista ou descreva a peça. O app compara com o que entrar no estoque.'), pc_, rw); pc_.style.marginTop = '6px'; rw.style.marginTop = '6px';
  const sug = String(interesse || '').trim(); if (sug) pc_.value = sug;
  ck.checked = !!soDesejo || /tamanho|falta|modelo|cor/i.test(motivoTxt || ''); db.classList.toggle('hide', !ck.checked); ck.addEventListener('change', () => db.classList.toggle('hide', !ck.checked));
  const desejo = () => { if (!ck.checked || !pc_.value.trim()) return null; const v = pc_.value.trim(), ehProd = PRODS && PRODS.indexOf(v) >= 0; return { produto: ehProd ? v : '', descricao: ehProd ? '' : v, cor: cr.value.trim(), tamanho: tm.value.trim() }; };
  const ok = el('button', 'btn pri big', soDesejo ? 'Salvar pedido' : 'Salvar contato');
  const fim = (x, msg) => { fechar(); toast(x.jaTem && x.jaTem.length ? '👀 Já tem na loja: ' + x.jaTem.slice(0, 2).join(', ') + '. Mostre para ela!' : msg); desenharCart(x); };
  ok.addEventListener('click', () => {
    const d = desejo(); if (ck.checked && !d) { toast('Escreva o produto ou a peça que ela queria.'); pc_.focus(); return; }
    ok.disabled = true;
    if (soDesejo) { rodar('salvarDesejo', [S.token, Object.assign({ cliente: nm.value, whatsapp: fo.value, loja: loja }, d)], (x) => fim(x, 'Combinado! Te aviso quando chegar 🛍️'), () => { ok.disabled = false; }); return; }
    const base = new Date(); let ret = '';
    if (qd.value === 'x') ret = dt.value; else { base.setDate(base.getDate() + Number(qd.value)); ret = new Date(base.getTime() - base.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); }
    rodar('salvarCliente', [S.token, { nome: nm.value, whatsapp: fo.value, interesse: it.value, motivo: motivoTxt || '', retorno: ret, loja: loja, desejo: d }], (x) => fim(x, d ? 'Salvo! Te lembro no dia e te aviso quando chegar 🛍️' : 'Contato salvo. Te lembro no dia 📞'), () => { ok.disabled = false; });
  });
  const c = el('button', 'btn big', 'Cancelar'); c.addEventListener('click', fechar);
  if (soDesejo) o.append(campo('Nome', nm), campo('WhatsApp com DDD', fo), db, ok, c);
  else if (pos) o.append(campo('Nome', nm), campo('WhatsApp com DDD', fo), campo('O que ela levou', it), campo('Quando chamar', qd), dt, ok, c);
  else o.append(campo('Nome', nm), campo('WhatsApp com DDD', fo), campo('O que ela procurava', it), campo('Quando chamar', qd), dt, av, db, ok, c);
  $('sheet').classList.remove('hide'); setTimeout(() => nm.focus(), 60);
}
function msgChegou(x) { return 'Oi, ' + primeiroNome(x.cliente) + '! Aqui é a ' + CART.nomeEu + ', da Amorata' + (CART.loja && CART.loja !== 'TODAS' ? ' ' + CART.loja : '') + '. Lembra que você procurava ' + (x.produto || x.descricao).toLowerCase() + '? Chegou aqui na loja! Quer que eu separe pra você? 💜'; }
function desenharDesejos(r, box) {
  const ds = r.desejos || []; if (!ds.length) return;
  box.append(el('div', 'des-tit', '🛍️ Esperando chegar' + (r.chegaram ? ' · ' + r.chegaram + (r.chegaram === 1 ? ' chegou!' : ' chegaram!') : '')));
  ds.slice(0, desenharCart.tudo ? 15 : 3).forEach((x) => {
    const ch = x.status === 'CHEGOU', d = el('div', 'cart-it' + (ch ? ' chegou' : '')), t = el('b', '', x.cliente);
    t.append(el('span', 'cart-tag', ch ? 'chegou!' : 'esperando'));
    const det = (x.produto || x.descricao) + [x.cor && (x.produto || x.descricao).toLowerCase().indexOf(x.cor.toLowerCase()) < 0 ? ' · ' + x.cor : '', x.tamanho ? ' · tam. ' + x.tamanho : ''].join('');
    d.append(t, el('div', 'sub', det + (ch && x.achado ? ' → entrou: ' + x.achado : ' · desde ' + isoBR(x.criado).slice(0, 5))));
    const acs = el('div', 'acs');
    const fz = (st, txt, ok) => { const b = el('button', 'btn sm', txt); b.addEventListener('click', () => { b.disabled = true; rodar('concluirDesejo', [S.token, x.id, st], (y) => { toast(ok); desenharCart(y); }, () => { b.disabled = false; }); }); return b; };
    if (ch) { const wa = el('a', 'btn sm wa', '💬 Avisar no WhatsApp'); wa.href = 'https://wa.me/55' + x.whatsapp + '?text=' + encodeURIComponent(msgChegou(x)); wa.target = '_blank'; wa.rel = 'noopener'; acs.append(wa, fz('AVISADA', '✅ Avisei', 'Boa! Agora é torcer para ela vir 💜')); }
    const mais = el('button', 'btn sm', '⋯'); mais.addEventListener('click', () => escolher(x.cliente, 'O que aconteceu com esse pedido?', [
      ['🛍️ Ela comprou', 'ok', () => { fechar(); rodar('concluirDesejo', [S.token, x.id, 'COMPROU'], (y) => { toast('Que demais! Pedido que virou venda 🎉'); desenharCart(y); }); }],
      ['🙅 Não quer mais', '', () => { fechar(); rodar('concluirDesejo', [S.token, x.id, 'DESISTIU'], (y) => { toast('Registrado.'); desenharCart(y); }); }],
    ]));
    acs.append(mais); d.append(acs); box.append(d);
  });
}
// ---------- minha escala e troca de folga ----------
const DS2 = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
function carregarMe() { if (S && S.cargo !== 'ADMIN') google.script.run.withSuccessHandler(desenharMe).withFailureHandler(() => {}).minhaEscala(S.token); }
function desenharMe(r) {
  if (!r || !r.temEscala) { $('me').classList.add('hide'); return; }
  $('me').classList.remove('hide'); const b = $('me-box'); b.replaceChildren();
  const fol = r.dias.slice(0, 7).filter((d) => d.status && d.status !== 'TRABALHA').map((d) => DS2[new Date(d.data + 'T12:00:00').getDay()]);
  $('me-n').textContent = fol.length ? 'folga: ' + fol.join(', ') : '';
  const g = el('div', 'esc-d');
  r.dias.slice(0, 14).forEach((d, i) => { const dd = new Date(d.data + 'T12:00:00'), c = el('div', (d.status === 'TRABALHA' ? 't' : d.status ? 'f' : '') + (d.feriado ? ' fe' : '') + (i === 0 ? ' h' : '')); c.append(document.createTextNode(DS2[dd.getDay()]), el('b', '', String(dd.getDate())), document.createTextNode(d.feriado ? 'feriado' : d.status === 'TRABALHA' ? 'trabalha' : d.status ? d.status.toLowerCase().replace('folga de feriado', 'folga') : '—')); c.title = d.feriado || ''; g.append(c); });
  b.append(g);
  r.pedidos.forEach((p) => b.append(el('div', 'ped', (p.status === 'PENDENTE' ? '⏳ ' : p.status === 'APROVADA' ? '✅ ' : '❌ ') + 'Troca: folgar ' + isoBR(p.folgar).slice(0, 5) + ', trabalhar ' + isoBR(p.trabalhar).slice(0, 5) + ' · ' + p.status.toLowerCase())));
  const bt2 = el('button', 'btn sm', '🔁 Pedir troca de folga'); bt2.style.marginTop = '10px'; bt2.addEventListener('click', () => pedirTrocaUI(r)); b.append(bt2);
}
function pedirTrocaUI(r) {
  $('sh-t').textContent = 'Pedir troca de folga'; $('sh-s').textContent = 'A gerente recebe o pedido e aprova ou não. Se aprovar, sua escala muda sozinha.';
  const o = $('sh-o'); o.replaceChildren();
  const op = (filtro) => r.dias.filter(filtro).map((d) => new Option(DS2[new Date(d.data + 'T12:00:00').getDay()] + ' ' + isoBR(d.data).slice(0, 5) + (d.feriado ? ' (feriado)' : ''), d.data));
  const l1 = el('div', 'sub', 'Quero folgar no dia:'), s1 = el('select'); s1.append(...op((d) => d.status === 'TRABALHA'));
  const l2 = el('div', 'sub', 'E trabalho no lugar no dia:'), s2 = el('select'); s2.append(...op((d) => d.status && d.status !== 'TRABALHA'));
  const mt = el('input'); mt.placeholder = 'Motivo (opcional)'; mt.maxLength = 120;
  const ok = el('button', 'btn pri big', 'Enviar pedido'); ok.addEventListener('click', () => { ok.disabled = true; rodar('pedirTroca', [S.token, s1.value, s2.value, mt.value], (r2) => { fechar(); toast('Pedido enviado para a gerente 🔁'); desenharMe(r2); }, () => { ok.disabled = false; }); });
  const c = el('button', 'btn big', 'Cancelar'); c.addEventListener('click', fechar);
  if (!s1.options.length || !s2.options.length) { o.append(el('div', 'vazio', 'Não encontrei dias de trabalho e de folga nas próximas 3 semanas para trocar.'), c); }
  else o.append(l1, s1, l2, s2, mt, ok, c);
  $('sheet').classList.remove('hide');
}
// vendido de hoje da vendedora pelo USE (o app importa as vendas do dia ao longo do dia): é o número do card "vendido" na tela Agora
function carregarVendHoje() {
  if (!S || chefe() || S.cargo === 'AUXILIAR' || S.cargo === 'ESTOQUISTA') return;
  google.script.run.withSuccessHandler((r) => {
    const eu = ((r && r.consultoras) || []).filter((c) => c.eu);
    VH = { dia: diaISO(0), venda: eu.reduce((a, c) => a + (c.venda || 0), 0), tem: eu.length > 0 };
    try { desenharAgora(); } catch (e) {}
  }).withFailureHandler(() => {}).metas(S.token, 'TODAS', 'hoje');
}
function carregarMetaHoje() { if (S) google.script.run.withSuccessHandler((m) => { MH = m; desenharMetaHoje(); if (aba === casaAba_()) desenharMenu(); }).withFailureHandler(() => {}).minhaMetaHoje(S.token); }
function desenharMetaHoje() {
  const b = $('eu-meta'); if (!b) return;
  if (!MH || MH.loja) { b.classList.add('hide'); return; } // gerente sem meta individual: a meta da loja já está no Início
  b.classList.remove('hide'); b.replaceChildren();
  if (MH.folga) { b.textContent = '🌴 Hoje é sua folga — bom descanso! Você está com ' + pc(MH.pct) + ' da meta do mês' + (MH.restam ? ' · ' + MH.restam + (MH.restam === 1 ? ' dia de trabalho restante' : ' dias de trabalho restantes') : '') + '.'; return; }
  if (MH.batida) { b.textContent = '🏆 Meta do mês batida! Agora é rumo à meta desafio.'; return; }
  if (!MH.restam) { b.textContent = '📅 ' + pc(MH.pct) + ' da meta do mês · sem dias de trabalho restantes no calendário'; return; }
  const n = MH.tkm ? Math.ceil(MH.porDia / MH.tkm) : null, feito = E && E.hoje && E.hoje.meu ? E.hoje.meu.rs || 0 : 0;
  b.append('🎯 Sua meta de hoje: '); b.append(el('b', '', rs(MH.porDia)));
  if (n && n <= 30) b.append(' · cerca de ' + n + (n === 1 ? ' venda' : ' vendas'));
  if (feito) { const pr = el('div', 'prog'); const i = el('i', feito >= MH.porDia ? 'ok' : ''); i.style.width = Math.min(100, feito / MH.porDia * 100) + '%'; pr.append(i); b.append(pr); b.append(el('div', 'sub', feito >= MH.porDia ? '✅ Meta de hoje batida: ' + rs(feito) + ' registrados!' : rs(feito) + ' registrados hoje · faltam ' + rs(MH.porDia - feito))); }
  b.append(el('div', 'sub', pc(MH.pct) + ' da meta do mês · ' + MH.restam + (MH.restam === 1 ? ' dia de trabalho restante' : ' dias de trabalho restantes')));
  if (MH.metaOnline && MH.porDiaOnline > 0) { const o = el('div', 'mh-onl'); o.append('🛍️ Online hoje: ', el('b', '', rs(MH.porDiaOnline)), ' · meta online do mês ' + rs(MH.metaOnline)); b.append(o); }
}
// resposta imediata nos botões das pendências: trava o item, mostra "salvando" e confirma na hora
function pendClique(x, q, fn, args, okTxt) {
  if (x.classList.contains('enviando')) return;
  // resposta na hora: já marca como feito; se o servidor recusar, volta como estava
  x.classList.add('enviando'); const orig = [...x.childNodes]; x.classList.add('feito'); x.replaceChildren(el('div', '', '✓ ' + okTxt)); toast(okTxt);
  rodar(fn, args, () => { x.classList.remove('enviando'); setTimeout(carregarPendencias, 900); }, () => { x.classList.remove('enviando', 'feito'); x.replaceChildren(...orig); });
}
function carregarPendencias() {
  if (!S || !chefe()) { $('pend').classList.add('hide'); return; }
  google.script.run.withSuccessHandler((l) => {
    const b = $('pend'); b.replaceChildren();
    (l || []).forEach((p) => {
      if (p.tipo === 'feriado') {
        const x = el('button', p.grave ? 'grave' : ''); x.append(el('div', '', '🎉 ' + (S.lojas.length > 1 ? p.loja + ': ' : '') + p.texto));
        const pb = el('div', 'pb'); [['ABRE', 'Abre', 'ok'], ['FECHA', 'Não abre', 'bad']].forEach(([k, t, c]) => { const q = el('span', 'btn ' + c, t); q.addEventListener('click', (ev) => { ev.stopPropagation(); pendClique(x, q, 'decidirFeriado', [S.token, p.loja, p.data, k, '', ''], 'Feriado confirmado: loja ' + (k === 'ABRE' ? 'abre' : 'não abre')); }); pb.append(q); });
        x.append(pb); x.addEventListener('click', () => { $('g-loja').value = p.loja; mudarAba('gest'); setTimeout(() => $('sg-esc').click(), 50); }); b.append(x); return;
      }
      if (p.tipo === 'troca') {
        const x = el('button', ''); x.append(el('div', '', '🔁 ' + (S.lojas.length > 1 ? p.loja + ': ' : '') + p.texto));
        const pb = el('div', 'pb'); [[true, 'Aprovar', 'ok'], [false, 'Recusar', 'bad']].forEach(([k, t, c]) => { const q = el('span', 'btn ' + c, t); q.addEventListener('click', (ev) => { ev.stopPropagation(); pendClique(x, q, 'decidirTroca', [S.token, p.id, k], k ? 'Troca aprovada. A escala já foi ajustada.' : 'Troca recusada'); }); pb.append(q); });
        x.append(pb); b.append(x); return;
      }
      if (p.tipo === 'pdesc') { const x = el('button', ''); x.append(el('div', '', '🩹 ' + p.texto), el('span', '', 'Aprovar ›')); x.addEventListener('click', () => abrirDescontos(p.id)); b.append(x); return; }
      if (p.tipo === 'auditoria') { const x = el('button', p.grave ? 'grave' : ''); x.append(el('div', '', '🕵️ ' + (S.lojas.length > 1 && S.cargo !== 'ADMIN' ? p.loja + ': ' : '') + p.texto), el('span', '', S.cargo === 'ADMIN' ? 'Decidir ›' : 'Responder ›')); x.addEventListener('click', () => abrirAuditoria(p.id)); b.append(x); return; }
      if (p.tipo === 'ritmo') { const x = el('button', ''); x.append(el('div', '', '⏱️ ' + (S.lojas.length > 1 ? p.loja + ': ' : '') + p.texto), el('span', '', 'Ver ›')); x.addEventListener('click', () => { verResultados(); setTimeout(() => $('i-ritmo-box').scrollIntoView({ behavior: 'smooth' }), 300); }); b.append(x); return; }
      if (p.tipo === 'check') { const x = el('button', ''); x.append(el('div', '', '✅ ' + (S.lojas.length > 1 ? p.loja + ': ' : '') + p.texto), el('span', '', 'Ver ›')); x.addEventListener('click', () => { if (S.lojas.length > 1) { loja = p.loja; $('sel-loja').value = loja; salvar(); atualizar(); } CK_T = 'ABERTURA'; mudarAba(casaAba_()); carregarCk(); $('ck').open = true; $('ck').scrollIntoView({ behavior: 'smooth' }); }); b.append(x); return; }
      const x = el('button', p.grave ? 'grave' : ''); x.append(el('div', '', (p.tipo === 'metas' ? '🎯 ' : p.tipo === 'escala' ? '🗓️ ' : '📥 ') + (S.lojas.length > 1 ? p.loja + ': ' : '') + p.texto), el('span', '', p.tipo === 'metas' || p.tipo === 'escala' ? 'Cadastrar ›' : 'Importar ›'));
      x.addEventListener('click', () => { $('g-loja').value = p.loja; mudarAba('gest'); setTimeout(() => $(p.tipo === 'metas' ? 'sg-met' : p.tipo === 'escala' ? 'sg-esc' : 'sg-imp').click(), 50); });
      b.append(x);
    });
    const its = [...b.children]; if (its.length > 3 && !carregarPendencias.todas) { its.slice(3).forEach((x) => x.classList.add('hide')); const m = el('button', 'mais'); m.append(el('div', '', '+ ' + (its.length - 3) + (its.length - 3 === 1 ? ' pendência' : ' pendências')), el('span', '', 'Ver ›')); m.addEventListener('click', () => { carregarPendencias.todas = true; its.forEach((x) => x.classList.remove('hide')); m.remove(); }); b.append(m); }
    b.classList.toggle('hide', aba !== 'ini' || !b.childElementCount);
    try { desenharAgora(); } catch (e) {}
  }).withFailureHandler(() => {}).pendencias(S.token);
}
// ---------- ADMIN: supervisão das filas de todas as lojas ----------
let REDE_F = null, TICK_REDE = 0;
function carregarRedeFila() { if (!S || S.cargo !== 'ADMIN') return; google.script.run.withSuccessHandler((l) => { REDE_F = l; desenharRedeFila(); }).withFailureHandler(() => {}).filasRede(S.token); }
function desenharRedeFila() {
  const b = $('rede-fila'); if (!Array.isArray(REDE_F) || !b) return; b.replaceChildren();
  if (!loja || S.lojas.indexOf(loja) < 0) loja = S.lojas[0];
  const tf = REDE_F.reduce((a, x) => a + (x.fila || 0), 0), ta = REDE_F.reduce((a, x) => a + (x.at || 0), 0);
  const t = el('div', 'rt'); t.append(el('b', '', '👀 Filas das lojas agora'), el('span', '', tf + ' na fila · ' + ta + ' em atendimento')); b.append(t);
  const g = el('div', 'rg');
  REDE_F.forEach((x) => {
    const c = el('button', 'rf' + (x.loja === loja ? ' on' : '') + (x.fechada ? ' off' : '')); c.append(el('b', '', x.loja));
    if (x.erro) c.append(el('div', 's', 'sem dados agora'));
    else if (x.fechada) c.append(el('div', 's', 'fechada hoje'));
    else {
      const parada = !x.fila && !x.at; if (parada && x.hojeAt) c.classList.add('alerta');
      c.append(el('div', 'l', '👥 ' + x.fila + ' na fila · 🛍️ ' + x.at + ' atendendo' + (x.pausa ? ' · ☕ ' + x.pausa : '')));
      c.append(el('div', 's', x.prox ? 'Próxima: ' + x.prox : parada ? 'ninguém na fila agora' : 'fila vazia'));
      c.append(el('div', 's', 'Hoje: ' + x.hojeAt + ' atend. · ' + x.hojeV + ' vendas' + (x.hojeAt ? ' · ' + Math.round(x.hojeV / x.hojeAt * 100) + '%' : '')));
    }
    c.addEventListener('click', () => { if (loja === x.loja) return; loja = x.loja; const sl = $('sel-loja'); if (sl) sl.value = x.loja; salvar(); E = null; desenharRedeFila(); atualizar(); try { carregarCk(); } catch (e) {} });
    g.append(c);
  });
  b.append(g, el('div', 'sub', 'Abaixo, a fila de ' + loja + ' ao vivo. Toque em outra loja para trocar.'));
  b.lastChild.style.margin = '8px 2px 0';
}
// fila: quando nada muda por um tempo, pergunta ao servidor com menos frequência (5 s → 10 s); qualquer mudança ou toque volta a 5 s
let EST_ULT = '', EST_IGUAL = 0, EST_PULA = 0;
function atualizar(forcar) { if (!S || ocupado) return; rodar('estado', [S.token, loja], (r) => { try { const h = JSON.stringify(Object.assign({}, r, { agora: 0 })); if (h === EST_ULT) EST_IGUAL++; else { EST_IGUAL = 0; EST_ULT = h; } } catch (e) {} desenhar(r); }); }
function atualizarAuto_() { const pular = EST_IGUAL >= 4 ? 1 : 0; if (EST_PULA < pular) { EST_PULA++; return; } EST_PULA = 0; atualizar(); }
document.addEventListener('pointerdown', () => { EST_IGUAL = 0; EST_PULA = 0; }, { passive: true, capture: true });

// ---------- ações ----------
// botão tocado por último: mostra "carregando" nele na hora, enquanto o servidor responde
let ULT_BT = null, ULT_BT_T = 0;
document.addEventListener('pointerdown', (e) => { const b = e.target && e.target.closest && e.target.closest('button, .btn'); if (b) { ULT_BT = b; ULT_BT_T = Date.now(); } }, true);
function marcarCarregando() { const b = Date.now() - ULT_BT_T < 1500 ? ULT_BT : null; if (!b || !b.isConnected || b.classList.contains('carregando')) return () => {}; b.classList.add('carregando'); const sp = el('span', 'spin'); b.prepend(sp); return () => { b.classList.remove('carregando'); sp.remove(); }; }
const REG_TXT = { retirar: 'Retirando da fila…', atender: 'Registrando o atendimento…', encerrar: 'Registrando…', entrar: 'Entrando na fila…', pausa: 'Saindo da fila…', mais: 'Abrindo mais uma cliente…', cancelar: 'Desfazendo…', mover: 'Mudando a ordem…' };
function regAviso_(txt, ok) { // aviso grande no meio da tela: a vendedora vê na hora que o toque foi recebido
  let r = $('reg-ov'); if (!r) { r = el('div'); r.id = 'reg-ov'; document.body.append(r); }
  r.className = ok ? 'ok' : ''; r.replaceChildren(el('span', ok ? '' : 'spin'), el('b', '', txt)); r.style.display = 'flex';
  clearTimeout(r._t); if (ok) r._t = setTimeout(() => { r.style.display = 'none'; }, 900);
}
function regFim_() { const r = $('reg-ov'); if (r) { clearTimeout(r._t); r.style.display = 'none'; } }
function fazer(tipo, alvo, dados, msg) {
  if (ocupado) { try { navigator.vibrate && navigator.vibrate(20); } catch (e) {} return; }
  const fim = marcarCarregando(); ocupado = true; fechar(); document.body.classList.add('ocupado');
  try { navigator.vibrate && navigator.vibrate(40); } catch (e) {} regAviso_(REG_TXT[tipo] || 'Registrando…');
  const solta = () => { fim(); ocupado = false; document.body.classList.remove('ocupado'); };
  rodar('acao', [S.token, loja, tipo, alvo, dados || {}], (e) => { solta(); desenhar(e); if (tipo === 'atender') { document.body.classList.add('recem'); setTimeout(() => document.body.classList.remove('recem'), 3000); if (alvo === S.usuario && !(e && e.repetido) && !telaLoja()) setTimeout(() => conhecerCliente(false), 700); }
    if (e && e.repetido) { regAviso_('✅ Já estava registrado', true); return; } regAviso_('✅ Pronto!', true);
    if (msg && alvo === S.usuario) { const t = typeof msg === 'function' ? msg(e) : msg; if (t) toast(t); } }, (er) => { solta(); regFim_(); if (semRede_(er)) { filaOff_('acao', [loja, tipo, alvo, dados || {}], ({ entrar: 'entrada na fila', atender: 'início do atendimento', encerrar: 'fim do atendimento', pausa: 'saída da fila', mais: 'mais uma cliente', retirar: 'retirada da fila', cancelar: 'desfazer', mover: 'mudança de ordem' })[tipo] || 'ação da fila'); } });
}
// ---------- mensagens, dicas e guia ----------
const DICAS = [
  'Receba com um sorriso e um "seja bem-vinda!" antes de qualquer pergunta.',
  'Pergunte para qual ocasião é a peça: trabalho, festa ou dia a dia. Fica mais fácil acertar.',
  'Leve dois tamanhos para o provador: o que ela pediu e um acima.',
  'Montou o look? Ofereça a peça que completa: um acessório ou a terceira peça. Assim sobe o PA.',
  'Elogie com sinceridade quando ela provar: "esse tom ficou lindo em você".',
  'Antes de fechar a venda, lembre do cashback: é motivo para ela voltar.',
  'Cliente "só olhando"? Mostre as novidades e convide para provar sem compromisso.',
  'Peça o WhatsApp da cliente: é venda futura nas agendas do +Q1.',
  'Fale do benefício, não só do preço: tecido, caimento e quantas vezes ela vai usar.',
  'Chame a cliente pelo nome. Atendimento pessoal vende mais.',
  'Enquanto espera a vez, arrume a arara e confira as novidades: quem conhece o produto vende melhor.',
  'Peça indicação: "tem alguma amiga que ia amar essa coleção?"',
];
// frases extras para "Experimente falar" (somadas à frase do COACH), escolhidas pelo dia
const FALAS_EXTRA = {
  'Só olhando': ['“Essa aqui é a queridinha das clientes essa semana. Quer sentir o tecido?”', '“Se quiser provar alguma, me chama que eu já separo o seu tamanho.”', '“Você procura algo para o dia a dia ou para alguma ocasião especial?”'],
  'Voltará depois': ['“Quer que eu separe para você até amanhã?”', '“Me passa seu WhatsApp? Te mando a foto e aviso se ficar a última peça.”', '“Ficou com alguma dúvida? Posso te ajudar a decidir agora.”'],
  'Não tinha o tamanho/cor': ['“Deixa eu ver na outra loja: se tiver, te aviso ainda hoje.”', '“Nesse tamanho tenho essa outra, que tem o mesmo caimento. Quer provar?”', '“Me passa seu WhatsApp que eu te aviso assim que chegar.”'],
  'Achou caro': ['“Essa você usa no trabalho e no fim de semana, então sai mais em conta do que parece.”', '“E ainda volta cashback para a próxima compra.”', '“Posso parcelar para você no cartão.”'],
  'Não gostou do modelo': ['“O que você mais gosta de usar? Assim eu acerto no que te mostrar.”', '“Esse tecido é diferente, veste muito bem. Prova para ver?”', '“Separei duas opções num estilo bem diferente, quer ver?”'],
};
// dicas para o indicador que ficou abaixo da média (uma por dia, em rodízio)
const DICAS_IND = {
  'Peças por venda': { i: '👗', d: ['Desafio do dia: oferecer a peça que completa o look em todo atendimento.', 'Antes de fechar a venda, mostre um acessório que combina com o que ela levou.', 'Monte o look completo no provador: blusa, calça e um acessório.', 'Pergunte: "já tem um sapato ou cinto que combine com essa?"'] },
  'Ticket médio': { i: '💎', d: ['Apresente primeiro as peças de maior valor e mostre o look completo.', 'Mostre a novidade mais especial da semana logo no começo do atendimento.', 'Sugira o conjunto em vez da peça avulsa.', 'Fale do tecido e do acabamento antes de falar do preço.'] },
  'Conversão': { i: '🎯', d: ['Leve sempre 2 opções ao provador e convide toda cliente para provar.', 'Convide para provar logo nos primeiros minutos: quem prova compra mais.', 'Antes de deixar a cliente sair, ofereça uma última opção.', 'Pergunte a ocasião e mostre só o que combina com ela.'] },
};
const DICA_PERDA = {
  'Só olhando': 'Tudo bem! Da próxima vez, convide para provar uma novidade: quem prova compra mais.',
  'Voltará depois': 'Pegou o WhatsApp dela? Mande uma foto da peça amanhã 😉',
  'Não gostou do modelo': 'Mostre um estilo diferente: às vezes ela só não encontrou o dela ainda.',
  'Não tinha o tamanho/cor': 'Ofereça buscar em outra loja ou avisar quando chegar.',
  'Produto em falta': 'Anote o que ela procurava e avise a gerente: isso ajuda nas compras.',
  'Achou caro': 'Fale do valor: qualidade, caimento, quantas vezes vai usar. E lembre do cashback.',
  'Troca/devolução': 'Troca bem feita fideliza. Aproveite para mostrar as novidades.',
};
const COACH = {
  'Só olhando': { t: 'Cliente “só olhando”', d: ['Troque o “posso ajudar?” por um comentário sobre uma peça: “Essa chegou ontem e está saindo muito!”', 'Dê espaço, mas fique por perto. Volte em 1 ou 2 minutos com uma sugestão.', 'Convide para provar: quem prova compra muito mais.', 'Pergunte a ocasião: “É para o dia a dia ou para algum evento?”'], f: '“Fica à vontade! Só te mostro uma novidade que chegou essa semana, combina muito com o que você está olhando.”' },
  'Voltará depois': { t: 'Ela vai voltar depois', d: ['Peça o WhatsApp para mandar fotos e avisar das novidades.', 'Ofereça separar a peça até o fim do dia: cria compromisso.', 'Descubra o motivo real: preço, dúvida ou quer mostrar para alguém?', 'Mande mensagem no dia seguinte com a foto da peça.'], f: '“Quer que eu separe para você até amanhã? Te mando uma foto no WhatsApp para você mostrar.”' },
  'Não gostou do modelo': { t: 'Não gostou do modelo', d: ['Pergunte o que não agradou: tecido, caimento ou cor?', 'Mostre um estilo diferente, não mais do mesmo.', 'Monte um look completo: às vezes a peça sozinha não convence.', 'Leve ao provador 2 opções além da que ela escolheu.'], f: '“O que você mais gosta de usar no dia a dia? Assim eu acerto no que te mostrar.”' },
  'Não tinha o tamanho/cor': { t: 'Faltou tamanho ou cor', d: ['Ofereça buscar em outra loja Amorata ou enviar para ela.', 'Sugira uma peça parecida que tenha no tamanho dela.', 'Anote o contato para avisar quando chegar.', 'Registre o tamanho e a cor que faltaram: ajuda nas compras.'], f: '“Esse tamanho acabou aqui, mas posso ver na outra loja e te aviso ainda hoje. Pode ser?”' },
  'Produto em falta': { t: 'Produto em falta', d: ['Mostre a alternativa mais próxima do que ela procurava.', 'Anote o contato e avise quando chegar.', 'Registre o que ela procurava: a gerência vê isso nas compras.'], f: '“Esse acabou, mas tenho um parecido que veste super bem. Posso te mostrar?”' },
  'Achou caro': { t: 'Achou caro', d: ['Fale do valor antes do preço: tecido, caimento, durabilidade.', 'Mostre as várias formas de usar a peça (vale cada uso).', 'Lembre do cashback e das formas de pagamento.', 'Ofereça uma opção de valor menor sem desvalorizar a primeira.'], f: '“Essa peça você usa no trabalho e no fim de semana. E ainda volta cashback para a próxima compra.”' },
  'Troca/devolução': { t: 'Troca ou devolução', d: ['Faça a troca com rapidez e simpatia: fideliza.', 'Mostre as novidades enquanto ela escolhe a nova peça.', 'Sugira um complemento para a peça trocada.'], f: '“Já que você está aqui, chegou uma blusa que fica linda com essa peça. Quer ver?”' },
  'Outro': { t: 'Não vendeu', d: ['Lembre o que ela comentou e anote para a próxima visita.', 'Sorriso e despedida calorosa: a próxima visita começa agora.', 'Convide para seguir a loja e receber as novidades.'], f: '“Foi um prazer te atender! Volta para ver as novidades que chegam toda semana.”' },
};
function contarPerda(m) { const k = 'amorata_perdas_' + hojeStr(); let o = {}; try { o = JSON.parse(localStorage.getItem(k) || '{}'); } catch (e) {} o[m] = (o[m] || 0) + 1; try { localStorage.setItem(k, JSON.stringify(o)); } catch (e) {} return o[m]; }
function coachPerda(m, prod, nome, tablet) {
  const c = COACH[m] || COACH.Outro, n = tablet ? 0 : contarPerda(m), off = Math.floor(Date.now() / 60000) % c.d.length;
  const dicas = [c.d[off], c.d[(off + 1) % c.d.length]];
  $('sh-t').textContent = '💡 Para a próxima cliente'; $('sh-s').textContent = '';
  const o = $('sh-o'); o.replaceChildren(); const box = el('div', 'coach');
  box.append(el('div', 'mot', (nome ? primeiroNome(nome) + ' · ' : '') + 'Motivo: ' + m + (prod ? ' · procurava ' + prod : '')));
  if (n >= 2) box.append(el('div', 'padrao', 'É a ' + n + 'ª vez hoje com “' + m + '”. Vale focar nisso no próximo atendimento.'));
  const ul = el('ul'); dicas.forEach((d) => ul.append(el('li', '', d))); box.append(ul);
  box.append(el('div', 'frase', 'Experimente dizer: ' + c.f));
  if (prod) box.append(el('div', 'sub', '📝 Anotado: a gerência vê o que as clientes procuravam e não encontraram.'));
  if (!tablet && S && S.cargo !== 'ADMIN' && /Voltará|tamanho|falta|modelo|caro/i.test(m)) { const an = el('button', 'btn big', /tamanho|cor|falta|modelo/i.test(m) ? '🛍️ Anotar e avisar quando chegar' : '📞 Anotar contato para retorno'); an.addEventListener('click', () => anotarCliente(prod || '', m)); box.append(an); }
  const b = el('button', 'btn pri big', 'Bora para a próxima 💪'); b.addEventListener('click', fechar); box.append(b);
  o.append(box); $('sheet').classList.remove('hide');
  if (tablet) { clearTimeout(coachPerda.h); coachPerda.h = setTimeout(() => { if (o.contains(box)) fechar(); }, 15000); }
}
// ---------- confidencialidade ----------
let PRIV_T = null;
const telaLoja = () => typeof T !== 'undefined' && T;
function protecao(on) {
  const m = $('marca'); if (m) m.remove(); const pb = $('priv-b'); if (pb) pb.remove(); clearTimeout(PRIV_T);
  document.body.classList.remove('logado', 'priv', 'fora');
  if (!on || !S) return;
  document.body.classList.add('logado');
  const txt = (primeiroNome(S.nome) + ' · ' + (S.usuario || '') + ' · ' + new Date().toLocaleDateString('pt-BR')).replace(/[<>&"]/g, '');
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="190"><text x="150" y="100" text-anchor="middle" transform="rotate(-28 150 95)" font-family="Inter,Arial,sans-serif" font-size="15" fill="#3a2a4a">' + txt + '</text></svg>';
  const w = el('div'); w.id = 'marca'; w.style.backgroundImage = 'url("data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg) + '")'; document.body.append(w);
}
function ocultarValores() {}
const sairDeFoco = () => { if (!S) return; document.body.classList.add('fora'); ocultarValores(); };
const voltarFoco = () => document.body.classList.remove('fora');
document.addEventListener('visibilitychange', () => { if (document.hidden) sairDeFoco(); else voltarFoco(); });
window.addEventListener('pagehide', sairDeFoco); window.addEventListener('blur', sairDeFoco); window.addEventListener('focus', voltarFoco); window.addEventListener('pageshow', voltarFoco);
['copy', 'cut'].forEach((ev) => document.addEventListener(ev, (e) => { if (!S) return; const tag = e.target && e.target.tagName; if (tag === 'INPUT' || tag === 'TEXTAREA') return; e.preventDefault(); toast('🔒 Conteúdo do app protegido.'); }));
document.addEventListener('contextmenu', (e) => { if (!S) return; const tag = e.target && e.target.tagName; if (tag !== 'INPUT' && tag !== 'TEXTAREA') e.preventDefault(); });
function cabecalho(loja) {
  if (!S) { if (loja) $('t-loja').textContent = loja; return; } const l = S.cargo === 'ADMIN' ? 'todas as lojas' : loja || (S.lojas && S.lojas.length === 1 ? S.lojas[0] : '');
  $('t-loja').textContent = primeiroNome(S.nome); $('t-user').textContent = saudacao() + (l ? ' · ' + l : '') + (chefe() ? ' · ' + S.cargo.toLowerCase() : '');
}
// nome curto sem confundir: se duas pessoas da lista começam com o mesmo nome (MARIA DA GLORIA × MARIA SUELEN), usa o nome seguinte
function nomeCurto(nome, lista) {
  const pts = String(nome || '').trim().split(/\s+/).filter((x) => !/^(da|de|do|das|dos|e)$/i.test(x)), cap = (x) => x ? x.charAt(0).toUpperCase() + x.slice(1).toLowerCase() : '';
  const p0 = (pts[0] || '').toLowerCase(), rep = (lista || []).filter((o) => (String(o.nome || '').trim().split(/\s+/)[0] || '').toLowerCase() === p0).length;
  return rep > 1 && pts[1] ? cap(pts[1]) : cap(pts[0]);
}
const saudacao = () => { const h = new Date().getHours(); return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'; };
const primeiroNome = (n) => { const p = String(n || '').trim().split(/\s+/)[0] || ''; return p.charAt(0) + p.slice(1).toLowerCase(); };
function dicaDoMomento() { const n = Math.floor(Date.now() / (20 * 60000)); return DICAS[(n + (S.usuario || '').length) % DICAS.length]; }
function slidesGuia() {
  const sl = [
    ['👋', 'Bem-vinda ao Amorata Equipe', 'Aqui você entra na <b>fila da vez</b>, acompanha sua <b>meta</b>, fala com a <b>equipe</b> e aprende a vender mais.'],
    ['🙋‍♀️', 'Fila da vez', 'Chegou na loja? <b>Entrar na fila</b>. O celular vibra quando é <b>a sua vez</b>: toque em <b>Atender cliente</b>. Está com mais de uma cliente? Use <b>+ Outra cliente</b>.'],
    ['✅', 'Encerrar e aprender', 'Terminou? <b>Encerrar</b> e diga se vendeu. Se não vendeu, escolha o motivo: o app te dá <b>dicas para a próxima</b>. Vai sair um pouco? <b>Pausa</b>.'],
    ['🎯', 'Metas, medalhas e equipe', 'Em <b>Resultados</b> você vê o <b>meu mês</b>: a meta na loja, a <b>meta online</b> e como você está. Em <b>Eu</b> ficam o <b>mural</b>, a sua <b>escala</b>, o seu <b>plano</b>, o <b>Aprender</b> (dicas e quiz) e o <b>RH</b>.'],
    ['🧭', 'Onde fica cada coisa', 'Nas abas de baixo: <b>Hoje</b> (o que fazer agora e atalhos), <b>Fila</b>, <b>Vender</b> (cliente, pré-venda, estoque), <b>Resultados</b> e ' + (chefe() ? '<b>Equipe</b>' : '<b>Eu</b>') + '. Em cada aba, os <b>botões do topo</b> mostram a parte que você quer. Toque na sua <b>foto</b> para senha e notificações.'],
  ];
  if (chefe()) sl.push(['📊', 'Para a gerência', 'Em <b>Resultados</b>: visão geral da loja e <b>cada vendedora</b> (toque no nome para ver a análise e o plano de evolução), perdas e horários, produtos e PDF. Em <b>Equipe</b>: escala, metas, tarefas, planos, fechamento do dia, mural e pessoas.']);
  return sl;
}
function mostrarGuia(forcar) {
  const k = 'amorata_guia3_' + (S.cargo || '');
  try { if (!forcar && localStorage.getItem(k)) return; localStorage.setItem(k, '1'); } catch (e) { if (!forcar) return; }
  const sl = slidesGuia(); let i = 0;
  const pinta = () => {
    const [ic, t, tx] = sl[i];
    $('sh-t').textContent = ''; $('sh-s').textContent = '';
    const o = $('sh-o'); o.replaceChildren();
    const c = el('div', 'slide'); c.append(el('div', 'sl-ic', ic), el('h3', '', t)); const p = el('p'); p.innerHTML = tx; c.append(p);
    const dots = el('div', 'dots'); sl.forEach((_, j) => dots.append(el('i', j === i ? 'on' : ''))); c.append(dots); o.append(c);
    const nav = el('div', 'sl-nav');
    if (i > 0) { const v = el('button', 'btn big', 'Voltar'); v.addEventListener('click', () => { i--; pinta(); }); nav.append(v); }
    const n = el('button', 'btn big pri', i < sl.length - 1 ? 'Próximo' : 'Começar 💪'); n.addEventListener('click', () => { if (i < sl.length - 1) { i++; pinta(); } else fechar(); }); nav.append(n); o.append(nav);
    if (i === sl.length - 1) { const ins = el('button', 'btn big', '📲 Instalar no celular'); ins.addEventListener('click', guiaInstalar); const ts = el('button', 'btn big', '🔑 Trocar minha senha'); ts.addEventListener('click', () => trocarSenhaUI('', false)); o.append(ins, ts); }
    else { const pu = el('button', 'btn big', 'Pular'); pu.addEventListener('click', fechar); o.append(pu); }
  };
  pinta(); $('sheet').classList.remove('hide');
}
let SENHA_TMP = '';
function trocarSenhaUI(atual, forcado) {
  $('sh-t').textContent = forcado ? 'Crie a sua senha' : 'Trocar minha senha';
  $('sh-s').textContent = forcado ? 'Você entrou com uma senha provisória. Escolha uma senha só sua (mínimo 8 caracteres).' : 'Mínimo 8 caracteres.';
  const o = $('sh-o'); o.replaceChildren();
  const a = el('input'); a.type = 'password'; a.placeholder = 'Senha atual'; a.autocomplete = 'current-password'; if (atual) { a.value = atual; a.classList.add('hide'); }
  const n1 = el('input'); n1.type = 'password'; n1.placeholder = 'Nova senha'; n1.autocomplete = 'new-password';
  const n2 = el('input'); n2.type = 'password'; n2.placeholder = 'Repita a nova senha'; n2.autocomplete = 'new-password';
  [a, n1, n2].forEach((x) => { x.style.marginBottom = '8px'; });
  const ok = el('button', 'btn pri big', 'Salvar senha');
  ok.addEventListener('click', () => {
    if (n1.value.length < 8) { toast('A senha precisa de pelo menos 8 caracteres.'); return; }
    if (n1.value !== n2.value) { toast('As duas senhas não estão iguais.'); return; }
    ok.disabled = true;
    rodar('trocarMinhaSenha', [S.token, a.value, n1.value], () => { SENHA_TMP = ''; S.trocarSenha = false; salvar(); fechar(); toast('Senha alterada 🔑'); if (forcado) { try { localStorage.removeItem('amorata_push_x'); } catch (e) {} setTimeout(() => exigirTermo(() => exigirApp(true)), 500); } }, () => { ok.disabled = false; });
  });
  if (forcado) o.append(passosInstalar());
  o.append(a, n1, n2, ok);
  const c = el('button', 'btn big', forcado ? 'Depois' : 'Cancelar'); c.addEventListener('click', fechar); o.append(c);
  $('sheet').classList.remove('hide'); setTimeout(() => (atual ? n1 : a).focus(), 60);
}
function escolher(titulo, sub, opcoes) {
  $('sh-t').textContent = titulo; $('sh-s').textContent = sub || ''; $('sh-s').style.whiteSpace = /\n/.test(sub || '') ? 'pre-line' : '';
  const o = $('sh-o'); o.replaceChildren();
  opcoes.forEach(([txt, cls, fn]) => { const b = el('button', 'btn big ' + (cls || ''), txt); b.addEventListener('click', fn); o.append(b); });
  const c = el('button', 'btn big', 'Cancelar'); c.addEventListener('click', fechar); o.append(c);
  $('sheet').classList.remove('hide');
}
// depois do motivo da perda: o que a cliente procurava (opcional) — vira o diagnóstico de produtos que faltaram
// "Vendeu": valor da venda (opcional) — dá o placar do dia em tempo real, antes da importação do USE
function perguntarValor(nome, fn) {
  $('sh-t').textContent = 'Venda registrada! 🎉'; $('sh-s').textContent = (nome ? primeiroNome(nome) + ' · ' : '') + 'qual foi o valor? (opcional, para o placar de hoje)';
  const o = $('sh-o'); o.replaceChildren();
  const inp = el('input', 'prod-in'); inp.placeholder = 'R$ 0,00'; inp.inputMode = 'decimal'; inp.maxLength = 12;
  const ok = el('button', 'btn ok big', 'Registrar valor'); ok.addEventListener('click', () => fn(inp.value.trim()));
  const pul = el('button', 'btn big', 'Pular'); pul.addEventListener('click', () => fn(''));
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') fn(inp.value.trim()); });
  o.append(inp, ok, pul); $('sheet').classList.remove('hide'); setTimeout(() => inp.focus(), 50);
}
const MOT_PROD = /tamanho|falta|modelo|caro/i;
function perguntarProduto(m, fn) {
  if (!MOT_PROD.test(m)) { fn(''); return; }
  $('sh-t').textContent = 'O que a cliente procurava?'; $('sh-s').textContent = m + ' · opcional, ajuda na reposição (ex.: vestido midi preto M)';
  const o = $('sh-o'); o.replaceChildren();
  const inp = el('input', 'prod-in'); inp.placeholder = 'Peça, cor, tamanho…'; inp.maxLength = 80;
  const ok = el('button', 'btn pri big', 'Registrar'); ok.addEventListener('click', () => fn(inp.value.trim()));
  const pul = el('button', 'btn big', 'Pular'); pul.addEventListener('click', () => fn(''));
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') fn(inp.value.trim()); });
  o.append(inp, ok, pul); $('sheet').classList.remove('hide'); setTimeout(() => inp.focus(), 50);
}
function fechar() { $('sheet').classList.add('hide'); }
const motivo = (lista, titulo, sub, fn) => escolher(titulo, sub, S.motivos[lista].map((m) => [m, '', () => fn(m)]));

function atender(p) {
  const idx = E.fila.findIndex((x) => x.usuario === p.usuario);
  if (idx === 0) fazer('atender', p.usuario, null, 'Bom atendimento! Sorriso e o nome da cliente 😊');
  else motivo('foraDaVez', 'Atender fora da vez', p.nome + ' não é a próxima. Qual o motivo?', (m) => fazer('atender', p.usuario, { motivo: m }));
}
// várias clientes ao mesmo tempo: escolhe qual cliente encerrar
const nCli = (p) => (p.clientes || [p.inicio]).length;
function qualCli(p, titulo, fn) {
  const cl = p.clientes || [p.inicio];
  if (cl.length <= 1) { fn(0); return; }
  escolher(titulo, primeiroNome(p.nome) + ' está com ' + cl.length + ' clientes. Qual delas?', cl.map((ini, i) => ['Cliente ' + (i + 1) + ' · há ' + espera(agora() - ini), '', () => fn(i)]));
}
function encerrar(p, ci, direto) {
  if (ci == null) { qualCli(p, 'Encerrar qual cliente?', (i) => encerrar(p, i, direto)); return; }
  const n = nCli(p), rot = n > 1 ? ' · cliente ' + (ci + 1) : '';
  const opsE = [
    ['Vendeu', 'ok', () => fazer('encerrar', p.usuario, { vendeu: true, cli: ci }, (e) => { POS_SUG = Date.now(); const v = (e.hoje.meu || {}).v || 0; return v <= 1 ? 'Primeira venda do dia! 🎉 Continue assim.' : 'Venda registrada! Já são ' + v + ' hoje 🎉'; })],
    ['Não vendeu', 'bad', () => motivo('perda', 'Por que não vendeu?', 'Escolha o principal motivo', (m) => perguntarProduto(m, (prod) => fazer('encerrar', p.usuario, { vendeu: false, motivo: m, produto: prod, cli: ci }, () => { setTimeout(() => coachPerda(m, prod, '', false), 250); return ''; })))],
    n > 1 ? ['Abri por engano (tirar esta cliente)', '', () => fazer('cancelar', p.usuario, { cli: ci })] : ['Comecei por engano (volta para a vez)', '', () => fazer('cancelar', p.usuario)],
  ];
  if (direto === 'v') return opsE[0][2](); if (direto === 'n') return opsE[1][2]();
  escolher('Encerrar atendimento', p.nome + rot + ' · vendeu?', opsE);
}
const maisCli = (p) => fazer('mais', p.usuario, null, '👥 Mais uma cliente! Encerre cada uma quando terminar.');
const pausa = (p) => motivo('pausa', 'Sair da fila', 'Motivo da pausa de ' + p.nome, (m) => fazer('pausa', p.usuario, { motivo: m }));
const mover = (p, dir) => motivo('ordem', dir < 0 ? 'Subir na fila' : 'Descer na fila', 'Motivo para mudar a ordem', (m) => fazer('mover', p.usuario, { dir: dir, motivo: m }));

// ---------- desenho ----------
const mmss = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); const m = Math.floor(s / 60); return (m >= 60 ? Math.floor(m / 60) + 'h' + String(m % 60).padStart(2, '0') : m) + ':' + String(s % 60).padStart(2, '0'); };
const espera = (ms) => { const m = Math.floor(Math.max(0, ms) / 60000); return m < 1 ? 'agora' : m < 60 ? m + ' min' : Math.floor(m / 60) + 'h' + String(m % 60).padStart(2, '0'); };
const agora = () => Date.now() + skew;

function avatar(foto, nome, cls) {
  const d = el('div', 'av' + (cls ? ' ' + cls : ''));
  if (foto) { const i = document.createElement('img'); i.src = foto; i.alt = ''; i.referrerPolicy = 'no-referrer'; i.onerror = () => { i.remove(); d.textContent = (nome || '?').charAt(0); }; d.append(i); } else d.textContent = (nome || '?').charAt(0).toUpperCase();
  return d;
}
function linha(p, extra, ops, me) {
  const r = el('div', 'row' + (me ? ' me' : '')); r.dataset.u = p.usuario || '';
  if (p.pos) r.append(el('div', 'pos', String(p.pos)));
  r.append(avatar(p.foto, p.nome));
  const w = el('div', 'who'); w.append(el('b', '', p.nome + (me ? ' (você)' : '')));
  if (extra) w.append(extra);
  if (p.med) { const mc = el('span', 'medc', '🏅 ' + p.med); mc.title = p.med + ' medalhas'; (extra || w).append(mc); }
  r.append(w);
  if (ops && ops.length) { const o = el('div', 'ops'); ops.forEach((x) => o.append(x)); r.append(o); }
  return r;
}
// com uma janelinha aberta: trava a tela de trás e esconde a barra da fila (senão ela fica por cima e "rouba" o toque)
new MutationObserver(() => { const ab = !$('sheet').classList.contains('hide'); document.body.classList.toggle('sheet-on', ab); }).observe($('sheet'), { attributes: true, attributeFilter: ['class'] });
const bt = (txt, cls, fn) => { const b = el('button', 'btn sm ' + (cls || ''), txt); b.addEventListener('click', fn); return b; };

function desenhar(e) {
  tirarSplash();
  if (e && e.loja && loja && e.loja !== loja && S && S.lojas.length > 1) return; // resposta atrasada de outra loja
  E = e; if (S && aba === casaAba_()) setTimeout(desenharMenu, 0); skew = e.agora - Date.now();
  const _p = e.fila.find((x) => x.usuario === S.usuario); const posAnt = desenhar.pos; desenhar.pos = _p ? _p.pos : 0;
  cabecalho(e.loja);
  const eu = S.usuario;
  // você
  const naFila = e.fila.find((x) => x.usuario === eu), at = e.atendendo.find((x) => x.usuario === eu), fo = e.fora.find((x) => x.usuario === eu);
  try { vezNoDet_(e, naFila, at); desenharFerrFila_(naFila || at || fo); desenharAgora(); } catch (x) {}
  const meuCard = $('eu'), ac = $('eu-acoes'); ac.replaceChildren();
  desenharMetaHoje();
  { const bf = $('ban-fer'), f = e.feriado; bf.classList.toggle('hide', !f); if (f) bf.textContent = '🎉 Hoje é feriado: ' + f.nome + (f.decisao === 'FECHA' ? ' · loja fechada' : f.decisao === 'ABRE' ? ' · loja aberta' : chefe() ? ' · confirme se a loja abre (Gestão › Escala)' : ''); }
  const dc = $('eu-dica'); dc.classList.toggle('hide', !!at || !(naFila || fo));
  const mh = (e.hoje && e.hoje.meu) || {}; if (new Date().getHours() >= 17 && mh.at > 0) dc.innerHTML = resumoDia(mh); else dc.innerHTML = '<b>💡 Dica:</b> ' + dicaDoMomento();
  if (naFila || at || fo) {
    meuCard.classList.remove('hide');
    if (at) {
      $('eu-estado').textContent = 'Em atendimento'; $('eu-det').replaceChildren(el('span', 'timer', mmss(agora() - at.inicio)));
      $('eu-det').firstChild.dataset.ini = at.inicio;
      const cl = at.clientes || [at.inicio];
      if (cl.length > 1) { $('eu-estado').textContent = 'Atendendo ' + cl.length + ' clientes'; cl.forEach((ini, i) => { const b = bt('Encerrar cliente ' + (i + 1) + ' · ', 'pri big', () => encerrar(at, i)); const t = el('span', 'timer', mmss(agora() - ini)); t.dataset.ini = ini; t.style.color = 'inherit'; b.append(t); ac.append(b); }); }
      else if (!chefe()) { ac.append(bt('✅ Vendeu', 'ok big', () => encerrar(at, 0, 'v')), bt('✖️ Não vendeu', 'bad big', () => encerrar(at, 0, 'n'))); }
      else ac.append(bt('Encerrar atendimento', 'pri big', () => encerrar(at, 0)));
      ac.append(bt('👥 + Outra cliente', chefe() ? 'big' : 'lk', () => maisCli(at)));
      if (abaVisivel_('pv')) ac.append(bt('🛍️ Fazer pré-venda (sem sair da fila)', 'lk', () => abrirPreVenda()));
      if (!chefe() && cl.length === 1) ac.append(bt('Mais opções', 'lk', () => encerrar(at, 0)));
    } else if (naFila) {
      $('eu-estado').textContent = naFila.pos === 1 ? 'É a sua vez a seguir!' : 'Sua posição: ' + naFila.pos + 'º da vez';
      if (naFila.pos === 1 && posAnt !== 1 && posAnt != null) { try { navigator.vibrate && navigator.vibrate([300, 150, 300]); } catch (x) {} toast('Chegou a sua vez!'); }
      $('eu-det').textContent = 'Na fila há ' + espera(agora() - naFila.desde);
      { const ba = bt(naFila.pos === 1 ? '🛍️ Atender cliente' : 'Atender fora da vez', naFila.pos === 1 ? 'ok big' : 'big', () => atender(naFila)); if (naFila.pos === 1) ba.classList.add('pulse'); ac.append(ba); }
      ac.append(bt('Pausa / sair da fila', 'big', () => pausa(naFila)));
      if (POS_SUG && Date.now() - POS_SUG < 15 * 60000 && S.cargo !== 'ADMIN') ac.append(bt('📲 Anotar a cliente para pós-venda', 'big', () => { POS_SUG = 0; anotarCliente('', 'Pós-venda', 3); }));
    } else {
      $('eu-estado').textContent = fo.motivo ? 'Em pausa' : 'Fora da fila';
      $('eu-det').textContent = fo.motivo ? fo.motivo + ' · há ' + espera(agora() - fo.desde) : 'Você ainda não entrou na fila hoje';
      ac.append(bt('Entrar na fila', 'pri big', () => fazer('entrar', eu, null, 'Você está na fila! O celular vibra quando for a sua vez.')));
    }
  } else {
    const fg = (e.folga || []).find((x) => x.usuario === eu);
    if (fg) {
      meuCard.classList.remove('hide');
      $('eu-estado').textContent = fg.motivo === 'folga na escala' ? 'Hoje é sua folga 🌴' : 'Fora da fila';
      $('eu-det').textContent = fg.motivo === 'folga na escala' ? 'Bom descanso! Se for trabalhar hoje, entre na fila você mesma.' : 'Para gerente, participar da fila é opcional.';
      ac.append(bt(chefe() ? 'Participar da fila hoje' : 'Vou trabalhar hoje · entrar na fila', 'big', () => fazer('entrar', eu, null, 'Você entrou na fila!')));
    } else meuCard.classList.add('hide');
  }
  // folga e gerentes (só a gerente vê e pode incluir)
  const fl = (e.folga || []).filter((x) => x.usuario !== eu);
  $('folga-box').classList.toggle('hide', !chefe() || !fl.length);
  $('n-folga').textContent = fl.length || '';
  const lfg = $('l-folga'); lfg.replaceChildren();
  fl.forEach((p) => lfg.append(linha(p, el('span', '', p.motivo), [], false)));
  // destaque: próxima da vez
  { const hz = $('vez-hero'), p0 = e.fila[0]; hz.replaceChildren(); hz.className = '';
    if (p0) { const sou = p0.usuario === eu; if (sou) hz.classList.add('eu'); const tx = el('div'); tx.append(el('div', 'lb', 'Próxima da vez'), el('div', 'nm', sou ? 'Você! 🙋‍♀️' : primeiroNome(p0.nome)), el('div', 'sv', sou ? 'a próxima cliente é sua' : 'esperando há ' + espera(agora() - p0.desde))); hz.append(avatar(p0.foto, p0.nome), tx); }
    else { hz.classList.add('vazio'); const tx = el('div'); tx.append(el('div', 'lb', 'Próxima da vez'), el('div', 'sv', 'Ninguém na fila agora.')); hz.append(tx); } }
  // fila
  const lf = $('l-fila'); lf.replaceChildren(); $('n-fila').textContent = e.fila.length || '';
  if (!e.fila.length) lf.append(el('div', 'vazio', 'Ninguém na fila.'));
  // ADM pode retirar alguém da fila (ex.: foi embora e esqueceu de sair)
  const retirarBt = (p) => { const b = el('button', 'btn sm', 'Retirar'); b.addEventListener('click', () => escolher('Retirar ' + primeiroNome(p.nome) + ' da fila?', 'Ela sai da fila e precisa entrar de novo quando voltar. Fica registrado no histórico.', [['Retirar da fila', 'pri', () => fazer('retirar', p.usuario)]])); return b; };
  const admRet = (p) => S.cargo === 'ADMIN' && p.usuario !== eu ? [retirarBt(p)] : [];
  // ADM: sobe/desce na fila e coloca na fila quem está fora
  const moverBt = (p, dir, ok) => { const b = el('button', 'btn sm', dir < 0 ? '▲' : '▼'); b.title = dir < 0 ? 'Subir na fila' : 'Descer na fila'; b.disabled = !ok; b.addEventListener('click', () => fazer('mover', p.usuario, { dir: dir })); return b; };
  const colocarBt = (p) => { const b = el('button', 'btn sm', '+ Fila'); b.addEventListener('click', () => escolher('Colocar ' + primeiroNome(p.nome) + ' na fila?', 'Ela entra no fim da fila. Fica registrado no histórico como feito pelo ADM.', [['Colocar na fila', 'pri', () => fazer('entrar', p.usuario)]])); return b; };
  e.fila.forEach((p, i) => {
    const ops = S.cargo === 'ADMIN' && p.usuario !== eu ? [moverBt(p, -1, i > 0), moverBt(p, 1, i < e.fila.length - 1), retirarBt(p)] : [];
    lf.append(linha(p, el('span', '', 'esperando ' + espera(agora() - p.desde)), ops, p.usuario === eu));
  });
  // atendimento
  const la = $('l-at'); la.replaceChildren(); $('n-at').textContent = e.atendendo.length || '';
  if (!e.atendendo.length) la.append(el('div', 'vazio', 'Ninguém atendendo.'));
  e.atendendo.forEach((p) => {
    const x = el('span'); const t = el('span', 'timer', mmss(agora() - p.inicio)); t.dataset.ini = p.inicio; x.append(t);
    if (p.foraDaVez) x.append(el('span', 'badge', 'fora da vez: ' + p.foraDaVez));
    if (nCli(p) > 1) x.append(el('span', 'badge', '👥 ' + nCli(p) + ' clientes'));
    const opsAt = S.cargo === 'ADMIN' && p.usuario !== eu ? [(() => { const b = el('button', 'btn sm', 'Retirar'); b.addEventListener('click', () => escolher('Retirar ' + primeiroNome(p.nome) + ' do atendimento?', 'O atendimento aberto é descartado (não conta como venda nem como perda) e ela sai da fila. Fica registrado no histórico.', [['Retirar', 'pri', () => fazer('retirar', p.usuario)]])); return b; })()] : [];
    la.append(linha(p, x, opsAt, p.usuario === eu));
  });
  // fora
  const lo = $('l-fora'); lo.replaceChildren(); $('n-fora').textContent = e.fora.length || '';
  if (!e.fora.length) lo.append(el('div', 'vazio', 'Todas na fila ou atendendo.'));
  e.fora.forEach((p) => {
    const info = p.motivo ? p.motivo + ' · há ' + espera(agora() - p.desde) : 'ainda não entrou';
    lo.append(linha(p, el('span', '', info), S.cargo === 'ADMIN' && p.usuario !== eu ? [colocarBt(p)].concat(p.motivo ? [retirarBt(p)] : []) : [], p.usuario === eu));
  });
  try { aneisStatus(); } catch (x) {}
  // hoje
  const h = e.hoje;
  $('k-at').textContent = h.loja.at; $('k-v').textContent = h.loja.v; $('k-c').textContent = h.loja.at ? PCT.format(h.loja.v / h.loja.at) : '—';
  const tb = $('tb-rank'); tb.replaceChildren();
  if (!h.ranking.length) { const tr = el('tr'); const td = el('td', 'vazio', 'Nenhum atendimento encerrado hoje.'); td.colSpan = 4; tr.append(td); tb.append(tr); }
  h.ranking.forEach((r) => { const tr = el('tr'); [primeiroNome(r.nome), String(r.at), String(r.v), r.at ? PCT.format(r.v / r.at) : '—'].forEach((v, i) => tr.append(el('td', i ? 'n' : '', v))); tb.append(tr); });
  $('tab-liga-box').classList.toggle('hide', !chefe());
  $('sync').textContent = 'atualiza sozinho a cada 5 segundos · ' + new Date().toLocaleTimeString('pt-BR');
}
setInterval(() => { document.querySelectorAll('.timer[data-ini]').forEach((t) => { const ms = agora() - Number(t.dataset.ini); t.textContent = mmss(ms); t.classList.toggle('lg', ms > 20 * 60000); }); }, 1000);

$('lbtn').addEventListener('click', entrar);
// ---------- 😊 entrar com Face ID / digital ----------
const b64u = { de: (s) => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }, para: (buf) => btoa(String.fromCharCode.apply(null, new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') };
const bioGet = () => { try { return JSON.parse(localStorage.getItem('amorata_bio') || 'null'); } catch (e) { return null; } };
const bioSet = (o) => { try { if (o) localStorage.setItem('amorata_bio', JSON.stringify(o)); else localStorage.removeItem('amorata_bio'); } catch (e) {} };
const bioNome = () => /iPhone|iPad|Mac/i.test(navigator.userAgent) ? 'Face ID' : 'digital ou rosto';
async function bioPode() { try { return !!(window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()); } catch (e) { return false; } }
function bioBotao() { const b = $('lbio'), o = bioGet(); if (!b) return; if (!o) { b.classList.add('hide'); return; } b.textContent = '😊 Entrar com ' + bioNome() + ' · ' + String(o.nome || o.usuario).split(' ')[0]; b.classList.remove('hide'); }
async function bioAtivarUI(aoFim) {
  if (!(await bioPode())) { toast('Este celular não tem Face ID ou digital disponível para o app.'); return; }
  let cred; try { const rnd = crypto.getRandomValues(new Uint8Array(32)), uid = new TextEncoder().encode(S.usuario).slice(0, 60);
    cred = await navigator.credentials.create({ publicKey: { rp: { name: 'Amorata Equipe' }, user: { id: uid, name: S.usuario, displayName: S.nome || S.usuario }, challenge: rnd, pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }], authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' }, timeout: 60000, attestation: 'none' } });
  } catch (e) { toast(e && e.name === 'NotAllowedError' ? 'Cancelado.' : 'Não deu para ativar: ' + ((e && e.message) || e)); return; }
  rodar('bioAtivar', [S.token, (navigator.userAgent.match(/\(([^)]+)\)/) || [0, ''])[1]], (r) => { bioSet({ id: r.id, chave: r.chave, cred: b64u.para(cred.rawId), usuario: S.usuario, nome: S.nome }); toast('Pronto! Na próxima vez é só entrar com ' + bioNome() + ' 😊'); if (aoFim) aoFim(); });
}
async function bioEntrarUI() {
  const o = bioGet(); if (!o) return; const b = $('lbio'); b.disabled = true; $('lerr').textContent = '';
  try { await navigator.credentials.get({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), allowCredentials: [{ type: 'public-key', id: b64u.de(o.cred) }], userVerification: 'required', timeout: 60000 } }); }
  catch (e) { b.disabled = false; $('lerr').textContent = e && e.name === 'NotAllowedError' ? 'Não confirmou. Tente de novo ou entre com a senha.' : 'Não deu para usar ' + bioNome() + ' agora. Entre com a senha.'; return; }
  $('lerr').textContent = 'Entrando…';
  google.script.run.withSuccessHandler((s) => { S = s; if (S.moodHoje) S.moodDia = hojeStr(); b.disabled = false; $('lerr').textContent = ''; if (!loja || S.lojas.indexOf(loja) < 0) loja = S.lojas[0]; salvar(); abrir(); })
    .withFailureHandler((e) => { b.disabled = false; const m = (e && e.message) || ''; if (/BIO_INVALIDA/.test(m)) { bioSet(null); bioBotao(); } $('lerr').textContent = amigavel(m.replace(/^.*BIO_INVALIDA:\s*/, '') || 'Não foi possível entrar.'); }).bioEntrar(o.id, o.chave);
}
function bioConfig() {
  const o = bioGet(), meu = o && S && o.usuario === S.usuario;
  if (meu) escolher('😊 Entrar com ' + bioNome(), 'Está ativado neste celular. Quando o app pedir login, toque em "Entrar com ' + bioNome() + '" em vez de digitar a senha.', [['Desativar neste celular', 'bad', () => { fechar(); rodar('bioDesativar', [S.token, o.id], () => {}); bioSet(null); toast('Desativado.'); }], ['Fechar', '', () => fechar()]]);
  else escolher('😊 Entrar com ' + bioNome(), 'Da próxima vez que o app pedir login, você entra com ' + bioNome() + ', sem digitar a senha. Vale só para este celular.', [['Ativar', 'pri', () => { fechar(); bioAtivarUI(); }], ['Agora não', '', () => fechar()]]);
}
function bioOferecer() { // depois de entrar com a senha, oferece uma vez por celular/usuária
  if (!S || S.trocarSenha) return; const o = bioGet(); if (o && o.usuario === S.usuario) return; let ja = false; try { ja = localStorage.getItem('amorata_bio_nao_' + S.usuario) === '1'; } catch (e) {} if (ja) return;
  bioPode().then((ok) => { if (!ok) return; setTimeout(() => { if (!S || document.querySelector('.sheet-bg, #gate, #tour, .tc')) return; try { localStorage.setItem('amorata_bio_nao_' + S.usuario, '1'); } catch (e) {} escolher('😊 Entrar com ' + bioNome() + '?', 'Da próxima vez que o app pedir login, você entra com ' + bioNome() + ' em vez de digitar a senha. Dá para mudar depois no menu do perfil.', [['Ativar', 'pri', () => { fechar(); bioAtivarUI(); }], ['Agora não', '', () => fechar()]]); }, 9000); });
}
$('lbio').addEventListener('click', bioEntrarUI); bioBotao();
$('ls').addEventListener('keydown', (e) => { if (e.key === 'Enter') entrar(); });
try { const tu = $('t-user'), tl = $('t-loja'); [tu, tl].forEach((x) => { if (x) { x.style.cursor = 'pointer'; x.addEventListener('click', () => { if (S) abrirAjudaConta_(); }); } }); } catch (e) {}
try { const bn = $('bnav'); if (bn && bn.parentNode !== document.body) document.body.appendChild(bn); } catch (e) {} // barra de baixo direto no body: fica presa no rodapé ao rolar
try { if ((window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone) { const ai = $('a-inst'); if (ai) ai.style.display = 'none'; } } catch (e) {}
$('b-sair').addEventListener('click', async () => { if (await confirma_('Sair da sua conta neste aparelho?', 'Sair')) sair(''); });
$('b-rh').addEventListener('click', abrirMeuRH);
$('b-ajuda').addEventListener('click', abrirAjudaConta_);
function abrirAjudaConta_() {
  const op = []; let pa = null; try { pa = typeof passosAba === 'function' && aba && !(aba === 'ini' && !document.body.classList.contains('ini-res')) && aba !== 'dia' ? passosAba(aba) : null; } catch (e) {}
  if (pa && pa.length) op.push(['🧭 Como usar esta tela', 'pri', () => { fechar(); iniciarTour(pa); }]);
  if (novoNav_()) op.push(['✨ Onde ficou cada coisa', '', () => { fechar(); setTimeout(() => avisoNovaOrg_(true), 50); }]);
  op.push(['🗺️ Tour pelo app', pa && pa.length ? '' : 'pri', () => { fechar(); iniciarTour(); }], ['📖 Guia rápido', '', () => { fechar(); mostrarGuia(true); }], ['🔑 Trocar minha senha', '', () => { fechar(); trocarSenhaUI('', false); }], ['😊 Entrar com ' + bioNome(), '', () => { fechar(); bioConfig(); }], ['🔔 Notificações', '', () => { fechar(); verNotificacoes(); }], ['⟳ Atualizar o app', '', () => { fechar(); atualizarApp(); }], ['📜 Termo de uso', '', () => { fechar(); mostrarTermo(null); }], ['🚪 Sair da conta', 'bad', () => { fechar(); $('b-sair').click(); }]);
  escolher('❓ Ajuda e conta', S ? primeiroNome(S.nome) + ' · ' + (S.cargo === 'ADMIN' ? 'administração' : cargoTxt(S.cargo).toLowerCase()) : '', op);
}
$('sel-loja').addEventListener('change', (e) => { loja = e.target.value; salvar(); E = null; atualizar(); carregarCk(); });
$('sheet').addEventListener('click', (e) => { if (e.target.id === 'sheet') fechar(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) atualizar(); });
// ---------- relatórios ----------
let aba = 'fila', aba0_ = '';
function mudarAba(a) {
  if (S && S.cargo === 'AUXILIAR') a = 'fila'; // auxiliar de vendas: só a fila
  VOLTA = null; { const vb = $('volta'); if (vb) vb.remove(); } document.body.classList.remove('g-foco'); devolverRes_();
  document.body.classList.remove('ini-res');
  aba = a; document.body.dataset.aba = a; document.body.classList.toggle('fila-v', a === 'fila' && !!S && !chefe()); ['hub', 'ini', 'dia', 'fila', 'meta', 'mural', 'est', 'apr', 'gest', 'prod', 'rel'].forEach((x) => { $('tab-' + x).classList.toggle('on', a === x); $('v-' + x).classList.toggle('hide', a !== x); }); if (a !== 'hub') HUB.k = '';
  $('sel-loja-box').classList.toggle('hide', a !== 'fila' || S.lojas.length < 2 || S.cargo === 'ADMIN');
  $('rede-fila').classList.toggle('hide', a !== 'fila' || S.cargo !== 'ADMIN'); if (a === 'fila' && S.cargo === 'ADMIN') carregarRedeFila();
  $('pend').classList.toggle('hide', a !== 'ini' || !$('pend').childElementCount);
  $('mood-fila').classList.add('hide'); $('cmn-top').classList.toggle('hide', !(a === 'dia' || a === 'ini'));
  if (a === 'dia') { desenharDiaPre(); carregarReuniao(); }
  if (a === 'ini' && S && S.cargo !== 'VENDEDORA') carregarReuniao();
  if (a === 'rel') { carregarRel(); carregarRelPessoas(); }
  if (a === 'meta') carregarMetas();
  if (a === 'ini') carregarInicio();
  if (a === 'prod') carregarProdutos();
  if (a === 'est') buscarEstoque(0);
  if (a === 'mural') { carregarMural(); carregarStatus(); }
  if (a === 'fila') carregarStatus();
  if (a === 'apr') carregarAprender();
  if (a === 'gest') carregarGestao();
  desenharMenu(); if (a !== aba0_) { rolarTopo_(); } aba0_ = a; try { sessionStorage.setItem('amorata_aba', a); localStorage.setItem('amorata_volta', JSON.stringify({ a: a, h: a === 'hub' ? HUB.k : '', t: Date.now() })); } catch (e) {}
}
// ---------- relatório para reunião: PDF com mapa mental ----------
let RR_P = null, RR = null;
function carregarRelPessoas() {
  if (RR_P) return; google.script.run.withSuccessHandler((r) => {
    RR_P = r; const sel = $('rr-quem'); sel.replaceChildren();
    if (!chefe()) { sel.append(new Option('Meu relatório', 'pessoa:' + S.usuario)); return; }
    (r.lojas || []).forEach((l) => {
      const g = document.createElement('optgroup'); g.label = l; g.append(new Option('🏬 Loja ' + l + ' (toda a equipe)', 'loja:' + l));
      r.pessoas.filter((p) => p.loja === l).forEach((p) => g.append(new Option((p.cargo === 'GERENTE' ? '👩‍💼 ' : '') + p.nome + (p.cargo === 'GERENTE' ? ' (gerente)' : ''), 'pessoa:' + p.usuario)));
      sel.append(g);
    });
  }).withFailureHandler((e) => { $('rr-quem').replaceChildren(new Option('Não consegui carregar — toque em Relatórios de novo', '')); RR_P = null; }).relPessoas(S.token);
}
$('rr-per').addEventListener('change', () => $('rr-datas').classList.toggle('hide', $('rr-per').value !== 'custom'));
$('rr-gerar').addEventListener('click', () => {
  const a = $('rr-quem').value; if (!a) { toast('Escolha quem.'); return; }
  const per = $('rr-per').value, de = per === 'custom' ? $('rr-de').value : '', ate = per === 'custom' ? $('rr-ate').value : '';
  const b = $('rr-gerar'); b.disabled = true; b.textContent = 'Montando o relatório…';
  rodar('relReuniao', [S.token, a, per, de, ate], (r) => { b.disabled = false; b.textContent = 'Gerar relatório'; RR = { r: r, alvo: a, per: per, de: de, ate: ate }; abrirRelReuniao(r); }, () => { b.disabled = false; b.textContent = 'Gerar relatório'; });
});
const rrBRL = (x) => (x == null ? '—' : BRL.format(x)), rrN1 = (x) => (x == null ? '—' : x.toFixed(1).replace('.', ',')), rrMin = (x) => (x == null ? '—' : Math.round(x) + ' min');
const rrH = (t, c, x) => { const e = el(t, c); if (x != null) e.textContent = x; return e; };
function rrDelta(a, b, menorMelhor) { if (a == null || b == null || !b) return rrH('span', '', '—'); const d = (a - b) / Math.abs(b), bom = menorMelhor ? d < 0 : d > 0; return rrH('span', Math.abs(d) < 0.005 ? '' : bom ? 'rr-up' : 'rr-dn', (d > 0 ? '▲ ' : d < 0 ? '▼ ' : '') + Math.abs(Math.round(d * 100)) + '%'); }
function rrCab(r, sub) {
  const h = rrH('div', 'rr-hd'), e = rrH('div'); e.append(rrH('div', 'mk', 'AMORATA'), rrH('h1', '', sub)); const d = rrH('div', 'rp');
  d.append(rrH('div', '', (r.tipo === 'loja' ? 'Loja ' + r.loja : r.nome + ' · ' + r.loja)), rrH('div', '', r.per.titulo)); h.append(e, d); return h;
}
function rrRod(r, n, t) { const f = rrH('div', 'rr-ft'); f.append(rrH('span', '', 'Gerado por ' + r.geradoPor + ' em ' + r.geradoEm + ' · uso interno'), rrH('span', '', 'Página ' + n + ' de ' + t)); return f; }
function rrNome(r) { return r.tipo === 'loja' ? 'Loja ' + r.loja : primeiroNome(r.nome); }
function rrMapa(r) {
  const c = r.cur, p = r.prev, m = r.meta, W = 698, box = rrH('div', 'rr-mapa');
  const ramos = [
    { t: 'Resultados', cor: '#6e2349', x: 0, y: 0, l: ['Vendido: ' + rrBRL(c.valor), 'Vendas: ' + (c.vendas || 0) + ' · ticket ' + rrBRL(c.ticket), 'Peças por venda: ' + rrN1(c.pa), 'Fila: ' + c.at + ' atendimentos · conversão ' + pc(c.conv)] },
    { t: 'Comparação', cor: '#2f6f9f', x: W - 232, y: 0, l: ['Contra ' + r.per.tituloPrev + ':', 'Vendido ' + rrBRL(p.valor) + ' → ' + rrBRL(c.valor), 'Conversão ' + pc(p.conv) + ' → ' + pc(c.conv), 'Ticket ' + rrBRL(p.ticket) + ' → ' + rrBRL(c.ticket)] },
    { t: 'Pontos fortes', cor: '#1e7a46', x: 0, y: 330, l: (r.fortes.length ? r.fortes.map((x) => x.txt) : ['Ainda sem destaque no período']).slice(0, 4) },
    { t: 'A melhorar', cor: '#a85d00', x: W - 232, y: 330, l: (r.fracos.length ? r.fracos.map((x) => x.txt) : ['Nada abaixo do esperado no período']).slice(0, 4) },
    { t: 'Projeção do mês', cor: '#7a4a6a', x: 0, y: 640, l: m && m.meta ? ['Meta: ' + rrBRL(m.meta), 'Feito: ' + rrBRL(m.vendido) + ' (' + pc(m.pct) + ')', m.proj != null ? 'No ritmo atual fecha em ' + rrBRL(m.proj) + ' (' + pc(m.fechaPct) + ')' : 'Mês encerrado', m.falta ? 'Faltam ' + rrBRL(m.falta) + (m.porDia ? ' · ' + rrBRL(m.porDia) + ' por dia' : '') : 'Meta batida! 🏆'] : ['Sem meta cadastrada para o mês'] },
    { t: 'Foco e combinados', cor: '#b0578d', x: W - 232, y: 640, l: (r.objetivos && r.objetivos.atuais.length ? r.objetivos.atuais.map((o) => (o.ok ? '✅ ' : '⏳ ') + (o.tipo === 'livre' ? o.texto : (r.objetivos.tipos[o.tipo] || [o.tipo])[0] + ': ' + o.alvo + ((r.objetivos.tipos[o.tipo] || [])[1] || ''))) : []).concat(r.foco).slice(0, 4).concat(r.foco.length || (r.objetivos && r.objetivos.atuais.length) ? [] : ['Combinar 2 ou 3 objetivos nesta reunião']) },
  ];
  const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg'); svg.setAttribute('width', W); svg.setAttribute('height', 900); svg.setAttribute('viewBox', '0 0 ' + W + ' 900');
  const cx = W / 2, cy = 450; box.append(svg);
  ramos.forEach((g) => {
    const n = rrH('div', 'rr-no'); n.style.left = g.x + 'px'; n.style.top = g.y + 'px'; n.style.borderColor = g.cor; const t = rrH('b', '', g.t); t.style.color = g.cor; n.append(t); g.l.forEach((x) => n.append(rrH('div', '', x))); box.append(n);
    const ax = g.x < cx ? g.x + 232 : g.x, ay = g.y + 70, pa = document.createElementNS(ns, 'path');
    pa.setAttribute('d', 'M' + cx + ' ' + cy + ' C ' + (cx + (ax - cx) * 0.5) + ' ' + cy + ', ' + (cx + (ax - cx) * 0.5) + ' ' + ay + ', ' + ax + ' ' + ay); pa.setAttribute('fill', 'none'); pa.setAttribute('stroke', g.cor); pa.setAttribute('stroke-width', '3'); pa.setAttribute('stroke-linecap', 'round'); svg.append(pa);
  });
  const ce = rrH('div', 'rr-cen'); ce.append(rrH('div', 'n', rrNome(r)), rrH('div', 'v', rrBRL(c.valor)), rrH('div', 's', r.per.titulo)); if (r.ranking && r.ranking.pos) ce.append(rrH('div', 's', r.ranking.pos + 'º lugar em vendas na loja (de ' + r.ranking.de + ')')); box.append(ce);
  return box;
}
function rrGrafico(r) {
  const s = r.serie || [], W = 698, H = 190, ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg'); svg.setAttribute('width', W); svg.setAttribute('height', H + 26);
  const mx = Math.max(1, ...s.map((x) => Math.max(x.v || 0, x.ant || 0))), bw = W / Math.max(1, s.length);
  const mk = (t, a) => { const e = document.createElementNS(ns, t); Object.keys(a).forEach((k) => e.setAttribute(k, a[k])); svg.append(e); return e; };
  mk('line', { x1: 0, y1: H, x2: W, y2: H, stroke: '#e4e1da' });
  s.forEach((x, i) => { const h = (x.v || 0) / mx * (H - 10); mk('rect', { x: i * bw + bw * 0.15, y: H - h, width: bw * 0.7, height: h, rx: 3, fill: '#6e2349' }); if (s.length <= 16 || i % Math.ceil(s.length / 12) === 0) { const t = mk('text', { x: i * bw + bw / 2, y: H + 16, 'font-size': 10, 'text-anchor': 'middle', fill: '#6b6862' }); t.textContent = x.dia.slice(8, 10) + '/' + x.dia.slice(5, 7); } });
  const pts = s.map((x, i) => x.ant == null ? null : (i * bw + bw / 2) + ',' + (H - (x.ant || 0) / mx * (H - 10))).filter(Boolean);
  if (pts.length > 1) mk('polyline', { points: pts.join(' '), fill: 'none', stroke: '#e08a3c', 'stroke-width': 2.5, 'stroke-dasharray': '6 4' });
  const w = rrH('div'); w.append(svg); const lg = rrH('div', '', ''); lg.style.cssText = 'font-size:11.5px;color:#6b6862;margin-top:4px'; lg.textContent = '■ vendido por dia neste período   - - - ' + r.per.tituloPrev; w.append(lg); return w;
}
function rrPaginas(r) {
  const c = r.cur, p = r.prev, L = r.lojaMedia, pgs = [];
  // 1. mapa mental
  const p1 = rrH('div', 'rr-pg'); p1.append(rrCab(r, 'Mapa da reunião'), rrMapa(r)); pgs.push(p1);
  // 2. números
  const p2 = rrH('div', 'rr-pg'); p2.append(rrCab(r, 'Resultados e comparação'));
  const kp = rrH('div', 'rr-kp'); [[rrBRL(c.valor), 'vendido'], [pc(c.conv), 'conversão da fila'], [rrBRL(c.ticket), 'ticket médio'], [rrN1(c.pa), 'peças por venda']].forEach(([v, l]) => { const d = rrH('div'); d.append(rrH('b', '', v), rrH('span', '', l)); kp.append(d); }); p2.append(kp);
  p2.append(rrH('h3', '', 'Comparação com ' + r.per.tituloPrev));
  const tb = rrH('table', 'rr-tb'), th = rrH('tr'); ['Indicador', 'Neste período', 'Anterior', 'Variação'].concat(L ? ['Média da loja'] : []).forEach((x, i) => th.append(rrH('th', i ? 'n' : '', x))); tb.append(th);
  const linhas = [['Vendido', rrBRL(c.valor), rrBRL(p.valor), [c.valor, p.valor], L ? rrBRL(L.valorMedio) + ' por consultora' : null], ['Vendas no caixa', c.vendas, p.vendas, [c.vendas, p.vendas], null], ['Ticket médio', rrBRL(c.ticket), rrBRL(p.ticket), [c.ticket, p.ticket], L ? rrBRL(L.ticket) : null], ['Peças por venda', rrN1(c.pa), rrN1(p.pa), [c.pa, p.pa], L ? rrN1(L.pa) : null],
    ['Vendido online', rrBRL(c.online), rrBRL(p.online), [c.online, p.online], null], ['Atendimentos na fila', c.at, p.at, [c.at, p.at], null], ['Conversão da fila', pc(c.conv), pc(p.conv), [c.conv, p.conv], L ? pc(L.conv) : null], ['Tempo por atendimento', rrMin(c.tempo), rrMin(p.tempo), null, L ? rrMin(L.tempo) : null],
    ['Fora da vez', pc(c.fdv), pc(p.fdv), [c.fdv, p.fdv, true], L ? pc(L.fdv) : null], ['Avaliação das clientes', c.avN ? rrN1(c.avMedia) + ' (' + c.avN + ')' : '—', p.avN ? rrN1(p.avMedia) + ' (' + p.avN + ')' : '—', [c.avMedia, p.avMedia], L && L.avN ? rrN1(L.avMedia) : null], ['Retornos de clientes feitos', c.retornos, p.retornos, [c.retornos, p.retornos], null]];
  linhas.forEach((x) => { const tr = rrH('tr'); tr.append(rrH('td', '', x[0]), rrH('td', 'n', String(x[1])), rrH('td', 'n', String(x[2]))); const td = rrH('td', 'n'); td.append(x[3] ? rrDelta(x[3][0], x[3][1], x[3][2]) : rrH('span', '', '—')); tr.append(td); if (L) tr.append(rrH('td', 'n', x[4] == null ? '—' : x[4])); tb.append(tr); });
  p2.append(tb);
  if ((r.serie || []).length > 1) { p2.append(rrH('h3', '', 'Vendas dia a dia')); p2.append(rrGrafico(r)); }
  const m = r.meta; if (m && m.meta) { p2.append(rrH('h3', '', 'Meta e projeção do mês (' + m.mes + ')')); const b = rrH('div', 'rr-bx');
    [['Meta do mês', rrBRL(m.meta)], ['Vendido até agora', rrBRL(m.vendido) + ' · ' + pc(m.pct)], ['Projeção no ritmo atual', m.proj != null ? rrBRL(m.proj) + ' · ' + pc(m.fechaPct) : 'mês encerrado'], ['Falta', m.falta ? rrBRL(m.falta) + (m.restam ? ' · ' + m.restam + ' dias de trabalho · ' + rrBRL(m.porDia) + ' por dia' : '') : 'meta batida! 🏆']].concat(m.metaDesafio ? [['Meta desafio', rrBRL(m.metaDesafio) + ' · ' + pc(m.pctDesafio)]] : []).forEach(([a, v]) => { const d = rrH('div'); d.style.cssText = 'display:flex;justify-content:space-between;padding:4px 0'; d.append(rrH('span', '', a), rrH('b', '', v)); b.append(d); }); p2.append(b); }
  if (r.ranking && r.ranking.pos) { const d = rrH('div', 'rr-bx'); d.style.marginTop = '12px'; d.textContent = '🏅 ' + r.ranking.pos + 'º lugar em vendas na loja neste período, entre ' + r.ranking.de + ' consultoras.'; p2.append(d); }
  if (r.equipe && r.equipe.length) { p2.append(rrH('h3', '', 'Equipe no período')); const t2 = rrH('table', 'rr-tb'), h2 = rrH('tr'); ['Consultora', 'Vendido', 'Conversão'].forEach((x, i) => h2.append(rrH('th', i ? 'n' : '', x))); t2.append(h2); r.equipe.slice(0, 12).forEach((q) => { const tr = rrH('tr'); tr.append(rrH('td', '', q.nome), rrH('td', 'n', rrBRL(q.valor)), rrH('td', 'n', pc(q.conv))); t2.append(tr); }); p2.append(t2); }
  pgs.push(p2);
  // 3. análise e combinados
  const p3 = rrH('div', 'rr-pg'); p3.append(rrCab(r, 'Análise e combinados'));
  const two = rrH('div', 'rr-2'), lst = (t, cor, it, vaz) => { const b = rrH('div', 'rr-bx'); const h = rrH('b', '', t); h.style.color = cor; b.append(h); const u = rrH('ul'); (it.length ? it : [vaz]).forEach((x) => u.append(rrH('li', '', x))); b.append(u); return b; };
  two.append(lst('💪 Pontos fortes', '#1e7a46', r.fortes.map((x) => x.txt), 'Sem destaque no período.'), lst('🎯 A melhorar', '#a85d00', r.fracos.map((x) => x.txt), 'Nada abaixo do esperado.')); p3.append(two);
  if (r.foco.length) { p3.append(rrH('h3', '', 'Sugestões de foco')); const b = rrH('div', 'rr-bx'), u = rrH('ul'); r.foco.forEach((x) => u.append(rrH('li', '', x))); b.append(u); p3.append(b); }
  if (c.motivos && c.motivos.length) { p3.append(rrH('h3', '', 'Por que não vendeu (fila)')); const t3 = rrH('table', 'rr-tb'); c.motivos.forEach((x) => { const tr = rrH('tr'); tr.append(rrH('td', '', x.motivo), rrH('td', 'n', x.n + (x.n === 1 ? ' vez' : ' vezes'))); t3.append(tr); }); p3.append(t3); }
  if (r.picos && r.picos.length && r.tipo !== 'pessoa') { // horários de pico e cobertura: só no relatório da loja (informação para a gerente)
    p3.append(rrH('h3', '', 'Horários de pico e cobertura da loja'));
    const t4 = rrH('table', 'rr-tb'), h4 = rrH('tr'); ['Horário', 'Clientes atendidas', 'Clientes ao mesmo tempo (máx.)', 'Vendedoras na loja', 'Disponíveis', 'Em pausa', 'Conversão', 'Cobertura'].concat(r.tipo === 'pessoa' ? ['Ela nesse horário'] : []).forEach((x, i) => h4.append(rrH('th', i ? 'n' : '', x))); t4.append(h4);
    r.picos.forEach((k) => { const tr = rrH('tr'); tr.append(rrH('td', '', k.h + 'h às ' + (k.h + 1) + 'h'), rrH('td', 'n', k.clientesDia + ' por dia (' + k.total + ' no total)'), rrH('td', 'n', String(k.simultaneas != null ? k.simultaneas : '—')), rrH('td', 'n', String(k.vendedoras)), rrH('td', 'n', String(k.disponiveis)), rrH('td', 'n', String(k.emPausa)), rrH('td', 'n', pc(k.conv)));
      tr.append(rrH('td', 'n ' + (k.baixa ? 'rr-dn' : 'rr-up'), k.baixa ? '⚠️ baixa' : '✅ ok'));
      if (r.tipo === 'pessoa') tr.append(rrH('td', 'n', k.eu ? (k.eu.off >= 0.9 ? 'não estava' : k.eu.pausa >= 0.25 ? 'em pausa boa parte' : 'na fila ou atendendo') : '—'));
      t4.append(tr); });
    p3.append(t4);
    const nt = rrH('div', '', 'As 4 horas com mais clientes no período, com números por dia (média arredondada). Disponíveis = ficaram na fila ou atendendo pelo menos meia hora; em pausa = saíram da fila 15 minutos ou mais (almoço, banheiro, estoque etc.). Cobertura baixa = mais de 2 clientes ao mesmo tempo para cada vendedora disponível.'); nt.style.cssText = 'font-size:11.5px;color:#6b6862;margin-top:4px'; p3.append(nt);
    const bx = r.picos.filter((k) => k.baixa && k.sugestoes && k.sugestoes.length);
    if (bx.length && r.tipo !== 'pessoa') { const b = rrH('div', 'rr-bx'); b.style.cssText = 'margin-top:8px;border-color:#a85d00;background:#fbf1e2'; const t = rrH('b', '', '⚠️ Cobertura baixa — o que a gerente pode fazer'); t.style.color = '#a85d00'; b.append(t);
      bx.forEach((k) => { const d = rrH('div', '', k.h + 'h às ' + (k.h + 1) + 'h: até ' + k.simultaneas + ' clientes ao mesmo tempo para ' + k.disponiveis + (k.disponiveis === 1 ? ' vendedora disponível' : ' vendedoras disponíveis') + (k.emPausa ? ' (' + k.emPausa + ' em pausa)' : '')); d.style.cssText = 'font-weight:600;margin-top:8px'; b.append(d); const u = rrH('ul'); k.sugestoes.forEach((x) => u.append(rrH('li', '', x))); b.append(u); });
      p3.append(b); }
    const mz = r.picos.filter((k) => k.motivos && k.motivos.length).map((k) => k.h + 'h às ' + (k.h + 1) + 'h: ' + k.motivos.map((m) => m.motivo + ' (' + m.min + ' min)').join(', '));
    if (mz.length) { const b = rrH('div', 'rr-bx'); b.style.marginTop = '8px'; b.append(rrH('b', '', 'Por que estavam fora da fila no pico')); const u = rrH('ul'); mz.forEach((x) => u.append(rrH('li', '', x))); b.append(u); p3.append(b); }
  }
  const ob = r.objetivos; if (ob) { const nomeO = (o) => o.tipo === 'livre' ? o.texto : (ob.tipos[o.tipo] || [o.tipo])[0] + ': ' + o.alvo + ((ob.tipos[o.tipo] || [])[1] || '');
    const at = (o) => o.atual == null ? '' : ' (hoje: ' + (o.tipo === 'tkm' ? rrBRL(o.atual) : o.tipo === 'pa' ? rrN1(o.atual) : Math.round(o.atual) + ((ob.tipos[o.tipo] || [])[1] === '%' ? '%' : '')) + ')';
    if (ob.anteriores.length) { p3.append(rrH('h3', '', 'Combinados do mês passado')); const b = rrH('div', 'rr-bx'), u = rrH('ul'); ob.anteriores.forEach((o) => u.append(rrH('li', '', (o.ok ? '✅ Cumprido: ' : '❌ Não cumprido: ') + nomeO(o) + at(o)))); b.append(u); p3.append(b); }
    p3.append(rrH('h3', '', 'Combinados deste mês')); const b = rrH('div', 'rr-bx'); if (ob.atuais.length) { const u = rrH('ul'); ob.atuais.forEach((o) => u.append(rrH('li', '', (o.ok ? '✅ ' : '⏳ ') + nomeO(o) + at(o)))); b.append(u); } else b.append(rrH('div', '', 'Nenhum combinado anotado ainda.')); p3.append(b);
    // 📈 evolução de cada combinado no mês (atualiza sozinha a cada vez que o relatório é gerado)
    const gs = ob.atuais.filter((o) => o.serie && o.serie.v && o.serie.v.some((x) => x != null)); if (gs.length) { const g = rrH('div'); g.style.cssText = 'display:grid;grid-template-columns:repeat(' + Math.min(3, gs.length) + ',1fr);gap:8px;margin-top:8px'; gs.forEach((o) => g.append(rrGrafObj(o, ob.tipos, nomeO(o)))); p3.append(g); } }
  if (r.conversas && r.conversas.length) { p3.append(rrH('h3', '', 'Últimas conversas')); const b = rrH('div', 'rr-bx'); r.conversas.forEach((x) => { const d = rrH('div'); d.style.margin = '4px 0'; d.append(rrH('b', '', x.quando + ' · ' + x.por + ': ')); d.append(document.createTextNode(x.texto)); b.append(d); }); p3.append(b); }
  p3.append(rrH('h3', '', 'Anotações da reunião'));
  if (r.anotacoes) { const b = rrH('div', 'rr-bx'); b.style.whiteSpace = 'pre-wrap'; b.textContent = r.anotacoes; p3.append(b); } else for (let i = 0; i < 5; i++) p3.append(rrH('div', 'rr-ln'));
  // ✍️ assinaturas digitais (imagem + nome + data/hora) quando a ata é fechada no app
  const as = rrH('div', 'rr-ass'), cel = (quem, nome) => { const d = rrH('div'); const a = r.assin && r.assin[quem]; if (a && a.img) { const im = document.createElement('img'); im.src = a.img; im.style.cssText = 'display:block;height:56px;margin:-62px auto 6px'; d.append(im); } d.append(document.createTextNode(nome + (a ? ' · assinado em ' + a.em : ''))); return d; };
  as.append(cel('fun', r.tipo === 'loja' ? 'Gerente' : primeiroNome(r.nome)), cel('ger', r.geradoPor)); if (r.assin) as.style.marginTop = '90px'; p3.append(as);
  if (r.ataId) p3.append(rrH('div', 'sub', 'Ata nº ' + r.ataId + ' · assinaturas eletrônicas feitas no app Amorata Equipe' + (r.assin && !r.assin.fun ? ' · a consultora assina pelo app dela (página extra no fim)' : '')));
  pgs.push(p3);
  pgs.forEach((g, i) => g.append(rrRod(r, i + 1, pgs.length)));
  return pgs;
}
function abrirRelReuniao(r) {
  const d0 = $('det'); if (d0) d0.querySelector('.dhead button').click();
  abrirDet('📄 ' + rrNome(r) + ' · ' + r.per.titulo, (b) => {
    const bar = rrH('div', 'rr-bar'), pdf = el('button', 'btn pri', '📤 Baixar / enviar PDF'); bar.append(pdf);
    if (r.podeCombinar) { const cb = el('button', 'btn', '✍️ Anotar combinados'); cb.addEventListener('click', () => rrCombinados(r)); bar.append(cb); }
    if (r.podeCombinar && r.usuarioAlvo && !r.ataId) { const fa = el('button', 'btn', '📝 Fechar ata e assinar'); fa.addEventListener('click', () => ataFecharUI(r, pg, fa)); bar.append(fa); }
    if (chefe() && r.usuarioAlvo) { const hi = el('button', 'btn', '📚 Atas assinadas'); hi.addEventListener('click', () => abrirAtas('', r.loja, r.usuarioAlvo)); bar.append(hi); }
    const wrap = rrH('div', 'rr-wrap'), pg = rrH('div', 'rr-pgs'); rrPaginas(r).forEach((x) => pg.append(x)); wrap.append(pg); b.append(bar, wrap);
    const ajusta = () => { const w = wrap.clientWidth || (window.innerWidth - 32), z = Math.min(1, w / 794); pg.style.transform = 'scale(' + z + ')'; wrap.style.height = (pg.scrollHeight * z) + 'px'; };
    requestAnimationFrame(ajusta); if (window.__RR_AJ) window.removeEventListener('resize', window.__RR_AJ); window.__RR_AJ = ajusta; window.addEventListener('resize', ajusta);
    pdf.addEventListener('click', () => { if (!pdf.onclick) rrPDF(r, pg, pdf); });
  });
}
function rrLib(src) { return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('Não consegui carregar o gerador de PDF. Confira a internet.')); document.head.append(s); }); }
async function rrMontarPDF(pg) {
  if (!window.html2canvas) await rrLib('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js');
  if (!window.jspdf) await rrLib('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
  const tr = pg.style.transform, wr = pg.parentNode, wh = wr.style.height; pg.style.transform = 'none'; wr.style.height = 'auto'; wr.style.overflow = 'visible';
  try { const pdf = new window.jspdf.jsPDF({ unit: 'pt', format: 'a4', compress: true }), W = pdf.internal.pageSize.getWidth(), pags = [...pg.querySelectorAll('.rr-pg')];
    for (let i = 0; i < pags.length; i++) { const cv = await window.html2canvas(pags[i], { scale: 2, backgroundColor: '#ffffff', useCORS: true, logging: false }); const h = W * cv.height / cv.width; if (i) pdf.addPage([W, Math.max(h, 841.89)]); else if (h > 841.89 + 1) { pdf.deletePage(1); pdf.addPage([W, h]); } pdf.addImage(cv.toDataURL('image/jpeg', 0.9), 'JPEG', 0, 0, W, h); }
    return pdf; } finally { pg.style.transform = tr; wr.style.height = wh; wr.style.overflow = ''; }
}
const blobB64 = (b) => new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = no; f.readAsDataURL(b); });
// quadro para assinar com o dedo
function padAssinatura(rotulo) {
  const w = el('div'); w.append(el('div', 'pv-lb2', rotulo)); const cv = el('canvas'); cv.width = 600; cv.height = 200; cv.style.cssText = 'width:100%;height:130px;border:1px dashed #8a7fa6;border-radius:12px;background:#fff;touch-action:none';
  const g = cv.getContext('2d'); g.lineWidth = 3.2; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#1f1e1d'; let des = false, tracos = 0;
  const pt = (e) => { const r2 = cv.getBoundingClientRect(), t = e.touches ? e.touches[0] : e; return [(t.clientX - r2.left) * cv.width / r2.width, (t.clientY - r2.top) * cv.height / r2.height]; };
  ['mousedown', 'touchstart'].forEach((ev) => cv.addEventListener(ev, (e) => { e.preventDefault(); des = true; const [x, y] = pt(e); g.beginPath(); g.moveTo(x, y); }, { passive: false }));
  ['mousemove', 'touchmove'].forEach((ev) => cv.addEventListener(ev, (e) => { if (!des) return; e.preventDefault(); const [x, y] = pt(e); g.lineTo(x, y); g.stroke(); tracos++; }, { passive: false }));
  ['mouseup', 'mouseleave', 'touchend'].forEach((ev) => cv.addEventListener(ev, () => { des = false; }));
  const lp = el('button', 'btn sm', 'Limpar'); lp.addEventListener('click', () => { g.clearRect(0, 0, cv.width, cv.height); tracos = 0; }); w.append(cv, lp);
  return { el: w, ok: () => tracos >= 15, img: () => cv.toDataURL('image/png') };
}
const agoraTxt = () => { const d = new Date(), z = (n) => ('0' + n).slice(-2); return z(d.getDate()) + '/' + z(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + z(d.getHours()) + ':' + z(d.getMinutes()); };
// 📝 gerente fecha a ata: anotações digitadas + assinatura dela + a da consultora (agora, no mesmo aparelho, ou depois, no app dela)
function ataFecharUI(r, pg, btn) {
  const ov = el('div', 'tc'); ov.id = 'ata-ov'; ov.style.cssText = 'overflow:auto;padding:16px'; const c = el('div', 'card'); c.style.cssText = 'max-width:560px;margin:0 auto';
  c.append(el('h2', '', '📝 Fechar a ata da reunião'), el('div', 'sub', rrNome(r) + ' · ' + r.per.titulo));
  const an = el('textarea'); an.rows = 6; an.placeholder = 'Anotações da reunião (o que foi conversado, combinados, prazos…)'; an.value = r.anotacoes || ''; an.style.cssText = 'width:100%;box-sizing:border-box;margin-top:10px';
  const pg1 = padAssinatura('✍️ Assinatura da gerência (' + primeiroNome(S.nome) + ')'); let modo = 'agora'; const ch = el('div', 'pv-chips'), p2box = el('div'); let pg2 = null;
  const des = () => { ch.replaceChildren(); [['agora', '✍️ ' + primeiroNome(r.nome) + ' assina agora aqui'], ['app', '📲 Enviar para ela assinar no app']].forEach(([k, t]) => { const b = el('button', 'chip' + (modo === k ? ' on' : ''), t); b.addEventListener('click', () => { modo = k; des(); }); ch.append(b); });
    p2box.replaceChildren(); pg2 = null; if (modo === 'agora') { pg2 = padAssinatura('✍️ Assinatura de ' + primeiroNome(r.nome)); p2box.append(pg2.el); } else p2box.append(el('div', 'sub', 'Ela recebe um aviso, lê a ata no app e assina com o dedo. Você acompanha em 📚 Atas assinadas.')); };
  const ok = el('button', 'btn pri big', 'Gerar ata assinada'), cx = el('button', 'btn big', 'Cancelar'); cx.addEventListener('click', () => ov.remove());
  ok.addEventListener('click', async () => {
    if (!pg1.ok()) { toast('Faça a assinatura da gerência no quadro.'); return; } if (pg2 && !pg2.ok()) { toast('Falta a assinatura de ' + primeiroNome(r.nome) + '.'); return; }
    ok.disabled = true; ok.textContent = 'Gerando a ata…';
    try { const em = agoraTxt(); r.anotacoes = an.value.trim(); r.assin = { ger: { img: pg1.img(), em: em } }; if (pg2) r.assin.fun = { img: pg2.img(), em: em }; r.ataId = 'pendente';
      pg.replaceChildren(...rrPaginas(r)); const pdf = await rrMontarPDF(pg), b64 = await blobB64(pdf.output('blob'));
      const ob = r.objetivos && r.objetivos.atuais ? r.objetivos.atuais.map((o) => o.tipo === 'livre' ? o.texto : (r.objetivos.tipos[o.tipo] || [o.tipo])[0] + ': ' + o.alvo).join(' · ') : '';
      rodar('ataSalvar', [S.token, { loja: r.loja, usuario: r.usuarioAlvo, periodo: r.per.titulo, anotacoes: r.anotacoes, combinados: ob, pdf: b64, funcAssinou: !!pg2 }], (x) => { r.ataId = x.id; pg.replaceChildren(...rrPaginas(r)); ov.remove(); if (btn) btn.remove();
        toast(x.status === 'ASSINADA' ? '✅ Ata assinada pelas duas e guardada no histórico.' : '📲 Ata assinada por você e enviada para ' + primeiroNome(r.nome) + ' assinar.'); }, () => { ok.disabled = false; ok.textContent = 'Gerar ata assinada'; });
    } catch (e) { toast((e && e.message) || 'Não consegui gerar a ata.'); ok.disabled = false; ok.textContent = 'Gerar ata assinada'; }
  });
  des(); c.append(an, pg1.el, el('div', 'pv-lb2', 'Assinatura da consultora'), ch, p2box, ok, cx); ov.append(c); document.body.append(ov);
}
// 📚 histórico das atas (gerência: da loja / da consultora; consultora: as dela)
// 📝 ata esperando a assinatura da consultora: aviso fixo na tela inicial (não depende da notificação)
function checarAtas() {
  if (!S || chefe() || (typeof T !== 'undefined' && T)) return;
  google.script.run.withSuccessHandler((r) => { const p = r && r.lista && r.lista.find((a) => a.status === 'AGUARDANDO'); let bx = $('ata-pend'); if (!p) { if (bx) bx.remove(); return; }
    const pc = $('plano-card'); if (!bx) { bx = el('button', 'pend-lk'); bx.id = 'ata-pend'; bx.style.marginTop = '10px'; if (pc && pc.parentNode) pc.parentNode.insertBefore(bx, pc); else return; }
    bx.replaceChildren(el('div', '', '📝 Ata da reunião com ' + primeiroNome(p.gerente) + ' esperando a sua assinatura'), el('span', '', 'Assinar ›')); bx.onclick = () => abrirAtas(p.id); }).withFailureHandler(() => {}).ataLista(S.token, '', '');
}
function abrirAtas(focoId, lojaSel, usuarioSel) {
  abrirDet('📚 Atas de reunião', (b) => { b.append(el('div', 'sub', 'Carregando…'));
    rodar('ataLista', [S.token, lojaSel || (typeof loja !== 'undefined' ? loja : ''), usuarioSel || ''], (r) => { b.replaceChildren();
      if (!r.lista.length) { b.append(el('div', 'card', 'Nenhuma ata assinada ainda.')); return; }
      r.lista.forEach((a) => { const c = el('div', 'card'), st = a.status === 'ASSINADA' ? '✅ assinada pelas duas' : '⏳ aguardando ' + (r.chefe ? primeiroNome(a.nome) : 'a sua assinatura');
        c.append(el('b', '', (r.chefe ? primeiroNome(a.nome) + ' · ' : '') + a.criado.slice(0, 10) + ' · ' + a.periodo), el('div', 'sub', st + ' · gerência: ' + primeiroNome(a.gerente)));
        if (a.anotacoes) { const t = el('div', 'sub'); t.style.whiteSpace = 'pre-wrap'; t.textContent = a.anotacoes.length > 160 ? a.anotacoes.slice(0, 160) + '…' : a.anotacoes; c.append(t); }
        const h = el('details'); h.append(el('summary', '', '🕓 Histórico (' + a.historico.length + ')')); a.historico.forEach((x) => h.append(el('div', 'sub', x.em + ' · ' + x.ev + (x.por ? ' · ' + primeiroNome(x.por) : '')))); h.append(el('div', 'sub', 'Versões do PDF: ' + a.versoes + (a.sha ? ' · código de conferência ' + a.sha.slice(0, 12) : ''))); c.append(h);
        const bt = el('button', 'btn sm' + (a.status !== 'ASSINADA' && !r.chefe ? ' pri' : ''), a.status !== 'ASSINADA' && !r.chefe ? '✍️ Ler e assinar' : '📄 Abrir PDF'); bt.addEventListener('click', () => ataAbrirUI(a.id, bt)); c.append(bt); b.append(c);
        if (focoId && a.id === focoId) setTimeout(() => ataAbrirUI(a.id, bt), 300); });
    });
  });
}
// abre a ata; se for dela e estiver pendente, assina: o PDF ganha uma página com a assinatura (a versão anterior fica guardada)
function ataAbrirUI(id, btn) {
  const t0 = btn ? btn.textContent : ''; if (btn) { btn.disabled = true; btn.textContent = 'Abrindo…'; }
  rodar('ataAbrir', [S.token, id], async (a) => { if (btn) { btn.disabled = false; btn.textContent = t0; }
    const bin = atob(a.pdf.split(',')[1]), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); const url = URL.createObjectURL(new Blob([u8], { type: 'application/pdf' }));
    if (!a.podeAssinar) { window.open(url, '_blank'); return; }
    const ov = el('div', 'tc'); ov.id = 'ata-ov'; ov.style.cssText = 'overflow:auto;padding:16px'; const c = el('div', 'card'); c.style.cssText = 'max-width:560px;margin:0 auto';
    c.append(el('h2', '', '📝 Ata da reunião'), el('div', 'sub', a.periodo + ' · com ' + primeiroNome(a.gerente) + ' · ' + a.criado));
    if (a.combinados) c.append(el('div', 'pv-lb2', 'Combinados'), el('div', '', a.combinados));
    if (a.anotacoes) { const t = el('div'); t.style.whiteSpace = 'pre-wrap'; t.textContent = a.anotacoes; c.append(el('div', 'pv-lb2', 'Anotações'), t); }
    const ver = el('button', 'btn big', '📄 Ler a ata completa (PDF)'); ver.addEventListener('click', () => window.open(url, '_blank'));
    const pad = padAssinatura('✍️ Sua assinatura'), ac = el('label', 'pv-chk'), ck = el('input'); ck.type = 'checkbox'; ac.append(ck, document.createTextNode(' Li a ata e estou de acordo com o que foi conversado e combinado.'));
    const ok = el('button', 'btn pri big', '✍️ Assinar'), cx = el('button', 'btn big', 'Depois'); cx.addEventListener('click', () => ov.remove());
    ok.addEventListener('click', async () => { if (!ck.checked) { toast('Marque que leu e está de acordo.'); return; } if (!pad.ok()) { toast('Faça sua assinatura no quadro.'); return; }
      ok.disabled = true; ok.textContent = 'Assinando…';
      try { if (!window.PDFLib) await rrLib('https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js');
        const L = window.PDFLib, doc = await L.PDFDocument.load(u8), f = await doc.embedFont(L.StandardFonts.Helvetica), fb = await doc.embedFont(L.StandardFonts.HelveticaBold), pgN = doc.addPage([595.28, 841.89]);
        const sem = (x) => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\x20-\x7E]/g, ''), em = agoraTxt();
        pgN.drawText('Assinatura da consultora', { x: 48, y: 780, size: 18, font: fb }); pgN.drawText(sem('Ata ' + a.id + ' - ' + a.periodo + ' - reuniao com ' + a.gerente), { x: 48, y: 755, size: 10, font: f });
        pgN.drawText(sem('Li a ata e estou de acordo com o que foi conversado e combinado.'), { x: 48, y: 720, size: 11, font: f });
        const im = await doc.embedPng(pad.img()); pgN.drawImage(im, { x: 48, y: 560, width: 300, height: 100 }); pgN.drawLine({ start: { x: 48, y: 555 }, end: { x: 348, y: 555 }, thickness: 0.8 });
        pgN.drawText(sem(a.nome + ' - assinado eletronicamente em ' + em + ' pelo app Amorata Equipe'), { x: 48, y: 540, size: 10, font: f }); pgN.drawText(sem('Codigo de conferencia da versao anterior: ' + (a.sha || '')), { x: 48, y: 522, size: 8, font: f });
        const out = await doc.save(), b64 = await blobB64(new Blob([out], { type: 'application/pdf' }));
        rodar('ataAssinar', [S.token, a.id, b64, navigator.userAgent], () => { ov.remove(); toast('✅ Ata assinada!'); abrirAtas(); checarAtas(); }, () => { ok.disabled = false; ok.textContent = '✍️ Assinar'; });
      } catch (e) { toast((e && e.message) || 'Não consegui assinar.'); ok.disabled = false; ok.textContent = '✍️ Assinar'; } });
    c.append(ver, pad.el, ac, ok, cx); ov.append(c); document.body.append(ov);
  }, () => { if (btn) { btn.disabled = false; btn.textContent = t0; } });
}
async function rrPDF(r, pg, btn) {
  const t0 = btn.textContent; btn.disabled = true; btn.textContent = 'Gerando PDF…';
  try {
    if (!window.html2canvas) await rrLib('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js');
    if (!window.jspdf) await rrLib('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
    const tr = pg.style.transform, wr = pg.parentNode, wh = wr.style.height; pg.style.transform = 'none'; wr.style.height = 'auto'; wr.style.overflow = 'visible';
    const pdf = new window.jspdf.jsPDF({ unit: 'pt', format: 'a4', compress: true }), W = pdf.internal.pageSize.getWidth();
    const pags = [...pg.querySelectorAll('.rr-pg')];
    for (let i = 0; i < pags.length; i++) {
      const cv = await window.html2canvas(pags[i], { scale: 2, backgroundColor: '#ffffff', useCORS: true, logging: false });
      const h = W * cv.height / cv.width; if (i) pdf.addPage([W, Math.max(h, 841.89)]); else if (h > 841.89 + 1) { pdf.deletePage(1); pdf.addPage([W, h]); }
      pdf.addImage(cv.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, W, h);
    }
    pg.style.transform = tr; wr.style.height = wh; wr.style.overflow = '';
    const nome = ('Reuniao-' + rrNome(r) + '-' + r.per.de + (r.per.ate !== r.per.de ? '_a_' + r.per.ate : '')).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w.-]+/g, '-') + '.pdf';
    const blob = pdf.output('blob'), file = new File([blob], nome, { type: 'application/pdf' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      btn.disabled = false; btn.textContent = '📤 PDF pronto — toque para enviar';
      btn.onclick = async (ev) => { ev.stopImmediatePropagation(); try { await navigator.share({ files: [file], title: nome }); } catch (e) { if (e && e.name !== 'AbortError') { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); } } };
      return;
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  } catch (e) { toast((e && e.message) || 'Não consegui gerar o PDF.'); }
  btn.disabled = false; btn.textContent = t0;
}
// gráfico de um combinado: linha do realizado dia a dia × alvo (taxas) ou ritmo esperado até o fim do mês (acumulados)
function rrGrafObj(o, tipos, titulo) {
  const s = o.serie, v = s.v, n = v.length, fim = s.fim || 30, alvo = Number(o.alvo) || 0, W = 300, H = 120, L = 34, R = 8, T = 10, B = 18;
  const fmt = (x) => x == null ? '–' : o.tipo === 'tkm' ? rrBRL(x) : o.tipo === 'pa' ? x.toFixed(2).replace('.', ',') : Math.round(x) + ((tipos[o.tipo] || [])[1] === '%' ? '%' : '');
  const ideal = (d) => s.acum ? alvo * d / fim : alvo, vs = v.filter((x) => x != null), maxY = Math.max(alvo * 1.15, ...vs) || 1, minY = s.acum ? 0 : Math.max(0, Math.min(alvo, ...vs) * 0.8);
  const X = (d) => L + (d - 1) / Math.max(1, fim - 1) * (W - L - R), Y = (y) => T + (1 - (y - minY) / (maxY - minY || 1)) * (H - T - B);
  let pts = ''; v.forEach((y, i) => { if (y != null) pts += (pts ? ' L' : 'M') + X(i + 1).toFixed(1) + ' ' + Y(y).toFixed(1); });
  const ult = [...v].reverse().find((x) => x != null), esp = ideal(n), bom = ult != null && ult >= esp, cor = bom ? '#2e7d4f' : '#c0392b';
  const alvoLn = s.acum ? '<line x1="' + X(1) + '" y1="' + Y(minY) + '" x2="' + X(fim) + '" y2="' + Y(alvo) + '" stroke="#b0578d" stroke-dasharray="4 3" stroke-width="1.5"/>' : '<line x1="' + X(1) + '" y1="' + Y(alvo) + '" x2="' + X(fim) + '" y2="' + Y(alvo) + '" stroke="#b0578d" stroke-dasharray="4 3" stroke-width="1.5"/>';
  const des = s.desde > 1 && s.desde <= fim ? '<line x1="' + X(s.desde) + '" y1="' + T + '" x2="' + X(s.desde) + '" y2="' + (H - B) + '" stroke="#999" stroke-width="1"/><text x="' + (X(s.desde) + 2) + '" y="' + (T + 8) + '" font-size="8" fill="#888">combinado</text>' : '';
  const ult1 = n ? '<circle cx="' + X(n) + '" cy="' + Y(ult == null ? minY : ult) + '" r="3.5" fill="' + cor + '"/>' : '';
  const svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" style="display:block"><line x1="' + L + '" y1="' + (H - B) + '" x2="' + (W - R) + '" y2="' + (H - B) + '" stroke="#ddd"/>' +
    '<text x="' + (L - 4) + '" y="' + (Y(alvo) + 3) + '" font-size="8" fill="#b0578d" text-anchor="end">' + fmt(alvo) + '</text><text x="' + L + '" y="' + (H - 5) + '" font-size="8" fill="#888">dia 1</text><text x="' + (W - R) + '" y="' + (H - 5) + '" font-size="8" fill="#888" text-anchor="end">dia ' + fim + '</text>' +
    alvoLn + des + '<path d="' + pts + '" fill="none" stroke="#6e2349" stroke-width="2.2"/>' + ult1 + '</svg>';
  const c = rrH('div', 'rr-bx'); c.style.cssText = 'padding:8px;margin:0'; c.append(rrH('b', '', titulo)); const g = rrH('div'); g.innerHTML = svg; c.append(g);
  const st = rrH('div'); st.style.cssText = 'font-size:11px;color:' + cor; st.textContent = 'Hoje: ' + fmt(ult) + (s.acum ? ' · ritmo esperado ' + fmt(esp) : ' · alvo ' + fmt(alvo)) + (bom ? ' ✓ no ritmo' : ' · abaixo'); c.append(st); return c;
}
function rrCombinados(r) {
  const ob = r.objetivos || { atuais: [], tipos: {} }, livres = Math.max(0, 3 - ob.atuais.length);
  abrirDet('✍️ Combinados com ' + primeiroNome(r.nome), (b) => {
    const f = rrH('div', 'rr-cb card');
    f.append(rrH('div', 'sub', 'Anote o que ficou combinado. Os objetivos entram no acompanhamento do mês: o app mede sozinho e o próximo relatório mostra se foram cumpridos.'));
    const tx = el('textarea'); tx.rows = 4; tx.placeholder = 'Resumo da conversa e do que foi combinado'; f.append(rrH('b', '', 'Resumo da reunião'), tx);
    const lins = [];
    if (livres) { f.append(rrH('b', '', 'Objetivos do mês (até ' + livres + (livres === 1 ? ' novo' : ' novos') + ')'));
      for (let i = 0; i < livres; i++) { const l = rrH('div', 'lin'), sel = el('select'); sel.append(new Option('— sem objetivo —', '')); Object.keys(ob.tipos).forEach((k) => sel.append(new Option(ob.tipos[k][0] + (ob.tipos[k][1] ? ' (' + ob.tipos[k][1] + ')' : ''), k)));
        const al = el('input'); al.placeholder = 'alvo'; al.inputMode = 'decimal'; sel.addEventListener('change', () => { al.placeholder = sel.value === 'livre' ? 'descreva' : 'alvo'; al.inputMode = sel.value === 'livre' ? 'text' : 'decimal'; l.style.gridTemplateColumns = sel.value === 'livre' ? '1fr' : '1fr 110px'; });
        l.append(sel, al); f.append(l); lins.push([sel, al]); } }
    else f.append(rrH('div', 'sub', 'Ela já tem 3 objetivos neste mês (o máximo).'));
    const ok = el('button', 'btn pri big', 'Salvar combinados'); f.append(ok); b.append(f);
    ok.addEventListener('click', async () => {
      const obs = lins.map(([s, a]) => ({ tipo: s.value, v: a.value.trim() })).filter((x) => x.tipo);
      if (!tx.value.trim() && !obs.length) { toast('Escreva o resumo ou escolha um objetivo.'); return; }
      for (const o of obs) if (o.tipo !== 'livre' && !(numBR(o.v) > 0)) { toast('Informe o alvo de cada objetivo (número).'); return; }
      ok.disabled = true; ok.textContent = 'Salvando…';
      const run = (fn, args) => new Promise((res, rej) => google.script.run.withSuccessHandler(res).withFailureHandler(rej)[fn](...args));
      try {
        if (tx.value.trim() && !ok.__conv) { await run('registrarConversa', [S.token, r.loja, r.nome, tx.value.trim()]); ok.__conv = true; } // se só o objetivo falhar, tentar de novo não duplica a conversa
        for (const o of obs) await run('salvarObjetivo', [S.token, r.loja, { usuario: r.usuarioAlvo, tipo: o.tipo, alvo: o.tipo === 'livre' ? '' : String(numBR(o.v)), texto: o.tipo === 'livre' ? o.v : '' }]);
        toast('Combinados salvos ✅'); const d = $('det'); if (d) d.querySelector('.dhead button').click();
        if (RR) rodar('relReuniao', [S.token, RR.alvo, RR.per, RR.de, RR.ate], (r2) => { RR.r = r2; abrirRelReuniao(r2); });
      } catch (e) { ok.disabled = false; ok.textContent = 'Salvar combinados'; toast(amigavel((e && e.message) || String(e))); }
    });
  });
}
// ---------- cashback da cliente: consulta rápida no balcão ----------
// ---------- 🏆 PDE · Programa de Desempenho Extraordinário ----------
const PDE = { mes: '', loja: '', sub: 'mes', sel: null, r: null };
const pdeMesAtual = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); };
const PDE_NOME = { mg: 'Meta geral', on: 'Meta online', iri: 'IRI (cashback)', pa: 'PA (peças por atendimento)', tkm: 'Ticket médio', fg: '🚀 Foguetes (meta do dia)', rg: 'Regularidade online' };
const pdeFx = (fx, v) => { if (v == null || !isFinite(v)) return 0; let p = null; fx.forEach((f) => { if (v >= f[0] - 1e-9) p = f[1]; }); return p == null ? 0 : p; };
// arredonda como aparece na tela (regulamento usa faixas em % inteiro, PA com 2 casas e ticket em reais): 119,8% conta como 120%
function pdeVals(c, cfg) { const r0 = (x) => x == null || !isFinite(x) ? x : Math.round(x), r2 = (x) => x == null || !isFinite(x) ? x : Math.round(x * 100) / 100, pct = (x) => x == null ? null : r0(x * 100); return { mg: pct(c.pctRitmo), on: c.metaOn ? pct(c.pctOnRitmo) || 0 : null, iri: r2(c.iri), pa: r2(c.pa), tkm: r0(c.tkm), fg: c.fgDias ? r0((cfg && cfg.fgMeta ? (c.fgQtd || 0) / (c.fgDias * cfg.fgMeta) : c.fgHit / c.fgDias) * 100) : 0, rg: c.fgDias ? r0(c.rgDias / c.fgDias * 100) : 0 }; }
function pdeCalc(v, cfg, adv) {
  const F = cfg.faixas, P = cfg.pesos, M = cfg.max, pts = {}; Object.keys(PDE_NOME).forEach((k) => { pts[k] = k === 'mg' ? (v.mg != null && v.mg >= F.mg[0][0] - 1e-9 ? pdeFx(F.mg, v.mg) : 0) : pdeFx(F[k], v[k]); });
  const des = adv ? 'advertência ativa' : (v.mg == null || v.mg < F.mg[0][0] - 1e-9) ? 'abaixo de ' + F.mg[0][0] + '% da meta' : (cfg.paMin && (v.pa == null || v.pa < cfg.paMin - 1e-9)) ? 'PA abaixo de ' + String(cfg.paMin.toFixed(2)).replace('.', ',') : '';
  const fin = (pts.mg + pts.on + pts.iri) / M.fin * P.fin, ef = (pts.pa + pts.tkm) / M.ef * P.ef, ex = (pts.fg + pts.rg) / M.ex * P.ex, t = fin + ef + ex;
  return { pts: pts, fin: fin, ef: ef, ex: ex, t: t, des: des, premio: des ? 0 : pdePremio(t, cfg) };
}
const pdePremio = (t, cfg) => { let v = 0; cfg.premios.forEach((p) => { if (t >= p[0] - 1e-9) v = p[1]; }); return v; };
const n1p = (x) => (Math.round(x * 10) / 10).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const pdeFmt = (k, x) => x == null ? '—' : k === 'tkm' ? rs(x) : k === 'pa' || k === 'iri' ? (Math.round(x * 100) / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : Math.round(x) + '%';
function abrirPde() {
  PDE.mes = PDE.mes || pdeMesAtual(); PDE.sel = null; PDE.sub = 'mes'; if (!PDE.loja) PDE.loja = S.cargo === 'ADMIN' ? 'TODAS' : (S.lojas[0] || '');
  abrirDet('🏆 PDE', (b) => { b.append(el('div', 'sub', 'Carregando o PDE…')); pdeCarregar(b); });
}
function pdeCarregar(b) {
  const tok = Date.now(); PDE.tok = tok; const erro = (e) => b.replaceChildren(el('div', 'aviso-meta', '⚠️ ' + ((e && e.message) || e)));
  if (PDE.loja !== 'TODAS') { b.replaceChildren(el('div', 'sub', 'Calculando…')); rodar('pde', [S.token, PDE.loja, PDE.mes], (r) => { if (PDE.tok !== tok) return; PDE.r = r; pdeDesenhar(b); }, erro); return; }
  const ls = S.lojas.slice(); let tot = null; const prox = (i) => { if (PDE.tok !== tok) return; if (i >= ls.length) { PDE.r = tot; pdeDesenhar(b); return; } b.replaceChildren(el('div', 'sub', 'Calculando o PDE da rede: ' + ls[i] + ' (' + (i + 1) + '/' + ls.length + ')…'));
    rodar('pde', [S.token, ls[i], PDE.mes], (r) => { if (!tot) tot = r; else { tot.consultoras = tot.consultoras.concat(r.consultoras); tot.avisos = tot.avisos.concat(r.avisos); } prox(i + 1); }, (e) => { if (!tot) { erro(e); return; } tot.avisos.push(ls[i] + ': ' + ((e && e.message) || e)); prox(i + 1); }); };
  prox(0);
}
function pdeTopo(b, r) {
  const ml = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'], mesL = (m) => ml[+m.slice(5, 7) - 1] + '/' + m.slice(2, 4), ant = (() => { const y = +PDE.mes.slice(0, 4), m = +PDE.mes.slice(5, 7); return m === 1 ? (y - 1) + '-12' : y + '-' + String(m - 1).padStart(2, '0'); })(), atual = pdeMesAtual();
  const ch = el('div', 'chips'); [[ant, '‹ ' + mesL(ant)], [PDE.mes, mesL(PDE.mes) + (PDE.mes === atual ? ' · atual' : '')]].concat(PDE.mes < atual ? [[atual, 'atual ›']] : []).forEach(([m, t]) => { const x = el('button', m === PDE.mes ? 'on' : '', t); x.addEventListener('click', () => { if (m === PDE.mes) return; PDE.mes = m; PDE.sel = null; pdeCarregar(b); }); ch.append(x); }); b.append(ch);
  if (r.chefe && !PDE.sel) { const cl = el('div', 'chips'); (S.cargo === 'ADMIN' ? ['TODAS'] : []).concat(S.lojas).forEach((l) => { const x = el('button', l === PDE.loja ? 'on' : '', l === 'TODAS' ? 'Rede' : l); x.addEventListener('click', () => { PDE.loja = l; pdeCarregar(b); }); cl.append(x); }); b.append(cl); }
}
function pdeDesenhar(b) {
  const r = PDE.r; b.replaceChildren(); pdeTopo(b, r); (r.avisos || []).forEach((a) => b.append(el('div', 'aviso-meta', '⚠️ ' + a)));
  if (!r.chefe || PDE.sel) { const c = PDE.sel || r.consultoras[0]; if (!c) { b.append(el('div', 'vazio', 'Sem meta cadastrada para você neste mês.')); return; } pdeDetalhe(b, r, c); return; }
  const lista = r.consultoras.map((c) => ({ c: c, k: pdeCalc(pdeVals(c, r.cfg), r.cfg, c.adv) })).sort((a, b2) => (b2.k.des ? -1 : b2.k.t) - (a.k.des ? -1 : a.k.t));
  const tot = lista.reduce((a, x) => a + x.k.premio, 0), dentro = lista.filter((x) => x.k.premio > 0).length;
  const c1 = el('div', 'card'); c1.append(el('h3', '', r.encerrado ? 'Resultado do mês' : 'Previsão de premiação · no ritmo de hoje'), el('div', 'sm', lista.length + ' consultora(s) · ' + dentro + ' na premiação · total ' + (r.encerrado ? 'a pagar ' : 'previsto ') + rs(tot) + (r.encerrado ? ' · pagamento ' + r.cfg.pagamento : ''))); b.append(c1);
  const c2 = el('div', 'card'), tb = el('table', 'pde-t'), hd = el('tr'); ['Consultora', 'Meta', 'Pontos', 'Prêmio'].forEach((t, i) => hd.append(el('th', i ? 'r' : '', t))); tb.append(hd);
  lista.forEach(({ c, k }) => { const tr = el('tr'); tr.append(el('td', '', c.primeiro + (PDE.loja === 'TODAS' ? ' · ' + c.loja : '')), el('td', 'r', c.pctRitmo != null ? Math.round(c.pctRitmo * 100) + '%' : '—'), el('td', 'r', k.des ? '—' : n1p(k.t)));
    const tg = el('span', 'tag ' + (k.premio ? (k.premio >= 450 ? 't4' : 't2') : 't0'), k.premio ? rs(k.premio) : k.des ? (c.adv ? 'advertência' : 'abaixo da meta') : 'R$ 0'); const td = el('td', 'r'); td.append(tg); tr.append(td);
    tr.style.cursor = 'pointer'; tr.addEventListener('click', () => { PDE.sel = c; PDE.sub = 'mes'; pdeDesenhar(b); }); tb.append(tr); });
  c2.append(tb, el('div', 'sm', 'Toque numa consultora para ver os indicadores, o que ela precisa melhorar e simular.')); b.append(c2);
  if (lista.length > 1) { const c3 = el('div', 'card'); c3.append(el('h3', '', 'Onde a equipe mais perde pontos'));
    const perda = Object.keys(PDE_NOME).filter((x) => x !== 'mg').map((x) => { const mx = Math.max(...r.cfg.faixas[x].map((f) => f[1])), w = x === 'mg' || x === 'on' || x === 'iri' ? r.cfg.pesos.fin / r.cfg.max.fin : x === 'pa' || x === 'tkm' ? r.cfg.pesos.ef / r.cfg.max.ef : r.cfg.pesos.ex / r.cfg.max.ex; return { x: x, p: lista.reduce((a, y) => a + (mx - y.k.pts[x]) * w, 0) / lista.length }; }).sort((a, b2) => b2.p - a.p).slice(0, 3);
    perda.forEach((p) => { const d = el('div', 'pde-ind'); d.append(el('span', '', PDE_NOME[p.x]), el('b', '', '−' + n1p(p.p) + ' pts em média')); c3.append(d); }); b.append(c3); }
  if (r.encerrado && r.admin && PDE.loja === 'TODAS') { const c4 = el('div', 'card'), pb = el('button', 'btn pri big', '📣 Divulgar premiadas de ' + mesNomePde(PDE.mes)); c4.append(el('h3', '', 'Divulgar no app'), el('div', 'sm', 'As premiadas recebem um card animado (com compartilhar) e um aviso; gerentes e ADM recebem a lista para parabenizar.'), pb);
    pb.addEventListener('click', async () => { if (!await confirma_('Divulgar as premiadas do PDE de ' + mesNomePde(PDE.mes) + ' para as premiadas, gerentes e ADM?')) return; pb.disabled = true; toast('Divulgando…'); rodar('pdePublicar', [S.token, PDE.mes], (x) => { toast(x.lista.length + ' premiada(s) divulgada(s) 🎉'); google.script.run.withSuccessHandler((v) => { PDEV = v; if (v) cardPde(true); }).pdeVencedoras(S.token); }, () => { pb.disabled = false; }); }); b.append(c4); }
  if (PDEV && PDEV.mes === PDE.mes) { const v = el('button', 'btn big', '🏆 Ver premiadas e parabenizar'); v.addEventListener('click', cardPdeLista); b.append(v); }
  pdeRegras(b, r, true);
}
const mesNomePde = (m) => ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'][+m.slice(5, 7) - 1];
function pdeDetalhe(b, r, c) {
  if (r.chefe) { const v = el('button', 'btn sm', '‹ Voltar ao ranking'); v.addEventListener('click', () => { PDE.sel = null; pdeDesenhar(b); }); b.append(v); }
  const seg = el('div', 'seg pde-seg'); [['mes', 'Mês'], ['sim', 'Simular'], ['regras', 'Regras']].forEach(([k, t]) => { const x = el('button', PDE.sub === k ? 'on' : '', t); x.addEventListener('click', () => { PDE.sub = k; pdeDesenhar(b); }); seg.append(x); }); b.append(seg);
  const V = pdeVals(c, r.cfg), K = pdeCalc(V, r.cfg, c.adv);
  if (PDE.sub === 'regras') { pdeRegras(b, r, false); return; }
  if (PDE.sub === 'sim') { pdeSim(b, r, c, V); return; }
  const h = el('div', 'card pde-hero'), prox = r.cfg.premios.map((p) => p[0]).find((x) => x > K.t + 1e-9);
  h.append(el('div', 'sm', (r.chefe ? c.primeiro + ' · ' : '') + (r.encerrado ? 'Resultado do mês' : 'Se o mês fechasse no ritmo de hoje')), el('div', 'pt', K.des ? '—' : n1p(K.t)), el('div', 'sm', K.des ? 'fora da premiação: ' + K.des : 'pontos'), el('div', 'pr', rs(K.premio)));
  if (!K.des) h.append(el('div', 'sm', prox ? 'faltam ' + n1p(prox - K.t) + ' ponto(s) para ' + rs(pdePremio(prox, r.cfg)) : 'prêmio máximo! 🎉'));
  const bar = el('div', 'pde-bar'), fi = el('i'); fi.style.width = Math.min(100, (K.des ? 0 : K.t) / 105 * 100) + '%'; bar.append(fi); r.cfg.premios.forEach((p) => { const m = el('b'); m.style.left = p[0] / 105 * 100 + '%'; bar.append(m); }); h.append(bar);
  const mk = el('div', 'pde-marks'); r.cfg.premios.forEach((p) => mk.append(el('span', '', p[0] + ' · ' + rs(p[1]).replace(',00', '')))); h.append(mk); b.append(h);
  if (!r.encerrado) { const dc = el('div', 'card'); dc.append(el('h3', '', '💡 O que mais vale a pena agora')); pdeDicas(c, V, K, r).forEach((d) => { const w = el('div', 'pde-dica'), t = el('div'); t.append(el('b', '', d.t), el('div', 'sm', d.como)); const g = el('div', 'gan', d.g); if (d.p) g.append(el('small', '', d.p)); w.append(el('div', 'ic', d.ic), t, g); dc.append(w); }); b.append(dc); }
  const pc = el('div', 'card'); pc.append(el('h3', '', 'Pilares')); [['💰 Resultado financeiro', K.fin, r.cfg.pesos.fin], ['⚙️ Eficiência', K.ef, r.cfg.pesos.ef], ['📈 Expansão e constância', K.ex, r.cfg.pesos.ex]].forEach(([n, v, m]) => { const d = el('div', 'pde-pil'), l = el('div'); l.style.flex = '1'; const mi = el('div', 'mini'), i = el('i'); i.style.width = Math.max(0, v / m * 100) + '%'; mi.append(i); l.append(el('div', 'n', n), mi); d.append(l, el('div', 'v', n1p(v) + ' / ' + m)); pc.append(d); }); b.append(pc);
  const ic = el('div', 'card'); ic.append(el('h3', '', 'Indicadores'));
  // metas: mostra o real de hoje e a projeção (no ritmo) separados, para não confundir
  const hjMg = c.meta ? Math.round(c.venda / c.meta * 100) : null, hjOn = c.metaOn ? Math.round((c.online || 0) / c.metaOn * 100) : null;
  const agora = { mg: rs(c.venda) + ' de ' + rs(c.meta) + (r.encerrado || hjMg == null ? '' : ' · hoje ' + hjMg + '%'), on: c.metaOn ? rs(c.online || 0) + ' de ' + rs(c.metaOn) + (r.encerrado ? '' : ' · hoje ' + hjOn + '%') : 'sem meta online', iri: c.iriSem ? 'loja sem API' : c.iriB ? rs(c.iriL) + ' ÷ ' + rs(c.iriB) : 'sem cashback usado', pa: 'peças ÷ vendas', tkm: 'valor ÷ vendas', fg: c.fgHit + ' de ' + c.fgDias + ' dias com 🚀' + (c.fgQtd ? ' · ' + c.fgQtd + ' 🚀 no mês' : ''), rg: c.rgDias + ' de ' + c.fgDias + ' dias' };
  Object.keys(PDE_NOME).forEach((k) => { const d = el('div', 'pde-ind'), proj = !r.encerrado && (k === 'mg' || k === 'on') && V[k] != null; d.append(el('span', '', PDE_NOME[k]), el('span', 'sm', agora[k]), el('b', '', (proj ? 'no ritmo ' : '') + pdeFmt(k, V[k]) + ' · ' + K.pts[k] + ' pts')); ic.append(d); });
  if (!r.encerrado) ic.append(el('div', 'sm', 'Metas: o % da direita é onde você fecha o mês se mantiver o ritmo de hoje (vale para os pontos). Os outros indicadores são o resultado real até hoje.')); b.append(ic);
  const al = el('div', 'aviso-meta', '⚠️ Para participar: bater ' + r.cfg.faixas.mg[0][0] + '% da meta do mês e não ter advertência ativa.' + (V.mg != null ? (r.encerrado ? ' Você fechou em ' : (hjMg != null ? ' Hoje você está em ' + hjMg + '% da meta. No ritmo, fecha em ' : ' No ritmo de hoje você fecha em ')) + Math.round(V.mg) + '%' + (V.mg >= r.cfg.faixas.mg[0][0] ? ' ✅' : ' ❌') : '')); b.append(al);
  if (r.chefe) { const ad = el('label', 'sm'), ck = el('input'); ck.type = 'checkbox'; ck.checked = !!c.adv; ad.append(ck, document.createTextNode(' Advertência disciplinar ativa neste mês (tira da premiação)')); ck.addEventListener('change', () => rodar('pdeAdvertencia', [S.token, PDE.mes, c.loja, c.nome, ck.checked], () => { c.adv = ck.checked; toast('Salvo'); pdeDesenhar(b); })); const cw = el('div', 'card'); cw.append(ad); b.append(cw); }
}
function pdeDicas(c, V, K, r) {
  const out = [], cfg = r.cfg, F = cfg.faixas;
  if (K.des && !c.adv) { const falta = ((F.mg[0][0] / 100) - (V.mg || 0) / 100) * (c.meta || 0); return [{ ic: '⚠️', t: 'Bater ' + F.mg[0][0] + '% da meta', como: 'no ritmo de hoje faltam ' + rs(Math.max(0, falta)) + ' até o fim do mês', g: 'entra no PDE', p: '' }]; }
  if (K.des) return [{ ic: '⚠️', t: 'Advertência ativa', como: 'neste mês não participa da premiação', g: '', p: '' }];
  const como = { mg: (b2) => 'vender mais ' + rs(Math.max(0, (b2 - V.mg) / 100 * c.meta)) + ' no mês', on: (b2) => 'mais ' + rs(Math.max(0, (b2 - (V.on || 0)) / 100 * (c.metaOn || 0))) + ' no online', iri: (b2) => 'quando a cliente usar o cashback, vender ' + String(b2).replace('.', ',') + 'x o valor dele', pa: (b2) => 'subir para ' + String(b2).replace('.', ',') + ' peças por atendimento', tkm: (b2) => 'ticket médio de ' + rs(b2), fg: (b2) => 'bater a meta do dia em ' + b2 + '% dos dias trabalhados', rg: (b2) => 'vender online em ' + b2 + '% dos dias trabalhados' };
  Object.keys(PDE_NOME).forEach((k) => { if (k === 'on' && !c.metaOn) return; const nx = F[k].map((f) => f[0]).find((x) => x > (V[k] || 0) + 1e-9); if (nx == null) return; const v2 = Object.assign({}, V, { [k]: nx }), k2 = pdeCalc(v2, cfg, false); if (k2.t - K.t < 0.05) return;
    out.push({ ic: k2.premio > K.premio ? '🎯' : '⬆️', t: PDE_NOME[k], como: como[k](nx), g: '+' + n1p(k2.t - K.t) + ' pts', p: n1p(k2.t) + ' → ' + rs(k2.premio), ganho: k2.premio - K.premio, dt: k2.t - K.t }); });
  out.sort((a, b2) => b2.ganho - a.ganho || b2.dt - a.dt); const top = out.slice(0, 4);
  if (top.length >= 2) { const v3 = Object.assign({}, V); const ks = []; out.slice(0, 3).forEach((d) => { const k = Object.keys(PDE_NOME).find((x) => PDE_NOME[x] === d.t); const nx = F[k].map((f) => f[0]).find((x) => x > (V[k] || 0) + 1e-9); v3[k] = nx; ks.push(PDE_NOME[k].replace(/ \(.*/, '')); }); const k3 = pdeCalc(v3, cfg, false); top.push({ ic: '🚀', t: 'Juntando ' + ks.join(' + '), como: 'cada um na próxima faixa', g: n1p(k3.t) + ' pts', p: rs(k3.premio) }); }
  if (!top.length) top.push({ ic: '🏆', t: 'Tudo na faixa máxima', como: 'continue assim!', g: '', p: '' });
  return top;
}
function pdeSim(b, r, c, V0) {
  const RG = { mg: [90, 150, 1], on: [0, 150, 1], iri: [4, 15, 0.1], pa: [1.5, 2.8, 0.01], tkm: [150, 350, 1], fg: [0, 100, 1], rg: [0, 100, 1] }, S2 = {}; Object.keys(RG).forEach((k) => { S2[k] = V0[k] == null ? RG[k][0] : Math.round(V0[k] * 100) / 100; });
  const cd = el('div', 'card'), res = el('div', 'pde-res'), pt = el('div', 'pt'), pr = el('div', 'pr'), pil = el('div', 'sm');
  const upd = () => { const k = pdeCalc(S2, r.cfg, c.adv); pt.textContent = k.des ? '—' : n1p(k.t); pr.textContent = k.des ? k.des : rs(k.premio); pil.textContent = k.des ? '' : 'Fin ' + n1p(k.fin) + ' · Efic ' + n1p(k.ef) + ' · Exp ' + n1p(k.ex); Object.keys(RG).forEach((x) => { lbs[x].textContent = pdeFmt(x, S2[x]) + ' · ' + k.pts[x] + ' pts'; }); };
  const lbs = {}, ins = {}; Object.keys(RG).forEach((k) => { const w = el('div', 'pde-sl'), lb = el('label'), v = el('b'); lb.append(document.createTextNode(PDE_NOME[k]), v); lbs[k] = v; const i = el('input'); i.type = 'range'; i.min = RG[k][0]; i.max = RG[k][1]; i.step = RG[k][2]; i.value = S2[k]; ins[k] = i; i.addEventListener('input', () => { S2[k] = +i.value; upd(); }); w.append(lb, i); cd.append(w); });
  const vb = el('button', 'btn sm', '↺ Voltar aos números de agora'); vb.addEventListener('click', () => { Object.keys(RG).forEach((k) => { S2[k] = V0[k] == null ? RG[k][0] : Math.round(V0[k] * 100) / 100; ins[k].value = S2[k]; }); upd(); }); cd.append(vb);
  const l = el('div'); l.append(el('div', 'sm', 'Total'), pt); const rr = el('div'); rr.style.textAlign = 'right'; rr.append(pil, pr); res.append(l, rr);
  b.append(el('div', 'sm', 'Mexa nos indicadores e veja os pontos e o prêmio. Começa com os números ' + (r.encerrado ? 'finais do mês.' : 'no ritmo de hoje.')), cd, res); upd();
}
function pdeRegras(b, r, resumo) {
  const cfg = r.cfg, c = el('div', 'card'); c.append(el('h3', '', '📜 Regras do PDE'));
  if (!resumo) { c.append(el('div', 'sm', 'Para participar: ' + cfg.faixas.mg[0][0] + '% da meta do mês' + (cfg.paMin ? ', PA mínimo de ' + String(cfg.paMin.toFixed(2)).replace('.', ',') : '') + ' e nenhuma advertência ativa. Pilares: Financeiro (meta geral + online + IRI) vale ' + cfg.pesos.fin + ', Eficiência (PA + ticket) vale ' + cfg.pesos.ef + ' e Expansão (foguetes + regularidade online) vale ' + cfg.pesos.ex + '. As faixas valem "a partir de".'));
    Object.keys(PDE_NOME).forEach((k) => { const d = el('div', 'pde-ind'); d.append(el('span', '', PDE_NOME[k]), el('span', 'sm', cfg.faixas[k].map((f) => (k === 'tkm' ? 'R$' + f[0] : k === 'pa' || k === 'iri' ? String(f[0]).replace('.', ',') : f[0] + '%') + '→' + f[1]).join(' · '))); c.append(d); }); }
  c.append(el('div', 'fin-lb', 'PRÊMIO (' + cfg.pagamento + ')')); cfg.premios.forEach((p, i) => { const nx = cfg.premios[i + 1]; c.append(el('div', 'sm', p[0] + (nx ? ' a ' + (nx[0] - 0.1).toString().replace('.', ',') : ' ou mais') + ' pontos → ' + rs(p[1]))); });
  if (r.admin) { const e = el('button', 'btn sm', '✏️ Editar faixas do prêmio'); e.addEventListener('click', async () => { const t = await pergunta_('Pontos mínimos = valor, separados por ponto e vírgula:', cfg.premios.map((p) => p[0] + '=' + p[1]).join('; ')); if (t == null) return; const ps = t.split(';').map((x) => x.split('=').map((y) => +String(y).trim().replace(',', '.'))).filter((x) => x.length === 2); rodar('pdeSalvarPremios', [S.token, ps], (c2) => { r.cfg = c2; toast('Faixas salvas'); pdeDesenhar(b.closest('.dbody') || b); }); }); c.append(e); }
  b.append(c);
}
function abrirCashback() {
  abrirDet('💰 Cashback da cliente', (b) => {
    const f = el('div', 'card cb-f'), inp = el('input'); inp.type = 'search'; inp.placeholder = 'Nome, CPF ou celular da cliente'; inp.autocomplete = 'off'; inp.enterKeyHint = 'search';
    const bt = el('button', 'btn pri big', 'Consultar'); f.append(inp, bt, el('div', 'sub', 'Mostra o cashback ainda não usado e dentro da validade, de todas as lojas (a cliente pode usar em qualquer uma), direto do sistema.'));
    const res = el('div', 'cb-res'); b.append(f, res); setTimeout(() => inp.focus(), 200);
    const fmtD = (d) => d ? d.slice(8, 10) + '/' + d.slice(5, 7) : '';
    const buscar = () => {
      const t = inp.value.trim(); if (!t) { inp.focus(); return; } bt.disabled = true; bt.textContent = 'Consultando…'; res.replaceChildren(el('div', 'sub', 'Consultando o sistema…'));
      google.script.run.withSuccessHandler((r) => {
        bt.disabled = false; bt.textContent = 'Consultar'; res.replaceChildren();
        if (r.aviso) { res.append(el('div', 'card', r.aviso)); return; }
        if (!r.clientes.length) { res.append(el('div', 'card', 'Nenhum cashback disponível para "' + r.termo + '".')); return; }
        r.clientes.forEach((c) => {
          const k = el('div', 'card cb-c'), h = el('div', 'cb-h'); h.append(el('b', '', c.nome || 'Cliente'));
          const v = el('div', 'cb-v ' + (c.agora ? 'ok' : ''), c.agora ? BRL.format(c.agora) : 'R$ 0,00'); h.append(v); k.append(h);
          k.append(el('div', 'sub', c.agora ? 'disponível para usar hoje' : 'nada liberado ainda'));
          c.itens.forEach((x) => { const l = el('div', 'cb-i' + (!x.liberaEm && x.dias <= 5 ? ' al' : ''));
            l.textContent = BRL.format(x.valor) + ' · ' + (x.liberaEm ? 'libera em ' + fmtD(x.liberaEm) : x.dias <= 0 ? 'vence hoje' : x.dias <= 5 ? 'vence em ' + x.dias + (x.dias === 1 ? ' dia' : ' dias') + ' (' + fmtD(x.valeAte) + ')' : 'vale até ' + fmtD(x.valeAte)) + (x.minimo ? ' · compra mínima ' + BRL.format(x.minimo) : '') + (x.loja ? ' · gerado na ' + x.loja : '');
            k.append(l); });
          res.append(k);
        });
        if (r.mais) res.append(el('div', 'sub', 'Mais ' + r.mais + ' clientes com esse nome. Digite o nome completo ou o CPF.'));
      }).withFailureHandler((e) => { bt.disabled = false; bt.textContent = 'Consultar'; res.replaceChildren(el('div', 'card', amigavel((e && e.message) || String(e)))); }).cashbackBuscar(S.token, loja, t);
    };
    bt.addEventListener('click', buscar); inp.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') buscar(); });
  });
}
// ---------- contrato para assinar pela ZapSign: selfie + assinaturas nos campos ----------
const CT_COR = ['#6e2349', '#1e7a46', '#b0578d', '#2f6f9f', '#a85d00', '#7a4a6a'];
function ctLib(src) { return new Promise((ok, no) => { if (document.querySelector('script[src="' + src + '"]')) return ok(); const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('Não consegui carregar o leitor de PDF.')); document.head.append(s); }); }
function abrirContrato(rh) {
  abrirDet('✍️ Contrato para assinar', (b) => {
    const C = { b64: '', nome: '', pdf: null, pags: [], sig: [], pos: [], ativo: 0 };
    const f = el('div', 'card ct-f'), lin = (rot, c) => { const w = el('label', 'campo'); w.append(el('div', 'sub', rot), c); return w; };
    const conta = el('select'); (rh.zs || []).filter((z) => z.ok).forEach((z) => conta.append(new Option(z.loja + (z.loja === 'Via Verde' ? ' (AMORATA LTDA)' : ''), z.loja)));
    if (!conta.options.length) { f.append(el('div', 'card', 'Nenhuma conta ZapSign conectada. Conecte em RH › ZapSign.')); b.append(f); return; }
    const tp = el('select'); ['Contrato', 'Outro'].forEach((t) => tp.append(new Option(t, t)));
    const nm = el('input'); nm.placeholder = 'Nome do documento (ex.: Contrato de trabalho - Maria Silva)'; nm.addEventListener('input', () => { nm.dataset.auto = ''; });
    const fi = el('input'); fi.type = 'file'; fi.accept = 'application/pdf'; fi.multiple = true; const fiInfo = el('div', 'sub', 'Pode escolher vários PDFs de uma vez (contrato, acordo de banco de horas, regulamento…): eles viram um documento só, assinado de uma vez, na ordem em que foram escolhidos.');
    f.append(lin('Conta ZapSign (empresa)', conta), lin('Tipo', tp), lin('Arquivos PDF', fi), fiInfo, lin('Nome do documento', nm));
    const sgBox = el('div', 'ct-sigs'), addT = el('button', 'btn sm', '+ Testemunha');
    f.append(el('b', '', 'Quem assina'), sgBox, addT);
    const pvT = el('div', 'sub', ''), chips = el('div', 'ct-chips'), auto = el('button', 'btn sm', '🔍 Posicionar automático'), pv = el('div', 'ct-pv');
    const env = el('button', 'btn pri big', 'Enviar para assinatura'), res = el('div');
    b.append(f, el('h3', '', 'Onde cada um assina'), pvT, chips, auto, pv, env, res);
    // signatários
    const novo = (papel, selfie, d) => ({ papel: papel, nome: (d && d.nome) || '', email: (d && d.email) || '', cpf: (d && d.cpf) || '', selfie: selfie, usuario: (d && d.usuario) || '' });
    C.sig = [novo('Funcionária', true), novo('Empresa', false)];
    google.script.run.withSuccessHandler((d) => { const e = C.sig.find((x) => x.papel === 'Empresa'); if (e && !e.nome) { Object.assign(e, d); desenharSig(); } }).zsSignatarioEmpresa(S.token, conta.value);
    conta.addEventListener('change', () => google.script.run.withSuccessHandler((d) => { const e = C.sig.find((x) => x.papel === 'Empresa'); if (e) { Object.assign(e, d); desenharSig(); } }).zsSignatarioEmpresa(S.token, conta.value));
    function desenharSig() {
      sgBox.replaceChildren();
      C.sig.forEach((x, i) => {
        const k = el('div', 'ct-s'); k.style.borderLeftColor = CT_COR[i % CT_COR.length];
        const h = el('div', 'ct-sh'); h.append(el('b', '', x.papel)); if (i > 1 || x.papel !== 'Funcionária') { const rm = el('button', 'btn sm', 'Tirar'); rm.addEventListener('click', () => { C.sig.splice(i, 1); C.pos = C.pos.filter((p) => p.s !== i).map((p) => Object.assign(p, { s: p.s > i ? p.s - 1 : p.s })); desenharSig(); desenharPos(); }); h.append(rm); } k.append(h);
        if (x.papel === 'Funcionária') { const ps = el('select'); ps.append(new Option('Nova contratação (ainda não está no app)', '')); (rh.pessoas || []).forEach((p) => ps.append(new Option(p.nome + ' · ' + (p.loja || ''), p.usuario))); ps.value = x.usuario || '';
          ps.addEventListener('change', () => { x.usuario = ps.value; const p = (rh.pessoas || []).find((z) => z.usuario === ps.value); if (p) { x.nome = p.nomeCompleto || p.nome; x.email = p.email || x.email; x.cpf = p.cpf || x.cpf; } desenharSig(); }); k.append(ps); }
        [['nome', 'Nome completo'], ['email', 'E-mail'], ['cpf', 'CPF']].forEach(([c, ph]) => { const inp = el('input'); inp.placeholder = ph; inp.value = x[c]; if (c === 'email') inp.type = 'email'; if (c === 'cpf') inp.inputMode = 'numeric'; inp.addEventListener('input', () => { x[c] = inp.value; }); k.append(inp); });
        const sl = el('label', 'ct-chk'), cb = el('input'); cb.type = 'checkbox'; cb.checked = !!x.selfie; cb.addEventListener('change', () => { x.selfie = cb.checked; }); sl.append(cb, document.createTextNode(' pedir selfie na assinatura')); k.append(sl);
        sgBox.append(k);
      });
      desenharChips();
    }
    addT.addEventListener('click', () => { const n = C.sig.filter((x) => /^Testemunha/.test(x.papel)).length; if (n >= 2) { toast('No máximo 2 testemunhas.'); return; } C.sig.push(novo('Testemunha ' + (n + 1), true)); desenharSig(); });
    function desenharChips() {
      chips.replaceChildren(); C.sig.forEach((x, i) => { const c = el('button', 'ct-chip' + (C.ativo === i ? ' on' : ''), (x.nome ? x.nome.split(' ')[0] : x.papel) + ' · ' + C.pos.filter((p) => p.s === i).length); c.style.borderColor = CT_COR[i % CT_COR.length]; if (C.ativo === i) c.style.background = CT_COR[i % CT_COR.length]; c.addEventListener('click', () => { C.ativo = i; desenharChips(); }); chips.append(c); });
      pvT.textContent = C.pags.length ? 'Toque no nome de quem vai assinar e depois toque no documento onde fica a assinatura. Toque num quadro para tirar.' : 'Escolha o PDF para ver o documento.';
    }
    // PDF
    fi.addEventListener('change', async () => {
      const files = [...fi.files]; if (!files.length) return;
      if (files.reduce((a, x) => a + x.size, 0) > 10 * 1024 * 1024) { toast('Os PDFs passam de 10 MB juntos.'); return; }
      const sem = (x) => x.name.replace(/\.pdf$/i, '');
      if (!nm.value || nm.dataset.auto === '1') { nm.value = files.length > 1 ? sem(files[0]) + ' e mais ' + (files.length - 1) : sem(files[0]); nm.dataset.auto = '1'; }
      C.b64 = ''; C.pos = []; C.pags = [];
      pv.replaceChildren(el('div', 'sub', files.length > 1 ? 'Juntando os ' + files.length + ' PDFs…' : 'Abrindo o PDF…'));
      try {
        let blob = files[0];
        if (files.length > 1) {
          await ctLib('https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js');
          const out = await window.PDFLib.PDFDocument.create();
          for (const x of files) { let d; try { d = await window.PDFLib.PDFDocument.load(await x.arrayBuffer(), { ignoreEncryption: true }); } catch (e) { throw new Error('Não consegui ler "' + x.name + '". Confira se é um PDF.'); } (await out.copyPages(d, d.getPageIndices())).forEach((pg) => out.addPage(pg)); }
          blob = new Blob([await out.save()], { type: 'application/pdf' });
          if (blob.size > 10 * 1024 * 1024) throw new Error('O documento juntado passou de 10 MB.');
        }
        fiInfo.textContent = files.length > 1 ? '📎 ' + files.length + ' PDFs juntados em um documento só, nesta ordem: ' + files.map(sem).join(' → ') + '.' : 'Pode escolher vários PDFs de uma vez: eles viram um documento só, assinado de uma vez.';
        const buf = await blob.arrayBuffer(); C.b64 = await new Promise((ok) => { const rd = new FileReader(); rd.onload = () => ok(rd.result); rd.readAsDataURL(blob); });
        await ctLib('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js'); window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
        C.pdf = await window.pdfjsLib.getDocument({ data: buf }).promise; C.pags = [];
        pv.replaceChildren();
        for (let n = 1; n <= C.pdf.numPages; n++) {
          const pg = await C.pdf.getPage(n), vp0 = pg.getViewport({ scale: 1 }), larg = Math.min(640, (pv.clientWidth || 340)), vp = pg.getViewport({ scale: larg / vp0.width * 2 });
          const wrap = el('div', 'ct-pg'), cv = document.createElement('canvas'); cv.width = vp.width; cv.height = vp.height; cv.style.width = '100%';
          await pg.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
          const ov = el('div', 'ct-ov'); wrap.append(cv, ov, el('div', 'ct-pn', 'página ' + n + ' de ' + C.pdf.numPages)); pv.append(wrap);
          const tc = await pg.getTextContent(); C.pags.push({ ov: ov, W: vp0.width, H: vp0.height, itens: tc.items.map((t) => ({ s: String(t.str || ''), x: t.transform[4], y: t.transform[5], w: t.width || 0, h: Math.abs(t.transform[3]) || 10 })) });
          const idx = n - 1; ov.addEventListener('click', (ev) => { if (ev.target !== ov) return; const r = ov.getBoundingClientRect(), lx = (ev.clientX - r.left) / r.width * 100, by = 100 - (ev.clientY - r.top) / r.height * 100;
            C.pos.push({ s: C.ativo, page: idx, left: Math.max(0, Math.min(100 - 19.55, lx - 9.77)), bottom: Math.max(0, Math.min(100 - 9.42, by - 4.71)), w: 19.55, h: 9.42 }); desenharPos(); });
        }
        autoPos(); 
      } catch (e) { pv.replaceChildren(el('div', 'card', (e && e.message) || 'Não consegui abrir o PDF.')); }
    });
    function autoPos() {
      if (!C.pags.length) return;
      const reg = { 'Funcionária': /^(\(?A\)?\s*)?(EMPREGAD[OA](\(A\))?|CONTRATAD[OA](\(A\))?|FUNCION[ÁA]RI[OA]|COLABORADOR(A)?|TRABALHADOR(A)?)\b/i, 'Empresa': /^(EMPREGADOR(A)?|CONTRATANTE|EMPRESA|AMORATA|S\.?\s*LOBEU|T\s*A\s*T|REPRESENTANTE)/i, 'Testemunha': /^TESTEMUNHA/i };
      const ach = { 'Funcionária': [], 'Empresa': [], 'Testemunha': [] };
      C.pags.forEach((p, pi) => {
        const und = p.itens.filter((t) => /_{6,}/.test(t.s));
        p.itens.forEach((t) => { const tx = t.s.trim(); if (!tx || tx.length > 60 || /:\s*$/.test(tx)) return;
          Object.keys(reg).forEach((k) => { if (!reg[k].test(tx)) return; if (k === 'Funcionária' && /EMPREGADOR|CONTRATANTE/i.test(tx)) return;
            const cx = t.x + t.w / 2, l = und.filter((u2) => u2.y > t.y && u2.y - t.y < 45 && cx >= u2.x - 20 && cx <= u2.x + u2.w + 20).sort((a, b2) => a.y - b2.y)[0];
            ach[k].push({ page: pi, cx: cx / p.W * 100, baseY: ((l ? l.y : t.y + t.h) + 2) / p.H * 100, temLinha: !!l, y: t.y }); }); });
      });
      // se houver rótulos com linha de assinatura, usa só esses (evita pegar a qualificação no começo do contrato)
      Object.keys(ach).forEach((k) => { if (ach[k].some((a) => a.temLinha)) ach[k] = ach[k].filter((a) => a.temLinha); else { const ult = Math.max(-1, ...ach[k].map((a) => a.page)); ach[k] = ach[k].filter((a) => a.page === ult); } });
      C.pos = []; const box = (s, a) => ({ s: s, page: a.page, left: Math.max(0, Math.min(100 - 19.55, a.cx - 9.77)), bottom: Math.max(0, Math.min(100 - 9.42, a.baseY)), w: 19.55, h: 9.42 });
      C.sig.forEach((x, i) => { if (/^Testemunha/.test(x.papel)) { const n = Number(x.papel.slice(-1)) - 1; const porPag = {}; ach.Testemunha.sort((a, b2) => a.page - b2.page || b2.y - a.y || a.cx - b2.cx).forEach((a) => { (porPag[a.page] = porPag[a.page] || []).push(a); }); Object.keys(porPag).forEach((pg) => { const a = porPag[pg][n]; if (a) C.pos.push(box(i, a)); }); }
        else (ach[x.papel] || []).forEach((a) => C.pos.push(box(i, a))); });
      desenharPos();
      const falta = C.sig.filter((x, i) => !C.pos.some((p) => p.s === i)).map((x) => x.papel);
      if (falta.length) toast('Não achei no documento o campo de: ' + falta.join(', ') + '. Toque no nome e depois no lugar da assinatura.');
    }
    auto.addEventListener('click', autoPos);
    function desenharPos() {
      C.pags.forEach((p) => p.ov.replaceChildren());
      C.pos.forEach((q, k) => { const p = C.pags[q.page]; if (!p) return; const x = C.sig[q.s], d = el('div', 'ct-bx', x ? (x.nome ? x.nome.split(' ')[0] : x.papel) : '?');
        d.style.cssText = 'left:' + q.left + '%;bottom:' + q.bottom + '%;width:' + q.w + '%;height:' + q.h + '%;border-color:' + CT_COR[q.s % CT_COR.length] + ';color:' + CT_COR[q.s % CT_COR.length];
        d.addEventListener('click', (ev) => { ev.stopPropagation(); C.pos.splice(k, 1); desenharPos(); }); p.ov.append(d); });
      desenharChips();
    }
    desenharSig();
    env.addEventListener('click', async () => {
      if (!C.b64) { toast('Escolha o PDF.'); return; }
      const resumo = C.sig.map((x) => '• ' + x.papel + ': ' + x.nome + ' (' + x.email + ')' + (x.selfie ? ' — com selfie' : '') + ' — ' + C.pos.filter((p) => p.s === C.sig.indexOf(x)).length + ' assinatura(s)').join('\n');
      if (!await confirma_('Enviar "' + (nm.value || 'documento') + '" pela ZapSign da ' + conta.value + '?\n\n' + resumo + '\n\nCada pessoa recebe o link por e-mail.')) return;
      env.disabled = true; env.textContent = 'Enviando…';
      google.script.run.withSuccessHandler((r) => {
        env.textContent = 'Enviado ✅'; const e = C.sig.find((x) => x.papel === 'Empresa'); if (e) google.script.run.zsSalvarEmpresa(S.token, conta.value, e);
        res.replaceChildren(el('div', 'card', r.posicionado ? '✅ Enviado. As assinaturas ficaram nos campos marcados.' : '⚠️ Enviado, mas a ZapSign não aceitou o posicionamento (' + r.posErro + '). Ajuste os campos na ZapSign.'));
        r.links.forEach((l) => { const k = el('div', 'card ct-l'); k.append(el('b', '', l.papel + ': ' + l.nome)); if (l.link) { const cp = el('button', 'btn sm', 'Copiar link'), wa = el('a', 'btn sm', 'Mandar no WhatsApp'); cp.addEventListener('click', () => { try { navigator.clipboard.writeText(l.link).then(() => toast('Link copiado'), () => toast('Não consegui copiar. Segure o link para copiar.')); } catch (x) { toast('Não consegui copiar. Segure o link para copiar.'); } }); wa.href = 'https://wa.me/?text=' + encodeURIComponent('Olá! Segue o documento para assinar: ' + l.link); wa.target = '_blank'; k.append(cp, wa); } res.append(k); });
      }).withFailureHandler((e) => { env.disabled = false; env.textContent = 'Enviar para assinatura'; toast(amigavel((e && e.message) || String(e))); })
        .zsContratoEnviar(S.token, conta.value, C.b64, nm.value, C.sig.map((x) => ({ papel: x.papel, nome: x.nome, email: x.email, cpf: x.cpf, selfie: x.selfie, usuario: x.usuario })), C.pos, tp.value);
    });
  });
}
// ---------- menu em botões (tela inicial) e barra de atalhos ----------
// gerente/admin: "Meus resultados" abre os cards do Início (fora dele, o Início mostra só o menu)
function verResultados() { if (novoNav_()) { abrirHub('resultados'); return; } mudarAba('ini'); document.body.classList.add('ini-res'); rolarTopo_(); }
$('i-res-v').addEventListener('click', () => mudarAba('ini'));
const MENU_TXT = { aud: 'Auditoria', alr: 'Alertas', forn: 'Fornecedores', cv: 'Custo × venda', sac: 'Sacolas', cli: 'Conhecer a cliente', apar: 'Aparência', avat: 'Meu avatar e recados', pv: 'Pré-venda', pde: 'PDE · premiação', fin: 'Financeiro', sd: 'Check-up do app', aj: 'Ajuda e conta', cb: 'Cashback', res: 'Resultados e relatórios', dia: 'Meu dia', fila: 'Fila da vez', meta: 'Metas', mural: 'Mural', est: 'Estoque', apr: 'Aprender', gest: 'Gestão', prod: 'Produtos', rel: 'Relatórios', rh: 'Meu RH', ini: 'Início' };
const NAV_TXT = { ini: 'Agora', dia: 'Agora', fila: 'Fila', meta: 'Metas', mural: 'Mural', est: 'Estoque', gest: 'Gestão', rh: 'Meu RH' };
const casaAba_ = () => (chefe() ? 'ini' : S && S.cargo === 'AUXILIAR' ? 'fila' : 'dia');
function abaVisivel_(k) { if (k === 'aud') return !!S && (S.cargo === 'ADMIN' || S.cargo === 'GERENTE'); if (k === 'alr' || k === 'forn' || k === 'cv') return !!S && S.cargo === 'ADMIN'; if (k === 'sac') return !!S && (S.cargo === 'ADMIN' || S.cargo === 'GERENTE'); if (k === 'cli') return !!S && ['VENDEDORA', 'GERENTE', 'ADMIN'].indexOf(S.cargo) >= 0; if (k === 'apar') return !!S; if (k === 'avat') return !!S && (S.cargo === 'ADMIN' || S.cargo === 'GERENTE'); if (k === 'pv') return !!S && ['VENDEDORA', 'GERENTE', 'ADMIN'].indexOf(S.cargo) >= 0 && (S.cargo !== 'ADMIN' || (S.lojas || []).length > 0); if (k === 'pde') return !!S && ['VENDEDORA', 'GERENTE', 'ADMIN'].indexOf(S.cargo) >= 0; if (k === 'sd' || k === 'fin') return !!S && S.cargo === 'ADMIN'; if (k === 'aj') return !!S && window.matchMedia('(max-width:1099px)').matches; if (k === 'cb') return !!S && S.cargo !== 'ESTOQUISTA'; if (k === 'res') return chefe(); if (k === 'rh') { const b = $('b-rh'); return !!b && !b.classList.contains('hide'); } const t = $('tab-' + k); return !!t && !t.classList.contains('hide') && getComputedStyle(t).display !== 'none'; }
function irAba_(k) { if (k === 'aud') { abrirAuditoria(); return; } if (k === 'alr') { abrirAlertas(); return; } if (k === 'forn') { abrirFornecedores(); return; } if (k === 'cv') { abrirCustoVenda(); return; } if (k === 'sac') { abrirSacolas(); return; } if (k === 'cli') { conhecerCliente(S.cargo === 'ADMIN'); return; } if (k === 'apar') { abrirAparencia(); return; } if (k === 'avat') { abrirMeuAvatar(); return; } if (k === 'pv') { abrirPreVenda(); return; } if (k === 'pde') { abrirPde(); return; } if (k === 'sd') { abrirCheckup(); return; } if (k === 'fin') { abrirFinanceiro(); return; } if (k === 'aj') { $('b-ajuda').click(); return; } if (k === 'cb') { abrirCashback(); return; } if (k === 'res') { verResultados(); return; } if (k === 'rh') { $('b-rh').click(); return; } const t = $('tab-' + k); if (t) t.click(); }
function menuSub_(k) {
  const rhN = (typeof RH !== 'undefined' && RH && RH.novos) || 0;
  if (k === 'rh') return rhN ? [rhN + (rhN === 1 ? ' novo para ver' : ' novos para ver'), 'al', rhN] : ['holerite, ponto, férias', ''];
  if (k === 'fila') { if (E && E.fila && S) { const p = chefe() ? null : E.fila.find((x) => x.usuario === S.usuario); if (p && p.pos) return [p.pos === 1 ? 'é a sua vez!' : 'você é a ' + p.pos + 'ª da vez', p.pos === 1 ? 'ok' : '']; return [E.fila.length ? E.fila.length + ' na fila' : 'ninguém na fila', '']; } return ['quem atende agora', '']; }
  if (k === 'res') { const R = typeof INI !== 'undefined' && INI && INI.rede; if (R && R.meta && R.pct != null) return [pc(R.pct) + ' da meta' + (R.fechaPct != null && R.fechaPct < 1 ? ' · no ritmo ' + pc(R.fechaPct) : ''), R.pct >= 1 ? 'ok' : (R.fechaPct != null && R.fechaPct < 1 ? 'al' : '')]; return ['vendas, metas e equipe', '']; }
  if (k === 'meta') { if (MH && MH.batida) return ['meta do mês batida!', 'ok']; if (MH && !MH.loja && MH.pct != null) return [pc(MH.pct) + ' da meta do mês', '']; return ['metas do mês', '']; }
  const fixo = { aud: [S && S.cargo === 'ADMIN' ? 'casos, explicações e decisões' : 'explicações pedidas pela administração', ''], alr: ['desconto fora do padrão, cancelamentos e trocas', ''], forn: ['quem vende mais rápido e quem dá troca', ''], cv: ['quanto cada consultora custa e traz', ''], sac: ['estoque de sacolas e aviso de reposição', ''], cli: [S && S.cargo === 'ADMIN' ? '🧪 testar o atendimento com histórico' : 'histórico e o que oferecer', ''], apar: ['modo escuro e letra maior', ''], avat: ['seu boneco nos avisos da equipe', ''], pv: ['montar a compra e levar ao caixa', ''], pde: [chefe() ? 'pontos e prêmios da equipe' : 'seus pontos e prêmio do mês', ''], fin: ['DRE, despesas, extratos e recebíveis', ''], sd: ['saúde do sistema: limites, rotinas e Drive', ''], aj: ['tour, senha, notificações e sair', ''], cb: ['consultar saldo da cliente', ''], dia: ['tarefas, clientes e escala', ''], mural: ['recados da equipe', ''], est: [chefe() || S.cargo === 'ESTOQUISTA' ? 'peças, reposição e entradas' : 'consultar peças', ''], apr: ['treinamentos', ''], gest: ['equipe, escala e folgas', ''], prod: ['coleção e preços', ''], rel: ['vendas e desempenho', ''], ini: ['resumo da loja', ''] };
  return fixo[k] || ['', ''];
}
// 🩺 check-up do app (ADMIN): roda agora e mostra o que está bem e o que precisa de atenção
function abrirCheckup() {
  toast('Fazendo o check-up…');
  rodar('checkupApp', [S.token], (r) => {
    const linhas = (r.alerta.length ? r.alerta.map((x) => '⚠️ ' + x) : ['✅ Nada precisando de atenção.']).concat(r.ok.length ? ['', 'Tudo certo: ' + r.ok.join(' · ')] : []);
    escolher('🩺 Check-up do app · ' + r.quando, linhas.join('\n'), []);
  });
}
// abas duplas no topo: Resultados | Relatórios e PDF · Estoque | Produtos (gerente e administração)
function segDuplo_() {
  if (!S || !chefe()) { document.querySelectorAll('.seg2').forEach((x) => x.remove()); return; }
  const par = [[['ini', '📊 Resultados', () => verResultados()], ['rel', '📄 Relatórios e PDF', () => { const t = $('tab-rel'); if (t) t.click(); else mudarAba('rel'); }]], [['est', '📦 Estoque', () => mudarAba('est')], ['prod', '📈 Produtos', () => { const t = $('tab-prod'); if (t) t.click(); else mudarAba('prod'); }]]];
  par.forEach((pp) => pp.forEach(([a]) => {
    const v = $('v-' + a); if (!v) return; let g = v.querySelector(':scope > .seg2'); if (!g) { g = el('div', 'seg seg2'); v.prepend(g); }
    if (a === 'ini') { const h = $('i-res-h'); if (h && h.nextElementSibling !== g) h.after(g); let bi = $('b-ind'); if (!bi) { bi = el('button', 'btn', '📈 Indicadores de venda · comparar com o ano passado'); bi.id = 'b-ind'; bi.type = 'button'; bi.style.cssText = 'width:100%;margin:0 0 10px'; bi.addEventListener('click', abrirIndicadores); } if (g.nextElementSibling !== bi) g.after(bi); }
    g.replaceChildren(...pp.map(([b, t, fn]) => { const x = el('button', b === a ? 'on' : '', t); x.type = 'button'; x.addEventListener('click', fn); return x; }));
  }));
}
function desenharMenu() {
  try { segDuplo_(); } catch (e) {}
  if (!S || typeof icoSvg !== 'function') return;
  const casa = casaAba_();
  let m = $('menu'); if (!m) { m = el('div'); m.id = 'menu'; }
  if (chefe()) { const v = $('v-ini'), ag = $('agora'); if (ag && ag.parentNode !== v) v.prepend(ag); if (ag) { if (ag.nextElementSibling !== m) ag.after(m); } else if (m.parentNode !== v || v.firstElementChild !== m) v.prepend(m); }
  else { const ag = $('agora'), vd = $('v-dia'); if (ag && ag.parentNode !== vd) vd.prepend(ag); const ref = $('eu-meta'); if (ref && ref.parentNode && m.previousElementSibling !== ref) ref.after(m); }
  try { desenharAgora(); segDuplo_(); } catch (e) {}
  const ks = ['res', 'dia', 'ini', 'fila', 'cli', 'pv', 'cb', 'meta', 'pde', 'est', 'mural', 'apr', 'gest', 'aud', 'forn', 'cv', 'sac', 'fin', 'prod', 'rel', 'rh', 'avat', 'apar', 'sd', 'aj'].filter((k) => k !== casa && abaVisivel_(k) && !(chefe() && (k === 'rel' || (k === 'prod' && abaVisivel_('est')))));
  m.replaceChildren(...ks.map((k) => {
    const [sub, cls, n] = menuSub_(k), b = el('button', 'mt'); b.type = 'button'; b.id = 'mt-' + k;
    const ic = el('span', 'mi'); ic.append(icoSvg(k)); const tx = el('span'); tx.append(el('b', '', MENU_TXT[k])); const sm = el('small', cls, sub); tx.append(sm);
    b.append(ic, tx); if (n) b.append(el('span', 'mn', String(n)));
    b.addEventListener('click', () => irAba_(k)); return b;
  }));
  m.classList.toggle('menu-novo', novoNav_()); document.body.classList.toggle('nnav', novoNav_()); $('bnav').classList.toggle('cinco', novoNav_()); try { montarBusca_(); } catch (e) {}
  if (novoNav_()) { navNovo_(); return; }
  // barra de baixo: Início + 3 atalhos do cargo
  const pref = chefe() ? ['fila', 'est', 'gest', 'mural', 'rel'] : S.cargo === 'ESTOQUISTA' ? ['est', 'mural', 'rh', 'dia'] : ['fila', 'meta', 'mural', 'est'];
  const nav = [casa].concat(pref.filter((k) => k !== casa && abaVisivel_(k)).slice(0, 3));
  $('bnav').replaceChildren(...nav.map((k) => {
    const b = el('button', aba === k ? 'on' : ''); b.type = 'button'; b.append(icoSvg(k === 'dia' ? 'ini' : k), el('span', '', k === casa ? 'Agora' : NAV_TXT[k] || MENU_TXT[k]));
    const n = k === 'rh' ? ((typeof RH !== 'undefined' && RH && RH.novos) || 0) : 0; if (n) b.append(el('span', 'mn', String(n)));
    b.addEventListener('click', () => irAba_(k)); return b;
  }));
}
function prepararFiltros() {
  const f = $('f-loja'); const ops = (S.lojas.length > 1 ? ['TODAS'] : []).concat(S.lojas);
  f.replaceChildren(...ops.map((l) => new Option(l === 'TODAS' ? 'Todas as lojas' : l, l)));
  f.value = S.lojas.length > 1 ? 'TODAS' : S.lojas[0];
  const g = $('m-loja'); g.replaceChildren(...ops.map((l) => new Option(l === 'TODAS' ? 'Todas as lojas' : l, l)));
  g.value = f.value; g.classList.toggle('hide', S.lojas.length < 2); $('m-filtro-box').classList.toggle('um', S.lojas.length < 2);
  const gi = $('i-loja'); gi.replaceChildren(...ops.map((l) => new Option(l === 'TODAS' ? 'Todas as lojas' : l, l)));
  gi.value = f.value; gi.classList.toggle('hide', S.lojas.length < 2); $('i-filtro-box').classList.toggle('um', S.lojas.length < 2);
  $('tab-ini').classList.toggle('hide', !chefe()); $('tab-dia').classList.toggle('hide', chefe()); $('tab-fila').classList.toggle('hide', S.cargo === 'ESTOQUISTA'); document.body.classList.toggle('estq', S.cargo === 'ESTOQUISTA'); document.body.classList.toggle('aux', S.cargo === 'AUXILIAR'); $('en-card').classList.toggle('hide', !(chefe() || S.cargo === 'ESTOQUISTA')); /* entradas de mercadoria: só estoque, gerência e administração */ $('b-rh').classList.toggle('hide', S.cargo === 'ADMIN'); document.body.classList.toggle('adm', S.cargo === 'ADMIN');
  // gerente/admin: os blocos do "Meu dia" ficam no topo do Início
  if (chefe()) { const v = $('v-ini'); v.insertBefore($('dia-blocos'), $('i-cards').nextSibling); } else $('v-dia').insertBefore($('dia-blocos'), $('dia-fila'));
  unirInicio(chefe());
  $('tab-prod').classList.toggle('hide', !chefe()); $('tab-gest').classList.toggle('hide', !chefe());
  $('g-loja').replaceChildren(...S.lojas.map((l) => new Option(l, l))); if (S.lojas.indexOf(loja) >= 0) $('g-loja').value = loja;
  const gp = $('p-loja'); gp.replaceChildren(...ops.map((l) => new Option(l === 'TODAS' ? 'Todas as lojas' : l, l))); gp.value = f.value; $('p-filtro-box').classList.toggle('hide', S.lojas.length < 2);
  const gm = $('mu-loja'); gm.replaceChildren(...['TODAS'].concat(LOJAS_TODAS).map((l) => new Option(l === 'TODAS' ? 'Mural de todas as lojas' : 'Só ' + l, l))); gm.value = 'TODAS';
  $('imp-loja').replaceChildren(...S.lojas.map((l) => new Option(l, l)));
  $('cmn-loja').replaceChildren(...(S.cargo === 'ADMIN' ? [new Option('Todas as lojas', 'TODAS')] : []).concat(S.lojas.map((l) => new Option(l, l))));
}
// Para gerente/admin, Início e Metas viram uma aba só (Início): os blocos de Metas entram dentro do Início.
function unirInicio(on) {
  const ids = ['m-eu', 'm-des-box', 'm-pre-box', 'm-med-box', 'm-lojas-box', 'm-equipe-box', 'm-nota'];
  $('tab-meta').classList.toggle('hide', on || (S && S.cargo === 'ESTOQUISTA')); $('m-tit').classList.toggle('hide', on);
  $('m-lojas-box').querySelector('h2 span').textContent = on ? 'Vendas online por loja' : 'Lojas';
  if (on) {
    const v = $('v-ini'), det = $('i-det');
    ['m-eu', 'm-lojas-box', 'm-equipe-box', 'm-nota'].forEach((id) => det.append($(id)));
    ['m-des-box', 'm-pre-box', 'm-med-box'].forEach((id) => v.insertBefore($(id), det));
  } else { const v = $('v-meta'); ids.forEach((id) => v.append($(id))); }
}
const LOJAS_TODAS = ['Cerâmica', 'Via Verde', 'Cruzeiro do Sul', 'Via Norte', 'Sumaúma'];
const DEC1 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
const pc = (x) => (x == null ? '—' : PCT.format(x));
function barras(box, itens, max, rotulo, valor, ok) {
  box.replaceChildren();
  if (!itens.length) { box.append(el('div', 'vazio', 'Sem dados no período.')); return; }
  itens.forEach((it) => {
    const r = el('div', 'bar-r'); r.append(el('div', 't', rotulo(it)));
    const b = el('div', 'bar-b'); const i = el('i', ok ? 'ok' : ''); i.style.width = (max ? Math.max(2, valor(it) / max * 100) : 0) + '%'; b.append(i);
    r.append(b, el('div', 'n', it._txt)); box.append(r);
  });
}
function tabela(tb, linhas, cols) {
  tb.replaceChildren();
  if (!linhas.length) { const tr = el('tr'); const td = el('td', 'vazio', 'Sem dados no período.'); td.colSpan = cols; tr.append(td); tb.append(tr); return; }
  linhas.forEach((l) => { const tr = el('tr'); l.forEach((v, i) => tr.append(el('td', i && typeof v !== 'object' && i < cols - (l._txtLast ? 1 : 0) ? 'n' : '', v))); tb.append(tr); });
}
function carregarRel() {
  $('r-tit').textContent = 'Carregando…';
  // gerente/ADMIN já vê resumo, lojas e motivos de perda no Início: aqui fica só o que é detalhe
  ['r-res-box', 'r-mot-box'].forEach((id) => $(id).classList.toggle('hide', chefe()));
  rodar('relatorio', [S.token, $('f-per').value, $('f-loja').value, $('f-per').value === 'custom' ? $('f-de').value : '', $('f-per').value === 'custom' ? $('f-ate').value : ''], (r) => {
    const fim = (d) => d.split('-').reverse().join('/');
    { const rt = r.retornos, bx = $('r-ret'); bx.classList.toggle('hide', !rt || !(rt.anotados || rt.abertos)); bx.replaceChildren(); if (rt && (rt.anotados || rt.abertos)) { bx.append(el('h2', '', '📞 Retornos de clientes')); const c = el('div', 'pess'), x = el('div'); x.append(el('b', '', rt.anotados + ' anotados · ' + rt.feitos + ' feitos · ' + rt.compraram + ' voltaram e compraram'), el('span', '', rt.abertos + ' em aberto' + (rt.atrasados.length ? ' · atrasados: ' + rt.atrasados.map((a) => a.nome + ' (' + a.n + ')').join(', ') : ''))); c.append(x); bx.append(c); } }
    { const dj = r.desejos, bx = $('r-dsj'); const tem = dj && (dj.pedidos || dj.esperando); bx.classList.toggle('hide', !tem); bx.replaceChildren(); if (tem) { bx.append(el('h2', '', '🛍️ O que as clientes pediram')); const c = el('div', 'pess'), x = el('div'); x.append(el('b', '', dj.pedidos + ' pedidos no período · ' + dj.chegaram + ' chegaram · ' + dj.compraram + ' viraram venda'), el('span', '', dj.esperando + ' clientes esperando peça')); c.append(x); bx.append(c);
      if (dj.top.length) { const t = el('div', 'pess'); dj.top.forEach((g) => { const y = el('div'); y.append(el('b', '', g.item + ' — ' + g.n + (g.n === 1 ? ' cliente' : ' clientes')), el('span', '', [g.cores ? 'cores: ' + g.cores : '', g.tams ? 'tam.: ' + g.tams : ''].filter(Boolean).join(' · ') || 'esperando chegar')); t.append(y); }); bx.append(el('div', 'sub', 'Ainda esperando (bom para as compras):'), t); } } }
    $('r-tit').textContent = r.titulo + ' · ' + fim(r.de) + (r.de !== r.ate ? ' a ' + fim(r.ate) : '') + ' · ' + (r.lojas.length > 1 ? 'todas as lojas' : r.lojas[0]);
    $('r-quem').textContent = r.soEu ? 'Seus números' : 'Resumo';
    const t = r.total;
    $('r-at').textContent = t.at; $('r-v').textContent = t.v; $('r-c').textContent = pc(t.conv);
    $('r-t').textContent = t.tempo == null ? '—' : DEC1.format(t.tempo); $('r-f').textContent = pc(t.fdv); $('r-p').textContent = t.perdas;
    $('r-cmp').textContent = r.soEu && r.loja.at ? 'Conversão da loja no período: ' + pc(r.loja.conv) + ' · ' + r.loja.at + ' atendimentos' : '';
    $('r-lojas-box').classList.toggle('hide', chefe() || r.soEu || r.lojas.length < 2);
    tabela($('r-lojas'), r.porLoja.map((l) => [l.loja, String(l.at), String(l.v), pc(l.conv), l.tempo == null ? '—' : DEC1.format(l.tempo), pc(l.fdv)]), 6);
    $('r-vend-t').textContent = r.soEu ? 'Você' : 'Por vendedora';
    const lv = r.vendedoras.map((v) => { const a = [v.nome + (r.lojas.length > 1 ? ' · ' + v.loja : ''), String(v.at), String(v.v), pc(v.conv), v.tempo == null ? '—' : DEC1.format(v.tempo), v.topPerda || '—']; a._txtLast = true; return a; });
    tabela($('r-vend'), lv, 6);
    const totP = r.motivos.reduce((s, m) => s + m.n, 0);
    r.motivos.forEach((m) => { m._txt = m.n + ' · ' + pc(m.n / totP); });
    barras($('r-mot'), r.motivos, r.motivos.length ? r.motivos[0].n : 0, (m) => m.motivo, (m) => m.n);
    r.porDia.forEach((d) => { d._txt = d.v + '/' + d.at + ' · ' + pc(d.at ? d.v / d.at : null); d.c = d.at ? d.v / d.at : 0; });
    barras($('r-dia'), r.porDia, 1, (d) => fim(d.dia).slice(0, 5), (d) => d.c, true);
    desenharHeat($('r-heat'), r.heat || []); desenharProc(r.procurados || []);
    const mh = Math.max(0, ...r.porHora.map((h) => h.at));
    r.porHora.forEach((h) => { h._txt = h.at + ' · ' + pc(h.at ? h.v / h.at : null); });
    barras($('r-hora'), r.porHora, mh, (h) => String(h.hora).padStart(2, '0') + 'h', (h) => h.at);
    const lp = r.pausas.map((p) => { const a = [p.nome + (r.lojas.length > 1 ? ' · ' + p.loja : ''), String(p.n), String(p.min), p.top || '—']; a._txtLast = true; return a; });
    tabela($('r-pau'), lp, 4);
    // raio-x: cada vendedora contra a média da equipe
    const rx = r.raiox || [], M = r.media || {};
    desenharAval(r.avaliacoes);
    $('r-rx-box').classList.toggle('hide', !rx.length);
    $('r-rx-t').textContent = r.soEu ? 'Seu raio-x' : 'Raio-x da equipe';
    const tb = $('r-rx'); tb.replaceChildren();
    const cel = (v, txt, med) => { const td = el('td', 'n', txt); if (v != null && med != null && med > 0) { const d = v / med - 1; if (Math.abs(d) >= 0.05) td.append(el('span', d > 0 ? 'up' : 'down', ' ' + (d > 0 ? '▲' : '▼'))); } return td; };
    rx.forEach((p) => { const tr = el('tr'); tr.append(el('td', '', nomeCurto(p.nome, rx) + (r.lojas.length > 1 && !r.soEu ? ' · ' + p.loja : '')), cel(p.valor, rs(p.valor), M.valor), el('td', 'n', String(p.vendas)), cel(p.ticket, rs(p.ticket), M.ticket), cel(p.pa, p.pa == null ? '—' : DEC1.format(p.pa), M.pa), cel(p.conv, pc(p.conv), M.conv)); tb.append(tr); });
    $('r-rx-n').textContent = 'Média da equipe: ticket ' + rs(M.ticket) + ' · PA ' + (M.pa == null ? '—' : DEC1.format(M.pa)) + ' · conversão ' + pc(M.conv) + '. ▲▼ = 5% ou mais acima/abaixo da média. Vendido inclui online; ticket e PA são da venda na loja.';
    // evolução diária contra a meta do dia
    const ev = r.evolucao || [];
    $('r-ev-box').classList.toggle('hide', !ev.length);
    const mx = Math.max(r.metaDia || 0, ...ev.map((d) => d.valor));
    const box = $('r-ev'); box.replaceChildren();
    ev.forEach((d) => { const ok = r.metaDia ? d.valor >= r.metaDia : true; const row = el('div', 'bar-r'); row.append(el('div', 't', d.dia.slice(8, 10) + '/' + d.dia.slice(5, 7))); const b = el('div', 'bar-b'); const i = el('i', ok ? 'ok' : ''); i.style.width = Math.max(2, d.valor / mx * 100) + '%'; b.append(i); if (r.metaDia) { const m = el('i'); m.style.cssText = 'left:' + (r.metaDia / mx * 100) + '%;width:2px;background:#1f1e1d;border-radius:0'; b.append(m); } row.append(b, el('div', 'n', rs(d.valor))); box.append(row); });
    const acima = r.metaDia ? ev.filter((d) => d.valor >= r.metaDia).length : null;
    const D = r.descontos;
    $('r-ds-box').classList.toggle('hide', !D);
    if (D) {
      const td = $('r-ds'); td.replaceChildren();
      D.lojas.forEach((x) => { const tr = el('tr'); [x.loja, rs(x.vendido), rs(x.desconto), pc(x.pct), pc(x.margem)].forEach((v, i) => tr.append(el('td', i ? 'n' : '', v))); td.append(tr); });
      $('r-ds-n').textContent = 'Desconto médio: ' + pc(D.media) + ' sobre o preço cheio. Margem = (vendido − custo) ÷ vendido. Arquivo "Vendas por Loja" de ' + (D.de || '').split('-').reverse().join('/') + ' a ' + (D.ate || '').split('-').reverse().join('/') + '.';
    }
    const cb = (r.raiox || []).filter((p) => p.bonus > 0).sort((a, b) => b.bonus - a.bonus);
    $('r-cb-box').classList.toggle('hide', !cb.length);
    $('r-cb-t').textContent = r.soEu ? 'Seu cashback usado' : 'Cashback usado por vendedora';
    const tc = $('r-cb'); tc.replaceChildren();
    cb.forEach((p) => { const tr = el('tr'); [nomeCurto(p.nome, cb) + (r.lojas.length > 1 && !r.soEu ? ' · ' + p.loja : ''), rs(p.valor), rs(p.bonus), pc(p.pctBonus)].forEach((v, i) => tr.append(el('td', i ? 'n' : '', v))); tc.append(tr); });
    $('r-ev-n').textContent = r.metaDia ? 'Meta do dia: ' + rs(r.metaDia) + ' (linha preta). ' + acima + ' de ' + ev.length + ' dias acima da meta (verde).' : 'Vendas por dia (loja + online).';
  });
}
const BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2, maximumFractionDigits: 2 });
const rs = (x) => (x == null ? '—' : BRL.format(x));
function sitCls(s) { s = String(s || '').toUpperCase(); return /BATIDA|NO RITMO/.test(s) ? 'sit ok' : /ALTO|ABAIXO|DESLIG|NÃO BATEU/.test(s) ? 'sit bad' : 'sit'; }
function cartaoMeta(c, titulo) {
  const k = el('div', 'card meta-card'); k.style.marginTop = '12px';
  k.append(el('div', 'sub', titulo));
  { const b = el('div', 'big', rs(c.venda != null ? c.venda : c.vendido)); b.append(el('small', '', ' de ' + rs(c.meta))); k.append(b); }
  const pr = el('div', 'prog'); const i = el('i', c.pct >= 1 ? 'ok' : ''); i.style.width = Math.min(100, (c.pct || 0) * 100) + '%'; pr.append(i); k.append(pr);
  const l2 = el('div', 'linha2'); l2.append(el('span', '', pc(c.pct) + ' da meta'), el('span', '', c.falta > 0 ? 'faltam ' + rs(c.falta) : 'meta batida 🎉')); k.append(l2);
  const rt = c.restam != null ? c.restam : cartaoMeta.restam;
  if (c.falta > 0 && rt > 0 && !cartaoMeta.encerrado) { const d = el('div', '', rt === 1 ? 'Último dia de trabalho: faltam ' + rs(c.porDia) + ' hoje' : 'Objetivo de hoje: ' + rs(c.porDia) + ' (' + rt + ' dias de trabalho restantes)'); d.style.marginTop = '10px'; d.style.fontWeight = '600'; k.append(d); }
  else if (c.falta > 0 && !cartaoMeta.encerrado && rt === 0 && cartaoMeta.restam > 0) { const d = el('div', 'sub', 'Sem dias de trabalho restantes no calendário'); d.style.marginTop = '8px'; k.append(d); }
  else if (c.falta > 0 && cartaoMeta.encerrado) { const d = el('div', 'sub', 'Período encerrado'); d.style.marginTop = '8px'; k.append(d); }
  if (c.metaDesafio) {
    const bx = el('div'); bx.style.cssText = 'margin-top:12px;padding-top:10px;border-top:1px dashed rgba(0,0,0,.15)';
    const ok = c.pctDesafio >= 1; bx.append(el('div', 'sub', '🔥 Meta desafio: ' + rs(c.metaDesafio)));
    const p2 = el('div', 'prog'); const i2 = el('i', ok ? 'ok' : ''); i2.style.width = Math.min(100, (c.pctDesafio || 0) * 100) + '%'; i2.style.background = ok ? '' : '#f97316'; p2.append(i2); bx.append(p2);
    const l3 = el('div', 'linha2'); l3.append(el('span', '', pc(c.pctDesafio) + ' do desafio'), el('span', '', ok ? 'Meta desafio batida! 🔥' : 'faltam ' + rs(c.faltaDesafio))); bx.append(l3); k.append(bx);
  }
  return k;
}
function fraseMeta(c, restam) {
  const n = primeiroNome(c.nome);
  if (c.pct >= 1 && c.metaDesafio && c.pctDesafio >= 1) return 'Meta desafio batida, ' + n + '! 🔥🏆 Você é referência!';
  if (c.pct >= 1 && c.metaDesafio) return 'Meta batida, ' + n + '! 🏆 Agora faltam ' + rs(c.faltaDesafio) + ' para a meta desafio 🔥';
  if (c.pct >= 1) return 'Meta batida, ' + n + '! 🏆 Agora é rumo à meta desafio.';
  const vendas = c.tkm ? Math.ceil(c.porDia / c.tkm) : null;
  const quanto = vendas ? 'cerca de ' + vendas + (vendas === 1 ? ' venda' : ' vendas') + ' no seu ticket médio' : rs(c.porDia);
  if (vendas && vendas > 10) return 'Bora, ' + n + '! Cada venda conta: hoje o foco é aumentar o PA, oferecendo a peça que completa o look. Uma cliente de cada vez 💪';
  if (c.pct >= 0.9) return 'Falta pouco, ' + n + '! ' + 'Hoje são ' + quanto + '. Você consegue! 💪';
  return 'Bora virar o jogo, ' + n + '! ' + 'Hoje são ' + quanto + '. Uma cliente de cada vez 💪';
}
function cartaoOnline(c, titulo) {
  const k = el('div', 'card meta-card onl'); k.style.marginTop = '8px';
  const on = c.online || 0, mt = c.metaOnline;
  k.append(el('div', 'onl-t', titulo));
  if (!mt) return document.createDocumentFragment();
  { const b = el('div', 'big', rs(on)); b.append(el('small', '', ' de ' + rs(mt))); k.append(b); }
  const pr = el('div', 'prog'); const i = el('i', on >= mt ? 'ok' : ''); i.style.width = Math.min(100, on / mt * 100) + '%'; pr.append(i); k.append(pr);
  const l2 = el('div', 'linha2'); l2.append(el('span', '', pc(on / mt) + ' da meta online'), el('span', '', on < mt ? 'faltam ' + rs(mt - on) : 'meta online batida 🎉')); k.append(l2);
  const rt = c.restam != null ? c.restam : cartaoMeta.restam;
  if (on < mt && rt > 0 && !cartaoMeta.encerrado) { const d = el('div', '', 'Online hoje: ' + rs(c.porDiaOnline != null && c.porDiaOnline > 0 ? c.porDiaOnline : (mt - on) / rt)); d.style.marginTop = '8px'; d.style.fontWeight = '600'; k.append(d); }
  return k;
}
function perArgs(p) { const v = $(p + '-per').value; return v === 'custom' ? [v, $(p + '-de').value, $(p + '-ate').value] : [v, '', '']; }
function prepPer(p, fn) {
  const hoje = new Date(), iso = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  $(p + '-de').value = iso(new Date(hoje.getFullYear(), hoje.getMonth(), 1)); $(p + '-ate').value = iso(hoje);
  $(p + '-per').addEventListener('change', () => { const c = $(p + '-per').value === 'custom'; $(p + '-datas').classList.toggle('hide', !c); if (!c) fn(); });
  $(p + '-ok').addEventListener('click', fn);
}
function textoPeriodo(r) {
  if (r.futuro) return r.titulo + ' · ainda não começou';
  if (r.encerrado) return r.titulo + ' · período encerrado';
  return r.titulo + ' · ' + (r.restam === 1 ? 'último dia' : 'faltam ' + r.restam + ' dias (contando hoje)');
}
function avisoSemMeta(box, r) { if (r.semMeta && r.semMeta.length) box.append(el('div', 'aviso-meta', chefe() ? '⚠️ Sem meta cadastrada: ' + r.semMeta.join(', ') + '. Cadastre em Gestão › Metas.' : '⚠️ A meta deste período ainda não foi cadastrada pela gerente.')); }
// painel em cards da consultora (mesmo modelo do Início da gerência)
function cardsVendedora(box, u, r) {
  const g = el('div', 'dash'); box.append(g);
  const card = (cls, dt, dt2, fn) => { const c = el('div', 'dc ' + (cls || '')), t = el('div', 'dt'); const s1 = el('span', '', dt), q = ajudaQ(dt); if (q) s1.append(q); t.append(s1, el('span', '', dt2 || 'ver ›')); c.append(t); if (fn) c.addEventListener('click', fn); g.append(c); return c; };
  const k = nivelCor(u.fechaPct, u.pct), restam = u.restam != null ? u.restam : r.restam;
  // meta
  const h = card('full', '🎯 Sua meta', 'detalhar ›', () => abrirDet('Sua meta', (b) => { const d = $('m-eu-det'); if (d) [...d.children].forEach((n) => b.append(n.cloneNode(true))); }));
  const hr = el('div', 'hero'), tx = el('div', 'tx'); tx.append(el('div', 'big', rs(u.venda)), el('div', 'sm', u.meta ? 'de ' + rs(u.meta) + (u.falta > 0 ? ' · faltam ' + rs(u.falta) : ' · meta batida! 🏆') : u.folgaPer ? '🌴 folga neste período · sem meta' : 'sem meta cadastrada'));
  if (u.falta > 0 && u.porDia && !r.encerrado) tx.append(el('span', 'pill n', '🎯 hoje: ' + rs(u.porDia) + (restam ? ' · ' + restam + ' dias' : '')));
  if (u.fechaPct != null && !r.encerrado) tx.append(el('div', 'sm', (u.fechaPct >= 1 ? '🚀 ' : '') + 'no seu ritmo, fecha em ' + pc(u.fechaPct)));
  hr.append(ring(u.pct, 92, COR[k]), tx); h.append(hr);
  // fila
  const f = u.fila || {}; { const c = card('', '👥 Fila', '', () => abrirDet('Sua fila', (b) => { const cc = el('div', 'card'); cc.append(el('b', '', 'Do atendimento à venda')); const fu = el('div', 'funil'), a = el('div', '', (f.at || 0) + ' atendimentos'), v = el('div', '', (f.v || 0) + ' vendas · ' + pc(f.conv)); a.style.cssText = 'background:#8c7bb0;width:100%'; v.style.cssText = 'background:#1e7a46;width:' + Math.max(25, (f.conv || 0) * 100) + '%'; fu.append(a, v); cc.append(fu, el('div', 'sm', 'Cada atendimento vale em média ' + rs(f.porAt) + ' em venda.')); b.append(cc); }));
    c.append(el('div', 'big', pc(f.conv)), el('div', 'sm', 'conversão · ' + (f.at || 0) + ' atend.'));
    const fu = el('div', 'funil'), a = el('div', '', (f.v || 0) + ' vendas'); a.style.cssText = 'background:#1e7a46;width:' + Math.max(40, Math.min(100, (f.conv || 0) * 100)) + '%'; fu.append(a); c.append(fu); }
  // ticket e PA
  { const c = card('', '🛒 Cada venda', '', () => abrirDet('Seus números', (b) => { const n = $('m-eu-kpis'); if (n) b.append(n.cloneNode(true)); }));
    c.append(el('div', 'big', u.tkm == null ? '—' : rsK(u.tkm)), el('div', 'sm', 'ticket médio'), el('div', 'big', u.pa == null ? '—' : DEC1.format(u.pa)), el('div', 'sm', 'peças por venda')); c.lastChild.previousSibling.style.fontSize = '20px'; }
  // online
  if (u.metaOnline || u.online) { const c = card('', '🛍️ Online', ' ', null); const lj = el('div', 'lj'), t = el('div'); t.append(el('div', 'nm', rsK(u.online || 0)), el('div', 'sm', u.metaOnline ? 'de ' + rsK(u.metaOnline) : 'vendido online')); lj.append(ring(u.metaOnline ? (u.online || 0) / u.metaOnline : 0, 54, COR[u.metaOnline && u.online >= u.metaOnline ? 'g' : 'n']), t); c.append(lj); c.style.cursor = 'default'; }
  // loja
  const l = (r.lojas || [])[0]; if (l && l.meta) { const kl = nivelCor(l.fechaPct, l.pct), c = card('', '🏬 ' + l.loja, 'ver ›', () => abrirDet(l.loja, (b) => { b.append(cartaoMeta(l, l.loja + ' · loja')); if (l.metaOnline) b.append(cartaoOnline(l, '🛍️ ' + l.loja + ' · online')); b.append(el('div', 'motiva', 'A loja é um time: cada venda sua ajuda todo mundo a chegar lá 💜')); }));
    const lj = el('div', 'lj'), t = el('div'); t.append(el('div', 'nm', rsK(l.vendido)), el('div', 'sm', 'de ' + rsK(l.meta))); lj.append(ring(l.pct, 54, COR[kl]), t); c.append(lj); }
  // avaliações das clientes (só as dela)
  cardAvaliacoes(g);
}
function carregarMetas() {
  carregarDesafios(); carregarMedalhas();
  $('m-tit').textContent = 'Carregando…';
  const pf = chefe() ? 'i' : 'm';
  rodar('metas', [S.token, $(pf + '-loja').value].concat(perArgs(pf)), (r) => {
    cartaoMeta.restam = r.restam; cartaoMeta.encerrado = r.encerrado;
    $('m-tit').textContent = textoPeriodo(r); setTimeout(() => infoVendasUI('m-tit'), 50);
    const eu = $('m-eu'); eu.replaceChildren(); if (!chefe()) avisoSemMeta(eu, r);
    const minha = r.consultoras.find((c) => c.eu);
    if (minha) {
      if (chefe()) { eu.append(cartaoMeta(minha, 'Sua meta')); return fimMetas(r); }
      cardsVendedora(eu, minha, r); if (minha.metaOnline) eu.append(cartaoOnline(minha, '🛍️ MINHA META ONLINE'));
      const det = el('div', 'hide'); det.id = 'm-eu-det'; eu.append(det);
      det.append(cartaoMeta(minha, 'Sua meta'));
      det.append(el('div', 'motiva', r.encerrado ? (minha.pct >= 1 ? 'Meta batida no período, ' + primeiroNome(minha.nome) + '! 🏆' : 'Período encerrado com ' + pc(minha.pct) + ' da meta. Bora com tudo no próximo! 💪') : fraseMeta(minha, minha.restam != null ? minha.restam : r.restam)));
      const k = el('div', 'kpis6'); k.style.marginTop = '8px';
      const kp = (v, l) => { const d = el('div', 'kpi'); d.append(el('div', 'v', v), el('div', 'l', l)); return d; };
      const u = minha;
      k.append(kp(u.tkm == null ? '—' : rs(u.tkm), 'ticket médio'), kp(u.pa == null ? '—' : DEC1.format(u.pa), 'peças por venda'), kp(rs(u.online), 'vendido online'),
        kp(String(minha.fila.at), 'atendimentos na fila'), kp(pc(minha.fila.conv), 'conversão na fila'), kp(rs(minha.fila.porAt), 'R$ por atendimento'));
      k.id = 'm-eu-kpis'; det.append(k);
    } else if (!chefe()) { cardsVendedora(eu, { nome: S.nome, venda: 0, meta: null, pct: 0, falta: 0, fila: { at: 0, v: 0, conv: null } }, r); eu.append(el('div', 'sub', 'Ainda sem vendas importadas ou meta sua neste período — os cards enchem assim que a gerente importar as vendas do USE e cadastrar as metas.')); }
    else if (r.soEu) eu.append(el('div', 'vazio', 'Sem vendas ou meta suas neste período. Se achar que está errado, fale com a gerente para conferir o seu nome no cadastro.'));
    fimMetas(r);
  });
}
function fimMetas(r) {
    $('m-lojas-box').classList.toggle('hide', r.soEu || !r.lojas.length || !chefe());
    const ml = $('m-lojas'); ml.replaceChildren(); r.lojas.forEach((l) => { if (!chefe()) ml.append(cartaoMeta(l, l.loja + ' · loja')); if (l.metaOnline) ml.append(cartaoOnline(l, '🛍️ ' + l.loja + ' · online')); });
    if (chefe() && !ml.childElementCount) $('m-lojas-box').classList.add('hide');
    $('m-nota').classList.toggle('hide', chefe());
    $('m-equipe-box').classList.toggle('hide', r.soEu);
    const tb = $('m-equipe'); tb.replaceChildren();
    if (!r.consultoras.length) { const tr = el('tr'); const td = el('td', 'vazio', 'Sem consultoras no painel.'); td.colSpan = 8; tr.append(td); tb.append(tr); }
    r.consultoras.forEach((c) => {
      const tr = el('tr'), tn = el('td', 'nm-link', c.nome + (r.lojas.length > 1 ? ' · ' + c.loja : '')); if (chefe()) { tn.title = 'Ver resultado individual'; tn.addEventListener('click', () => abrirPessoa_(c, r.periodo)); } tr.append(tn, el('td', 'n', rs(c.venda)), el('td', 'n', pc(c.pct)), el('td', 'n', c.falta > 0 ? rs(c.porDia) : '—'), el('td', 'n', rs(c.online)), el('td', 'n', pc(c.pctOnline)), el('td', 'n', rs(c.fila.porAt)));
      const td = el('td'); td.append(el('span', sitCls(c.situacao), c.situacao || '—')); tr.append(td); tb.append(tr);
    });
    $('m-nota-t').textContent = 'Vendas: vendas do USE que já entraram no app (até o último dia com vendas). Meta por dia: conta só os dias de trabalho de cada consultora (escala, folgas e feriados). Em período personalizado a meta é proporcional aos dias. R$ por atendimento = venda ÷ atendimentos na fila.';
}
const DSEM = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'];
function desenharHeat(box, heat) {
  box.replaceChildren();
  if (!heat.length) { box.append(el('div', 'vazio', 'Sem atendimentos registrados na fila no período.')); return; }
  const hs = heat.map((x) => x.h), h0 = Math.min(...hs), h1 = Math.max(...hs), mx = Math.max(...heat.map((x) => x.at)), m = {};
  heat.forEach((x) => { m[x.wd + '|' + x.h] = x; });
  const t = el('table'), hd = el('tr'); hd.append(el('th', '', ''));
  for (let h = h0; h <= h1; h++) hd.append(el('th', '', String(h)));
  t.append(hd);
  for (let d = 0; d < 7; d++) {
    const tr = el('tr'); tr.append(el('th', '', DSEM[d]));
    for (let h = h0; h <= h1; h++) {
      const x = m[d + '|' + h], c = el('td', 'c', x ? String(x.at) : '');
      const a = x ? 0.12 + 0.88 * x.at / mx : 0; c.style.background = x ? 'rgba(91,74,122,' + a.toFixed(2) + ')' : '#f3f1ec'; c.style.color = a > 0.55 ? '#fff' : 'var(--fg)';
      if (x) c.title = DSEM[d] + ' ' + h + 'h: ' + x.at + ' atendimentos · conversão ' + pc(x.v / x.at);
      tr.append(c);
    }
    t.append(tr);
  }
  box.append(t);
}
function desenharProc(lst) {
  $('r-proc-box').classList.toggle('hide', !lst.length);
  const b = $('r-proc'); b.replaceChildren();
  lst.forEach((p) => { const d = el('div', 'pess'), a = el('div'); a.append(el('b', '', p.produto), el('span', '', p.motivo + (p.quem > 1 ? ' · ' + p.quem + ' consultoras' : ''))); const n = el('div', 'n'); n.append(el('b', '', String(p.n)), el('span', '', p.n === 1 ? 'vez' : 'vezes')); d.append(a, n); b.append(d); });
}
const ACAO_PERDA = { 'Só olhando': 'Muitas perdas por "só olhando": hoje, convidem toda cliente para provar uma novidade.', 'Voltará depois': 'Muitas clientes "voltam depois": peguem o WhatsApp e lancem o retorno no +Q1.', 'Achou caro': 'Perdas por preço: trabalhem o valor da peça, o parcelamento e o cashback.', 'Não gostou do modelo': 'Perdas por modelo: levem duas opções diferentes ao provador.', 'Não tinha o tamanho/cor': 'Faltou tamanho/cor: confiram a reposição', 'Produto em falta': 'Faltou produto: confiram a reposição' };
function desenharResumo(r) {
  const R = r.rede, box = $('i-res'); box.replaceChildren();
  if (!R.meta && !R.vendido) return;
  const p = el('div', 'resumo'), txt = [];
  txt.push(r.titulo.replace(/ \(.*/, '') + (r.multi ? ' na rede' : '') + ': ' + rs(R.vendido) + ' vendidos de ' + rs(R.meta) + ' (' + pc(R.pct) + ').');
  if (!r.encerrado && R.fecha != null) txt.push('No ritmo atual, fecha em ' + rs(R.fecha) + ' (' + pc(R.fechaPct) + ').');
  if (R.comp) txt.push('Comparado ao mesmo período do mês passado (dias 1 a ' + R.comp.dias + '): ' + (R.comp.var >= 0 ? '+' : '−') + PCT.format(Math.abs(R.comp.var)) + (R.comp.var >= 0 ? ' 📈.' : ' 📉.'));
  if (!r.encerrado && R.meta > R.vendido && R.porDia) txt.push('Objetivo de hoje: ' + rs(R.porDia) + (R.restam ? ' (faltam ' + R.restam + ' dias; dias de mais movimento pesam mais)' : '') + '.');
  if (r.encerrado) txt.push(R.pct >= 1 ? 'Meta batida! 🏆' : 'Faltaram ' + rs(Math.max(0, R.meta - R.vendido)) + '.');
  if (R.at) txt.push('Na fila: ' + R.at + ' atendimentos, conversão de ' + pc(R.conv) + (r.perdasMotivos.length ? '; o que mais faz perder venda é "' + r.perdasMotivos[0].motivo + '"' : '') + '.');
  p.append(el('div', '', txt.join(' ')));
  const ac = [];
  if (r.precisam.length && !r.encerrado) ac.push('Converse hoje com ' + r.precisam.slice(0, 2).map((c) => primeiroNome(c.nome)).join(' e ') + ' (a conversa sugerida está em "Quem precisa de você").');
  if (r.perdasMotivos.length) { let a = ACAO_PERDA[r.perdasMotivos[0].motivo]; if (a && /reposição/.test(a)) a += r.procurados && r.procurados.length ? ': as clientes procuraram ' + r.procurados.slice(0, 3).map((x) => x.produto).join(', ') + '.' : '.'; if (a) ac.push(a); }
  if (R.pctFila != null && R.pctFila < 0.7) ac.push('Só ' + pc(R.pctFila) + ' das vendas do caixa passaram pela fila: reforce que toda cliente atendida entra na fila.');
  if (r.picos && r.picos.length) ac.push('Horários de pico: ' + r.picos.map((x) => DSEM[x.wd] + ' ' + x.h + 'h').join(', ') + '. Garanta equipe completa nesses horários.');
  if (ac.length && !r.encerrado) { p.append(el('div', 'sub', '✅ Ações sugeridas para hoje')); const ul = el('ul', 'acoes-h'); ac.slice(0, 4).forEach((t) => ul.append(el('li', '', t))); p.append(ul); }
  box.append(p);
}
const estr = (m) => '★★★★★'.slice(0, Math.round(m)) + '☆☆☆☆☆'.slice(0, 5 - Math.round(m));
function desenharAval(a) {
  const box = $('r-av-box'); $('r-av-qr').classList.toggle('hide', !chefe());
  box.classList.toggle('hide', !a || (!a.n && !chefe()));
  if (!a) return; const b = $('r-av'); b.replaceChildren();
  b.append(el('div', 'nota', '🔒 Avaliações anônimas: o app não guarda nome nem telefone de quem avaliou.'));
  $('r-av-n').textContent = a.n ? DEC1.format(a.media) + ' ★ · ' + a.n + (a.n === 1 ? ' avaliação' : ' avaliações') : '';
  if (!a.n && !(a.lojas || []).length) { b.append(el('div', 'vazio', chefe() ? 'Nenhuma avaliação ainda. Coloque o QR code no balcão para as clientes avaliarem o atendimento.' : 'Nenhuma avaliação sua neste período.')); return; }
  (a.lojas || []).forEach((l) => { const d = el('div', 'pess'), x = el('div'); x.append(el('b', '', '🏬 Loja ' + l.loja), el('span', '', l.n + (l.n === 1 ? ' avaliação' : ' avaliações') + ' do ambiente')); const n = el('div', 'n'); n.append(el('b', 'estrelas', estr(l.media)), el('span', '', DEC1.format(l.media))); d.append(x, n); b.append(d); });
  a.porConsultora.forEach((c) => { const d = el('div', 'pess'), x = el('div'); x.append(el('b', '', c.nome), el('span', '', c.n + (c.n === 1 ? ' avaliação' : ' avaliações'))); const n = el('div', 'n'); n.append(el('b', 'estrelas', estr(c.media)), el('span', '', DEC1.format(c.media))); d.append(x, n); b.append(d); });
  if ((a.barradas || []).length) { const d = el('details', 'nota'); d.append(el('summary', '', '⚠️ ' + a.barradas.reduce((s, x) => s + x.n, 0) + ' avaliação(ões) não conferida(s) — fora da média e das medalhas')); d.append(el('div', 'sub', 'Avaliação de consultora sem atendimento dela na fila nas 2 horas anteriores, ou mais avaliações do que atendimentos no dia. Pode ser autoavaliação.')); a.barradas.forEach((x) => d.append(el('div', '', x.nome + ': ' + x.n))); b.append(d); }
  a.comentarios.forEach((c) => { const d = el('div', 'coment', '“' + c.texto + '”'); d.append(el('span', '', (c.nota ? estr(c.nota) + ' · ' + (c.nome || 'sem consultora') : '') + (c.notaLoja ? (c.nota ? ' · ' : '') + 'loja ' + estr(c.notaLoja) : '') + ' · ' + c.quando)); b.append(d); });
}
$('r-av-qr').addEventListener('click', () => {
  const lj = $('f-loja').value === 'TODAS' ? S.lojas[0] : $('f-loja').value;
  rodar('linkAvaliacao', [S.token, lj], (r) => {
    $('sh-t').textContent = 'QR code · ' + r.loja; $('sh-s').textContent = 'Imprima e deixe no balcão ou no provador. A cliente aponta a câmera, escolhe quem atendeu e dá as estrelas.';
    const o = $('sh-o'); o.replaceChildren();
    const img = el('img', 'qr'); img.alt = 'QR code'; img.src = 'https://api.qrserver.com/v1/create-qr-code/?size=480x480&margin=10&data=' + encodeURIComponent(r.url); o.append(img);
    const lk = el('input'); lk.value = r.url; lk.readOnly = true; o.append(lk);
    const cp = el('button', 'btn big', 'Copiar link'); cp.addEventListener('click', () => { try { navigator.clipboard.writeText(r.url).then(() => toast('Link copiado'), () => { lk.select(); toast('Segure o link para copiar.'); }); } catch (e) { lk.select(); } }); o.append(cp);
    const im = el('button', 'btn pri big', 'Imprimir cartaz'); im.addEventListener('click', () => { const w = window.open('', '_blank'); if (!w) { toast('Permita pop-ups para imprimir.'); return; } w.document.write('<html><body style="font-family:Arial;text-align:center;padding:40px"><h1 style="font-family:Georgia;font-weight:normal">Como foi seu atendimento?</h1><p style="font-size:20px">Aponte a câmera do celular e avalie em 10 segundos 💜</p><img src="' + img.src + '" style="width:360px;height:360px"><p style="font-size:18px">Amorata ' + r.loja + '</p><script>setTimeout(function(){print()},800)<\/script></body></html>'); w.document.close(); }); o.append(im);
    const c = el('button', 'btn big', 'Fechar'); c.addEventListener('click', fechar); o.append(c);
    $('sheet').classList.remove('hide');
  });
});
function registrarConv(c, cb) {
  $('sh-t').textContent = 'Conversa com ' + primeiroNome(c.nome); $('sh-s').textContent = 'Anote o que foi combinado. Fica no histórico da consultora (só a gerência vê).';
  const o = $('sh-o'); o.replaceChildren();
  const tx = el('textarea'); tx.placeholder = 'Ex.: combinamos objetivo de 5 vendas hoje e convidar toda cliente para provar.'; tx.maxLength = 1000; tx.style.minHeight = '110px'; o.append(tx);
  const px = el('input'); px.type = 'date'; { const d7 = new Date(Date.now() + 7 * 864e5); px.value = d7.getFullYear() + '-' + String(d7.getMonth() + 1).padStart(2, '0') + '-' + String(d7.getDate()).padStart(2, '0'); } const pl = el('label', 'sub'); pl.style.cssText = 'display:block;margin:8px 0'; pl.append('Próxima conversa (o app te lembra nesse dia)', px); px.style.cssText = 'display:block;width:100%;margin-top:4px'; o.append(pl);
  const ok = el('button', 'btn pri big', 'Salvar conversa'); ok.addEventListener('click', () => { ok.disabled = true; rodar('registrarConversa', [S.token, c.loja, c.nome, tx.value, px.value], () => { fechar(); toast('Conversa registrada 📝'); if (cb) cb(); else carregarInicio(); }, () => { ok.disabled = false; }); }); o.append(ok);
  const hist = el('div'); o.append(hist);
  rodar('conversasDe', [S.token, c.loja, c.nome], (l) => { l.slice(0, 3).forEach((x) => { const d = el('div', 'coment', x.texto); d.append(el('span', '', x.quando + ' · ' + x.por)); hist.append(d); }); });
  const fc = el('button', 'btn big', 'Cancelar'); fc.addEventListener('click', fechar); o.append(fc);
  $('sheet').classList.remove('hide'); setTimeout(() => tx.focus(), 50);
}
function carregarRitmo() {
  if (!chefe()) return;
  google.script.run.withSuccessHandler((r) => {
    RIT = r; desenharCards();
    const box = $('i-ritmo'); box.replaceChildren(); $('i-ritmo-box').classList.toggle('hide', !r.lojas.length); $('i-ritmo-h').textContent = 'até ' + r.quando;
    const tx = { ok: 'no ritmo', atencao: 'atenção', atras: 'abaixo do normal', sem: 'pouco histórico' };
    r.lojas.forEach((l) => {
      const d = el('div', 'rt'), l1 = el('div', 'l1'); l1.append(el('b', '', l.loja), el('span', 'tag ' + l.status, tx[l.status])); d.append(l1);
      if (l.esperado != null && l.normal) { const br = el('div', 'bar2'), bi = el('i'), mk = el('b'); bi.style.width = Math.min(100, l.vendasHoje / l.normal * 100) + '%'; mk.style.left = Math.min(100, l.esperado / l.normal * 100) + '%'; br.append(bi, mk); d.append(br); }
      d.append(el('div', 'sub', l.vendasHoje + (l.vendasHoje === 1 ? ' venda' : ' vendas') + ' na fila até agora' + (l.esperado != null ? ' · o normal para ' + l.hora + 'h é ' + l.esperado + ' (dia todo: ' + l.normal + ')' : '')));
      if (l.estimativa != null && l.previsto) d.append(el('div', 'sub', 'Estimativa ' + rs(l.estimativa) + ' de ' + rs(l.previsto) + ' previstos até agora (meta do dia ' + rs(l.metaDia) + ')'));
      box.append(d);
    });
  }).withFailureHandler(() => {}).ritmoDia(S.token);
}
// ---------- painel em cards (Início de gerente e ADM) ----------
let INI = null, RIT = null;
const COR = { g: '#1e7a46', y: '#d08a00', r: '#b3261e', n: '#6e2349' };
const rsK = (v) => (v == null ? '—' : Math.abs(v) >= 10000 ? 'R$ ' + DEC1.format(v / 1000) + ' mil' : rs(v));
const nivelCor = (fecha, pct) => { const v = fecha != null ? fecha : pct; return v == null ? 'n' : v >= 1 ? 'g' : v >= 0.85 ? 'y' : 'r'; };
const NS = 'http://www.w3.org/2000/svg';
const sv = (tag, at) => { const e = document.createElementNS(NS, tag); Object.keys(at || {}).forEach((k) => e.setAttribute(k, at[k])); return e; };
function ring(pct, size, cor, txt) {
  const w = el('div', 'ring-w'), r = size / 2 - 7, c = 2 * Math.PI * r, s = sv('svg', { width: size, height: size, viewBox: '0 0 ' + size + ' ' + size });
  s.append(sv('circle', { cx: size / 2, cy: size / 2, r: r, fill: 'none', stroke: '#ece9e3', 'stroke-width': 9 }));
  const a = sv('circle', { cx: size / 2, cy: size / 2, r: r, fill: 'none', stroke: cor, 'stroke-width': 9, 'stroke-linecap': 'round', 'stroke-dasharray': c, 'stroke-dashoffset': c * (1 - Math.min(1, Math.max(0, pct || 0))), transform: 'rotate(-90 ' + size / 2 + ' ' + size / 2 + ')' });
  s.append(a); w.append(s, el('b', '', txt != null ? txt : pc(pct))); w.style.width = size + 'px'; w.style.height = size + 'px'; if (size < 70) w.lastChild.style.fontSize = '12px'; return w;
}
function barrasDia(dias, vals, metaDia, alt, comRotulo) {
  const n = vals.length; if (!n) return el('div', 'sm', 'O gráfico usa o relatório de vendas do USE, que ainda não foi importado para este período.');
  const W = Math.max(280, n * (comRotulo ? 18 : 9)), H = alt || 60, top = Math.max(1, ...vals, metaDia || 0) * 1.08, bw = W / n, s = sv('svg', { width: '100%', viewBox: '0 0 ' + W + ' ' + (H + (comRotulo ? 16 : 0)), preserveAspectRatio: 'none' });
  if (comRotulo) s.setAttribute('height', H + 16);
  vals.forEach((v, i) => { const h = v / top * H, ok = metaDia && v >= metaDia; s.append(sv('rect', { x: i * bw + bw * 0.15, y: H - h, width: bw * 0.7, height: Math.max(1, h), rx: Math.min(3, bw * 0.2), fill: ok ? '#1e7a46' : '#8c7bb0' })); if (comRotulo && (n <= 16 || i % 2 === 0)) { const t = sv('text', { x: i * bw + bw / 2, y: H + 12, 'text-anchor': 'middle', 'font-size': 9, fill: '#6b6862' }); t.textContent = dias[i].slice(8, 10); s.append(t); } });
  if (metaDia) { const y = H - metaDia / top * H; s.append(sv('line', { x1: 0, x2: W, y1: y, y2: y, stroke: '#d08a00', 'stroke-width': 1.5, 'stroke-dasharray': '4 3' })); }
  const w = el('div', 'chart'); w.append(s); return w;
}
function donut(itens, size) {
  const cores = ['#6e2349', '#e8738a', '#f2b01e', '#7fb3e6', '#1e7a46', '#b9b3a8'], tot = itens.reduce((a, x) => a + x.n, 0) || 1, r = size / 2 - 10, c = 2 * Math.PI * r, s = sv('svg', { width: size, height: size });
  let acc = 0; itens.forEach((x, i) => { const f = x.n / tot; s.append(sv('circle', { cx: size / 2, cy: size / 2, r: r, fill: 'none', stroke: cores[i % cores.length], 'stroke-width': 16, 'stroke-dasharray': (c * f) + ' ' + c, 'stroke-dashoffset': -c * acc, transform: 'rotate(-90 ' + size / 2 + ' ' + size / 2 + ')' })); acc += f; });
  const lg = el('div', 'legenda'); itens.forEach((x, i) => { const d = el('div'), q = el('i'); q.style.background = cores[i % cores.length]; d.append(q, document.createTextNode(x.motivo + ' · ' + pc(x.n / tot))); lg.append(d); });
  const w = el('div'); w.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;margin-top:6px'; const sw = el('div'); sw.append(s); w.append(sw, lg); return w;
}
function linhasPct(lista, max) {
  const b = el('div'); lista.slice(0, max || 99).forEach((x) => { const r = el('div', 'mini-r'), t = el('div', 'tr'), i = el('i'), k = x.cor || nivelCor(x.fechaPct, x.pct); i.style.width = Math.min(100, (x.pct || 0) * 100) + '%'; i.style.background = COR[k]; t.append(i); r.append(el('div', 'nm', x.rot), t, el('div', 'v', pc(x.pct))); b.append(r); }); return b;
}
// detalhe em tela cheia: move os blocos já desenhados para dentro e devolve ao fechar
// ---------- reposição: lista do que vendeu (por horário) para repor na arara; marca ✓ reposto / ✗ sem peça ----------
let RP = null;
let LISTA_REPO_ABERTA = false;
function abrirReposicao(desdeUlt, lojaIni) {
  const LS = (S && S.lojas) || [], lj = lojaIni && LS.indexOf(lojaIni) >= 0 ? lojaIni : LS.length > 1 && LS.indexOf('Sumaúma') >= 0 ? 'Sumaúma' : (LS.indexOf(loja) >= 0 ? loja : LS[0] || 'Sumaúma');
  abrirDet('🔄 Reposição', (b) => {
    const hoje = diaISO(0), fx = el('div'); fx.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;align-items:end';
    const sl = el('select'); (LS.length > 1 ? LS : [lj]).forEach((x) => sl.append(new Option(x, x))); sl.value = lj;
    const dt = el('input'); dt.type = 'date'; dt.value = hoje; const de = el('input'); de.type = 'time'; const ate = el('input'); ate.type = 'time';
    const lab = (t, i) => { const l = el('label', 'sub', t); l.style.cssText = 'display:flex;flex-direction:column;gap:2px;flex:1;min-width:90px'; l.append(i); return l; };
    if (LS.length > 1) fx.append(lab('Loja', sl)); // dia e horário: sempre hoje, tudo o que ainda não foi reposto (a escala da gerente define quem e quando)
    const ch = el('div'); ch.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;margin-top:8px';
    const chip = (t, f) => { const c = el('button', 'btn sm', t); c.addEventListener('click', () => { f(); carregar(); }); ch.append(c); };
    chip('⏱️ Desde a última reposição', () => { de.value = RP && RP.ultima ? RP.ultima.quando.slice(11, 16) : ''; ate.value = ''; });
    chip('🌅 Até 14h', () => { de.value = ''; ate.value = '14:00'; }); chip('🌇 14h às 18h', () => { de.value = '14:00'; ate.value = '18:00'; }); chip('🌙 Depois das 18h', () => { de.value = '18:00'; ate.value = ''; }); chip('📅 Dia todo', () => { de.value = ''; ate.value = ''; });
    const res = el('div'); res.style.marginTop = '10px'; b.append(fx, res);
    [sl, dt, de, ate].forEach((x) => x.addEventListener('change', carregar));
    dt.value = ''; function args() { return [S.token, sl.value, '', '', '']; }
    // marca na hora na tela (sem esperar o servidor); se der erro, volta como estava
    function marcar(chaves, st) {
      const nome = primeiroNome(S.nome || ''), ant = RP.lista.map((x) => [x.status, x.por, x.feito, x.sem]), set = new Set(chaves);
      RP.lista.forEach((x) => { if (x.linhas.some((k) => set.has(k))) { x.status = st; x.por = st ? nome : ''; x.feito = st === 'FEITO' ? x.qtd : 0; x.sem = st === 'SEM' ? x.qtd : 0; } });
      RP.pendentes = RP.lista.filter((x) => !x.status).reduce((a, x) => a + x.qtd, 0); if (st === 'FEITO') RP.ultima = { quando: RP.d + ' ' + new Date().toTimeString().slice(0, 5), nome: nome };
      try { navigator.vibrate && navigator.vibrate(30); } catch (e) {} desenhar();
      google.script.run.withSuccessHandler(() => {}).withFailureHandler((e) => { RP.lista.forEach((x, i) => { [x.status, x.por, x.feito, x.sem] = ant[i]; }); RP.pendentes = RP.lista.filter((x) => !x.status).reduce((a, x) => a + x.qtd, 0); desenhar(); toast('Não salvou: ' + ((e && e.message) || 'erro') + '. Tente de novo.'); }).reposicaoMarcar(S.token, sl.value, RP.d, chaves, st, '', '', true, st === 'SEM' ? RP.lista.filter((x) => x.linhas.some((k) => set.has(k))).map((x) => ({ nome: x.nome, ref: x.ref, cor: x.cor, tam: x.tam, saldo: x.saldo, qtd: x.qtd })) : null);
    }
    function carregar() { res.replaceChildren(el('div', 'sub', 'Buscando as vendas no USE…')); google.script.run.withSuccessHandler((r) => { RP = r; desenhar(); }).withFailureHandler((e) => res.replaceChildren(el('div', 'aviso-meta', '⚠️ ' + ((e && e.message) || 'erro')))).reposicao.apply(null, args()); }
    function desenhar() {
      const r = RP, scx = $('det'), stx = scx ? scx.scrollTop : 0; res.replaceChildren(); if (!r) return; requestAnimationFrame(() => { if (scx) scx.scrollTop = stx; });
      if (r.semApi) { res.append(el('div', 'aviso-meta', 'A reposição pelo app funciona nas lojas ligadas à API do USE' + (r.lojasApi && r.lojasApi.length ? ' (hoje: ' + r.lojasApi.join(', ') + ')' : '') + '. Nas outras, continue pelo relatório de Reabastecimento do USE.')); return; }
      const top = el('div', 'motiva'); top.append(el('b', '', r.pendentes ? '🔄 ' + r.pendentes + (r.pendentes === 1 ? ' peça para repor' : ' peças para repor') : (r.total ? '✅ Tudo reposto!' : 'Nenhuma venda nesse horário.')));
      top.append(el('div', 'sub', (r.de !== '00:00' || r.ate !== '23:59' ? 'Vendas das ' + r.de + ' às ' + (r.ate === '23:59' ? r.agora : r.ate) + ' · ' : '') + r.total + ' peça(s) na lista' + (r.semEstoque ? ' · ' + r.semEstoque + ' sem estoque (fora da lista)' : '') + (r.ultima ? ' · última reposição às ' + r.ultima.quando.slice(11, 16) + ' (' + r.ultima.nome + ')' : '')));
      res.append(top);
      if (r.chefe) {
        const DN = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'], sl0 = (r.cfg && r.cfg.slots) || [];
        const dz = el('details', 'card'); dz.style.marginTop = '8px'; dz.open = !sl0.length;
        dz.append(el('summary', '', '👤 Escala fixa da reposição' + (sl0.length ? ' · ' + sl0.length + (sl0.length === 1 ? ' horário' : ' horários') : ' · ninguém designado')));
        const lst = el('div'); let rows = sl0.map((x) => ({ dias: x.dias.slice(), hora: x.hora, usuario: x.usuario }));
        const pessoaSel = (v) => { const ps = el('select'); ps.append(new Option('— escolha —', '')); r.equipe.forEach((x) => ps.append(new Option(x.nome, x.usuario))); ps.value = v || ''; return ps; };
        const montarLst = () => { lst.replaceChildren(); rows.forEach((x, i) => {
          const c2 = el('div'); c2.style.cssText = 'border:1px solid var(--line);border-radius:12px;padding:8px;margin-top:8px';
          const top2 = el('div'); top2.style.cssText = 'display:flex;gap:6px;align-items:center'; const hr = el('input'); hr.type = 'time'; hr.value = x.hora; hr.style.cssText = 'width:110px;flex:none'; hr.addEventListener('change', () => { x.hora = hr.value; });
          const ps = pessoaSel(x.usuario); ps.style.flex = '1'; ps.addEventListener('change', () => { x.usuario = ps.value; }); const del = el('button', 'xb', '×'); del.title = 'Tirar'; del.addEventListener('click', () => { rows.splice(i, 1); montarLst(); });
          top2.append(hr, ps, del); const ds = el('div'); ds.style.cssText = 'display:flex;gap:4px;flex-wrap:wrap;margin-top:6px';
          DN.forEach((n, k) => { const b2 = el('button', 'btn sm' + (x.dias.indexOf(k) >= 0 ? ' pri' : ''), n); b2.addEventListener('click', () => { const j = x.dias.indexOf(k); if (j >= 0) x.dias.splice(j, 1); else x.dias.push(k); b2.classList.toggle('pri', j < 0); }); ds.append(b2); });
          c2.append(top2, ds); lst.append(c2); }); };
        montarLst();
        const add = el('button', 'btn sm', '+ Adicionar horário'); add.style.marginTop = '8px'; add.addEventListener('click', () => { rows.push({ dias: [1, 2, 3, 4, 5, 6], hora: '14:00', usuario: '' }); montarLst(); });
        const sv = el('button', 'btn pri', 'Salvar escala'); sv.addEventListener('click', () => {
          if (rows.some((x) => !x.usuario || !x.hora || !x.dias.length)) { toast('Em cada horário, escolha a funcionária, a hora e pelo menos um dia.'); return; }
          sv.disabled = true; google.script.run.withSuccessHandler((x) => { sv.disabled = false; RP.cfg = x.cfg; toast('Escala da reposição salva ✅'); desenhar(); }).withFailureHandler((e) => { sv.disabled = false; toast((e && e.message) || 'erro'); }).reposicaoDesignar(S.token, sl.value, rows, ''); });
        const ag = pessoaSel(''), agb = el('button', 'btn', '📤 Mandar a lista agora'); ag.style.cssText = 'flex:1;min-width:120px';
        agb.addEventListener('click', () => { if (!ag.value) { toast('Escolha para quem mandar.'); return; } agb.disabled = true; google.script.run.withSuccessHandler((x) => { agb.disabled = false; toast(x.enviado ? 'Lista enviada para ' + x.enviado.nome + ' (' + x.enviado.pendentes + ' peças) ✅' : 'Enviado'); }).withFailureHandler((e) => { agb.disabled = false; toast((e && e.message) || 'erro'); }).reposicaoDesignar(S.token, sl.value, null, ag.value); });
        const bx = el('div'); bx.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;margin-top:10px;align-items:center'; bx.append(sv);
        const bx2 = el('div'); bx2.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;margin-top:12px;align-items:center;border-top:1px solid var(--line);padding-top:10px'; bx2.append(ag, agb);
        dz.append(el('div', 'sub', 'Cada horário tem os dias da semana e quem repõe. Nesses dias e horários ela recebe sozinha, no celular, a lista do que vendeu desde a última reposição. Se ela estiver de folga, a lista vai para você.'), lst, add, bx, bx2);
        res.append(dz);
      }
      const pend = r.lista.filter((x) => !x.status);
      if (r.chefe && pend.length) { const be = el('button', 'btn', '➡️ Passar o que falta para a estoquista'); be.style.cssText = 'margin-top:8px;margin-right:6px'; be.addEventListener('click', () => { be.disabled = true; google.script.run.withSuccessHandler((q) => { be.disabled = false; toast('Lista enviada para ' + q.para + ' (' + q.pendentes + ' peças) ✅'); }).withFailureHandler((e) => { be.disabled = false; toast((e && e.message) || 'erro'); }).reposicaoRedirecionar(S.token, sl.value, ''); }); res.append(be); }
      // gerente/ADMIN: a lista fica com a responsável da escala (recebe no celular); aqui ela fica escondida, com opção de abrir se precisar
      let alvo = res; if (r.chefe && !desdeUlt && r.lista.length) { const dl = el('details', 'card'); dl.style.marginTop = '8px'; dl.open = !!LISTA_REPO_ABERTA; dl.addEventListener('toggle', () => { LISTA_REPO_ABERTA = dl.open; }); dl.append(el('summary', '', '📋 Ver a lista de peças (' + r.pendentes + ' pendentes)'), el('div', 'sub', 'A responsável da escala recebe esta lista no celular, no horário dela. Abra só se precisar acompanhar ou marcar por ela.')); res.append(dl); alvo = dl; }
      if (pend.length > 1) { const all = el('button', 'btn pri', '✓ Marcar todas como repostas (' + r.pendentes + ')'); all.style.marginTop = '8px'; all.addEventListener('click', async () => { if (await confirma_('Marcar as ' + r.pendentes + ' peças como repostas?')) marcar([].concat(...pend.map((x) => x.linhas)), 'FEITO'); }); alvo.append(all); }
      r.lista.forEach((x) => {
        const c = el('div', 'card'); c.style.cssText = 'margin-top:8px;padding:10px 12px;' + (x.status === 'FEITO' ? 'background:#eef7f0;border-left:4px solid #1e7a46;' : x.status === 'SEM' ? 'border-left:4px solid #c0392b;' : '');
        const h = el('div'); h.style.cssText = 'display:flex;justify-content:space-between;gap:8px;align-items:flex-start';
        const info = el('div'); info.append(el('b', '', x.nome), el('div', 'sub', (x.cor ? x.cor.split('-')[0] : '') + ' · tam ' + x.tam + ' · ref ' + x.ref), el('div', 'sub', (x.ontem ? '📅 ficou de ' + isoBR(x.ontem).slice(0, 5) + ' · vendida às ' : '🕘 vendida às ') + x.horas.join(', ')));
        const q = el('div'); q.style.cssText = 'text-align:right;white-space:nowrap'; q.append(el('div', 'big', '×' + x.qtd)); q.append(el('div', 'sub', x.saldo == null ? 'estoque —' : x.saldo > 0 ? 'estoque ' + x.saldo : '⚠️ estoque 0'));
        h.append(info, q); c.append(h);
        const ops = el('div'); ops.style.cssText = 'display:flex;gap:6px;margin-top:8px;flex-wrap:wrap';
        if (x.status) { const tg = el('b', '', (x.status === 'FEITO' ? '✅ Reposta' : '❌ Sem peça no estoque') + (x.por ? ' · ' + x.por : '')); tg.style.cssText = 'align-self:center;color:' + (x.status === 'FEITO' ? '#1e7a46' : '#c0392b'); ops.append(tg); const u2 = el('button', 'btn sm', 'Desfazer'); u2.addEventListener('click', () => marcar(x.linhas, '')); ops.append(u2); }
        else { const ok = el('button', 'btn rp-ok', '✓ Reposta'), no = el('button', 'btn rp-no', '✗ Sem peça'); ok.addEventListener('click', () => marcar(x.linhas, 'FEITO')); no.addEventListener('click', () => marcar(x.linhas, 'SEM')); ops.append(ok, no); }
        c.append(ops); alvo.append(c);
      });
    }
    let primeira = !!desdeUlt; const carregar0 = carregar;
    carregar();
  });
}
// ---------- entradas de mercadoria: lista do período, conferência com divergências e termo assinado ----------
function abrirEntradas(ref) {
  abrirDet('📦 Entradas de mercadoria', (b) => {
    const fx = el('div'); fx.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;align-items:end'; const sl = el('select'), res = el('div'); res.style.marginTop = '10px';
    const de = el('input'), ate = el('input'); de.type = ate.type = 'date';
    const lab = (t, i) => { const l = el('label', 'sub', t); l.style.cssText = 'display:flex;flex-direction:column;gap:2px;flex:1;min-width:120px'; l.append(i); return l; };
    const bConf = el('button', 'btn sm', '⏱️ Desde a última conferência'); bConf.addEventListener('click', () => { de.value = ''; ate.value = ''; refAt = ''; carregar(); });
    fx.append(lab('De', de), lab('Até', ate)); const fx2 = el('div'); fx2.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;margin-top:6px'; fx2.append(bConf); b.append(fx, fx2, res);
    let refAt = ref || '', R = null, M = {}, modoConf = false, tSalvar = null;
    [de, ate].forEach((x) => x.addEventListener('change', () => { if (de.value && ate.value) { refAt = ''; carregar(); } }));
    sl.addEventListener('change', () => { de.value = ''; ate.value = ''; carregar(); });
    function carregar() { res.replaceChildren(el('div', 'sub', 'Buscando os lançamentos no USE…')); google.script.run.withSuccessHandler((r) => { R = r; M = r.rascunho || {}; desenhar(); }).withFailureHandler((e) => res.replaceChildren(el('div', 'aviso-meta', '⚠️ ' + ((e && e.message) || 'erro')))).entradasSemana(S.token, sl.value || '', refAt, de.value, ate.value); }
    const chave = (m, cor, t) => (m.k || m.ref || m.nome) + '|' + cor + '|' + t; // m.k separa modelos diferentes com a mesma referência
    const itens = () => { const o = []; R.modelos.forEach((m) => Object.keys(m.cores).forEach((cor) => Object.keys(m.cores[cor]).forEach((t) => o.push([chave(m, cor, t), m.cores[cor][t]])))); return o; };
    const salvarDepois = () => { clearTimeout(tSalvar); tSalvar = setTimeout(() => google.script.run.withFailureHandler(() => {}).confSalvar(S.token, R.loja, R.de, R.ate, M), 1500); };
    function desenhar() {
      const r = R; res.replaceChildren(); if (r.lojas.length > 1 && !sl.options.length) { r.lojas.forEach((l) => sl.append(new Option(l, l))); fx.prepend(lab('Loja', sl)); } sl.value = r.loja;
      if (!de.value) de.value = r.de; if (!ate.value) ate.value = r.ate;
      const top = el('div', 'motiva'); top.append(el('b', '', r.pecas ? '📦 ' + r.pecas + ' peças · ' + r.modelos.length + ' modelos · ' + r.notas.length + (r.notas.length === 1 ? ' nota' : ' notas') : 'Nenhum lançamento nesse período'));
      top.append(el('div', 'sub', r.loja + ' · ' + (r.primeiro ? 'lançamentos de ' + isoBR(r.primeiro).slice(0, 5) + ' a ' + isoBR(r.ultimo).slice(0, 5) : isoBR(r.de).slice(0, 5) + ' a ' + isoBR(r.ate).slice(0, 5)) + (r.modo === 'conf' ? (r.ultimaConf ? ' · desde a última conferência (' + isoBR(r.ultimaConf.ate).slice(0, 5) + ', ' + primeiroNome(r.ultimaConf.nome) + ')' : ' · últimos 14 dias (ainda sem conferência)') : '')));
      res.append(top);
      if (r.notas.length) { const dn = el('details', 'card'); dn.style.marginTop = '8px'; dn.append(el('summary', '', '🧾 Notas (' + r.notas.length + ')')); r.notas.forEach((n) => dn.append(el('div', 'sm', isoBR(n.data).slice(0, 5) + ' · ' + (n.transf ? '🔁 ' : '') + n.fornecedor + ' · nº ' + n.documento + ' · ' + n.pecas + ' peças'))); res.append(dn); }
      const its = itens(), feitos = its.filter(([k]) => M[k] && M[k].rec != null), div = feitos.filter(([k, q]) => +M[k].rec !== q);
      if (r.pecas && r.podeConferir) {
        const bx = el('div', 'card'); bx.style.cssText = 'margin-top:8px;padding:10px 12px';
        if (!modoConf) { const bc = el('button', 'btn pri big', feitos.length ? '🔎 Continuar a conferência (' + feitos.length + ' de ' + its.length + ')' : '🔎 Conferir mercadoria'); bc.style.width = '100%'; bc.addEventListener('click', () => { modoConf = true; desenhar(); }); bx.append(bc, el('div', 'sub', 'Confira peça por peça o que chegou. Onde a quantidade não bater, marque a divergência. No final você assina o termo de fidelidade no próprio app.')); }
        else { const pc = its.length ? feitos.length / its.length : 0; bx.append(el('b', '', '🔎 Conferência: ' + feitos.length + ' de ' + its.length + ' itens' + (div.length ? ' · ⚠️ ' + div.length + ' divergência(s)' : '')));
          const bar = el('div'); bar.style.cssText = 'height:8px;border-radius:4px;background:#f6ebf0;margin-top:6px;overflow:hidden'; const f1 = el('div'); f1.style.cssText = 'height:100%;background:#1e7a46;width:' + Math.round(pc * 100) + '%'; bar.append(f1); bx.append(bar, el('div', 'sub', 'Toque no tamanho: 1 toque = ✓ chegou certo · tocar de novo = informar a quantidade que chegou (divergência).'));
          const ops = el('div'); ops.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;margin-top:8px';
          const fin = el('button', 'btn pri', '✍️ Finalizar e assinar'); fin.disabled = feitos.length < its.length; fin.addEventListener('click', assinar);
          const sai = el('button', 'btn', 'Sair (fica salvo)'); sai.addEventListener('click', () => { modoConf = false; desenhar(); }); ops.append(fin, sai); bx.append(ops); }
        if (r.ultimaConf && r.ultimaConf.url && S.cargo === 'ADMIN') { const a = el('a', 'sub', '📄 Última conferência assinada (' + primeiroNome(r.ultimaConf.nome) + ', ' + r.ultimaConf.quando.slice(0, 10) + ')'); a.href = r.ultimaConf.url; a.target = '_blank'; a.style.display = 'block'; a.style.marginTop = '6px'; bx.append(a); }
        res.append(bx);
      }
      r.modelos.forEach((m) => { const c = el('div', 'card'); c.style.cssText = 'margin-top:8px;padding:10px 12px';
        const h = el('div'); h.style.cssText = 'display:flex;justify-content:space-between;gap:8px'; h.append(el('b', '', m.nome), el('b', '', m.pecas + ' pç')); c.append(h, el('div', 'sub', 'Ref. ' + m.ref + (m.preco ? ' · ' + rs(m.preco) : '')));
        Object.keys(m.cores).forEach((cor) => { const ln = el('div'); ln.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:4px'; ln.append(el('span', 'sm', cor));
          Object.keys(m.cores[cor]).forEach((t) => { const q = m.cores[cor][t], k = chave(m, cor, t), mk = M[k], ok = mk && mk.rec != null, dv = ok && +mk.rec !== q;
            const ch = el(modoConf ? 'button' : 'span', 'sm', t + ' · ' + q + (dv ? ' → ' + mk.rec : '') + (ok && !dv ? ' ✓' : '')); ch.style.cssText = 'padding:' + (modoConf ? '6px 10px' : '2px 8px') + ';border-radius:12px;border:0;font-weight:700;background:' + (dv ? '#fdecea;color:#a3271b' : ok ? '#e8f4ec;color:#1e5b38' : '#f6ebf0');
            if (modoConf) ch.addEventListener('click', async () => { if (!ok) M[k] = { rec: q }; else { const v = await pergunta_('Quantas peças de ' + m.nome + ' ' + cor + ' ' + t + ' chegaram? (lançado: ' + q + ')', String(mk.rec)); if (v === null) return; const n = parseInt(v, 10); if (isNaN(n) || n < 0) { toast('Digite um número.'); return; } const o = n !== q ? await pergunta_('Observação da divergência (opcional): ex. veio cor trocada, peça com defeito', mk.obs || '') : ''; M[k] = { rec: n, obs: o || '' }; } salvarDepois(); desenhar(); });
            ln.append(ch); });
          c.append(ln); });
        if (modoConf) { const all = el('button', 'btn sm', '✓ Modelo inteiro chegou certo'); all.style.marginTop = '6px'; all.addEventListener('click', () => { Object.keys(m.cores).forEach((cor) => Object.keys(m.cores[cor]).forEach((t) => { const k = chave(m, cor, t); if (!M[k] || M[k].rec == null) M[k] = { rec: m.cores[cor][t] }; })); salvarDepois(); desenhar(); }); c.append(all); }
        res.append(c); });
    }
    function assinar() {
      const its = itens(), div = its.filter(([k, q]) => +M[k].rec !== q);
      google.script.run.withSuccessHandler((termo) => abrirDet('✍️ Termo de fidelidade', (b2) => {
        const tl = its.reduce((a, x) => a + x[1], 0), tr = its.reduce((a, [k]) => a + +M[k].rec, 0);
        b2.append(el('div', 'motiva', R.loja + ' · lançado ' + tl + ' peças · recebido ' + tr + ' · ' + (div.length ? '⚠️ ' + div.length + ' divergência(s)' : '✅ sem divergência')));
        div.forEach(([k, q]) => { const p = k.split('|'); b2.append(el('div', 'sm', '• Ref. ' + p[0] + ' ' + p[1] + ' ' + p[2] + ': lançado ' + q + ', chegou ' + M[k].rec + (M[k].obs ? ' — ' + M[k].obs : ''))); });
        const tx = el('p', 'sm', termo.replace('{LOJA}', R.loja).replace('{DE}', isoBR(R.de)).replace('{ATE}', isoBR(R.ate))); tx.style.cssText = 'text-align:justify;background:#f7f6f3;padding:10px;border-radius:10px;margin-top:10px'; b2.append(tx);
        const nm = el('input'); nm.placeholder = 'Seu nome completo'; const cp = el('input'); cp.placeholder = 'Seu CPF'; cp.inputMode = 'numeric';
        const cv = el('canvas'); cv.width = 600; cv.height = 200; cv.style.cssText = 'width:100%;height:140px;border:1px dashed #8a7fa6;border-radius:12px;background:#fff;touch-action:none;margin-top:4px';
        const g = cv.getContext('2d'); g.lineWidth = 3; g.lineCap = 'round'; g.strokeStyle = '#1f1e1d'; let des = false, tracos = 0;
        const pt = (e) => { const r2 = cv.getBoundingClientRect(), t = e.touches ? e.touches[0] : e; return [(t.clientX - r2.left) * cv.width / r2.width, (t.clientY - r2.top) * cv.height / r2.height]; };
        const ini = (e) => { e.preventDefault(); des = true; const [x, y] = pt(e); g.beginPath(); g.moveTo(x, y); }, mov = (e) => { if (!des) return; e.preventDefault(); const [x, y] = pt(e); g.lineTo(x, y); g.stroke(); tracos++; }, fim = () => { des = false; };
        ['mousedown', 'touchstart'].forEach((ev) => cv.addEventListener(ev, ini, { passive: false })); ['mousemove', 'touchmove'].forEach((ev) => cv.addEventListener(ev, mov, { passive: false })); ['mouseup', 'mouseleave', 'touchend'].forEach((ev) => cv.addEventListener(ev, fim));
        const limpa = el('button', 'btn sm', 'Limpar assinatura'); limpa.addEventListener('click', () => { g.clearRect(0, 0, cv.width, cv.height); tracos = 0; });
        const ac = el('label', 'sm'); ac.style.cssText = 'display:flex;gap:8px;align-items:flex-start;margin-top:10px'; const ck = el('input'); ck.type = 'checkbox'; ck.style.width = 'auto'; ac.append(ck, document.createTextNode('Li e concordo com o termo acima e confirmo que as informações são verdadeiras.'));
        const ok = el('button', 'btn pri big', '✍️ Assinar'); ok.style.cssText = 'width:100%;margin-top:10px';
        ok.addEventListener('click', () => { if (!ck.checked) { toast('Marque que leu e concorda com o termo.'); return; } if (tracos < 15) { toast('Faça a sua assinatura no quadro.'); return; }
          ok.disabled = true; ok.textContent = 'Assinando…';
          google.script.run.withSuccessHandler((x) => { const ds = document.querySelectorAll('#det'); if (ds.length > 1) ds[ds.length - 1].remove(); modoConf = false; toast('Conferência assinada ✅'); res.prepend(el('div', 'motiva', '✅ Termo nº ' + x.id + ' assinado · recebido ' + x.recebido + ' de ' + x.lancado + ' peças' + (x.divergencias ? ' · ' + x.divergencias + ' divergência(s) — a gerência foi avisada' : ''))); carregar(); })
            .withFailureHandler((e) => { ok.disabled = false; ok.textContent = '✍️ Assinar'; toast((e && e.message) || 'erro'); }).confAssinar(S.token, R.loja, R.de, R.ate, M, nm.value, cp.value, cv.toDataURL('image/png'), navigator.userAgent); });
        const l2 = (t, i) => { const l = el('label', 'sub', t); l.style.cssText = 'display:block;margin-top:8px'; l.append(i); return l; };
        b2.append(l2('Nome completo', nm), l2('CPF', cp), l2('Assinatura (com o dedo)', cv), limpa, ac, ok);
      })).withFailureHandler((e) => toast((e && e.message) || 'erro')).confTermo(S.token);
    }
    carregar();
  });
}

// ---------- 🏷️ promoções (ADM) e peças com defeito (gerente envia com foto, ADM aprova) ----------
const PD = { r: null, aba: 'promo' };
const dmPd_ = (x) => x ? String(x).split('-').reverse().slice(0, 2).join('/') : '';
function abrirDescontos(foco) {
  abrirDet('🏷️ Promoções e defeitos', (b) => {
    b.append(el('div', 'sub', 'Carregando…'));
    rodar('pecasDesc', [S.token], (r) => { PD.r = r; if (foco && r.defeitos.some((x) => x.id === foco)) PD.aba = 'def'; desenharPd_(b, foco); }, () => { b.replaceChildren(el('div', 'sub', 'Não consegui carregar agora. Tente de novo.')); });
  });
}
function desenharPd_(b, foco) {
  const r = PD.r; b.replaceChildren();
  b.append(el('div', 'sub', 'Desconto só vale para peça em promoção ou com defeito aprovado. A auditoria confere cada venda com esta lista.'));
  const acoes = el('div'); acoes.style.cssText = 'display:grid;gap:8px';
  if (r.adm) { const nb = el('button', 'btn pri', '➕ Nova promoção'); nb.addEventListener('click', () => formPromo_(b)); acoes.append(nb); }
  if (r.podeEnviar) { const db = el('button', 'btn' + (r.adm ? '' : ' pri'), '🩹 Enviar peça com defeito'); db.addEventListener('click', () => formDefeito_(b)); acoes.append(db); }
  if (acoes.childNodes.length) b.append(acoes);
  const pend = r.defeitos.filter((x) => x.status === 'pendente').length;
  const sg = el('div', 'seg2'); sg.style.display = 'flex'; [['promo', '🏷️ Promoções (' + r.promos.filter((x) => x.status === 'ativa').length + ')'], ['def', '🩹 Defeitos' + (pend ? ' · ' + pend + ' p/ aprovar' : '')]].concat(r.adm || r.podeEnviar ? [['log', '📜 Dossiê']] : []).forEach(([k, t]) => { const x = el('button', 'btn' + (PD.aba === k ? ' pri' : ''), t); x.addEventListener('click', () => { PD.aba = k; desenharPd_(b); }); sg.append(x); }); b.append(sg);
  const lista = el('div'); lista.style.cssText = 'display:grid;gap:10px'; b.append(lista);
  if (PD.aba === 'log') { dossiePd_(lista); return; }
  if (PD.aba === 'promo') {
    if (r.promos.some((x) => x.status === 'ativa')) { const pp = el('button', 'btn', '📄 PDF das promoções para mandar no WhatsApp'); pp.style.width = '100%'; pp.addEventListener('click', () => gerarPdfPd_('promos', '', '', pp)); lista.append(pp); }
    if (!r.promos.length) lista.append(el('div', 'sub', 'Nenhuma promoção ativa agora.'));
    r.promos.forEach((x) => { const c = el('div', 'card'); c.style.margin = '0';
      const h = el('div'); h.style.cssText = 'display:flex;justify-content:space-between;gap:8px;align-items:flex-start'; h.append(el('b', '', (x.nome || 'Ref ' + x.ref) + (x.cor ? ' · ' + x.cor : '') + (x.tam ? ' · ' + x.tam : '')), el('b', '', 'até ' + x.desconto + '%')); c.append(h);
      c.append(el('div', 'sub', 'Ref ' + x.ref + ' · ' + (x.lojas === 'TODAS' ? 'todas as lojas' : x.lojas.replace(/,/g, ', ')) + ' · ' + (x.fim ? 'de ' + dmPd_(x.inicio) + ' até ' + dmPd_(x.fim) : 'desde ' + dmPd_(x.inicio) + ', sem data para acabar') + ' · ' + x.statusTxt));
      if (x.obs) c.append(el('div', 'sub', '📝 ' + x.obs));
      if (r.adm && x.status === 'ativa') { const e = el('button', 'btn', 'Encerrar promoção'); e.style.cssText = 'width:100%;margin-top:8px'; e.addEventListener('click', async () => { if (!await confirma_('Encerrar a promoção de ' + (x.nome || x.ref) + '? A partir de hoje o desconto nessa peça volta a ser conferido.')) return; rodar('pdEncerrar', [S.token, x.id], (rr) => { PD.r = rr; toast('Promoção encerrada'); desenharPd_(b); }); }); c.append(e); }
      lista.append(c); });
  } else {
    if (!r.defeitos.length) lista.append(el('div', 'sub', 'Nenhuma peça com defeito registrada.'));
    r.defeitos.slice().sort((a, z) => (a.status === 'pendente' ? 0 : 1) - (z.status === 'pendente' ? 0 : 1)).forEach((x) => { const c = el('div', 'card'); c.style.margin = '0'; if (x.id === foco) c.style.outline = '2px solid var(--accent)';
      const h = el('div'); h.style.cssText = 'display:flex;justify-content:space-between;gap:8px;align-items:flex-start'; h.append(el('b', '', (x.nome || 'Ref ' + x.ref) + (x.cor ? ' · ' + x.cor : '') + (x.tam ? ' · ' + x.tam : '')), el('span', 'sub', x.statusTxt + (x.status === 'aprovado' || x.status === 'vendido' ? ' ' + x.desconto + '%' : ''))); c.append(h);
      c.append(el('div', 'sub', 'Ref ' + x.ref + ' · ' + x.lojas + ' · enviada por ' + x.quem + ' em ' + x.quando + (x.venda ? ' · vendida na venda ' + x.venda : '')));
      if (x.foto) { const im = el('img'); im.src = x.foto; im.loading = 'lazy'; im.referrerPolicy = 'no-referrer'; im.alt = 'Foto do defeito'; im.style.cssText = 'width:100%;max-height:260px;object-fit:cover;border-radius:12px;margin-top:8px;cursor:zoom-in'; im.addEventListener('click', () => window.open(x.foto.replace(/sz=w\d+/, 'sz=w1600'), '_blank')); c.append(im); }
      c.append(el('div', '', '🩹 ' + x.defeito)); if (x.sugestao) c.append(el('div', 'sub', 'Desconto sugerido: ' + x.sugestao + '%')); if (x.obs) c.append(el('div', 'sub', '📝 ' + x.obs));
      if (r.adm && x.status === 'pendente') { const ln = el('div'); ln.style.cssText = 'display:flex;gap:8px;margin-top:10px;align-items:center'; const inp = el('input'); inp.type = 'number'; inp.inputMode = 'numeric'; inp.min = 1; inp.max = 90; inp.placeholder = '% desc.'; inp.value = x.sugestao || ''; inp.style.cssText = 'width:90px;flex:none';
        const ob = el('input'); ob.placeholder = 'Observação (opcional)'; ob.style.cssText = 'flex:1;min-width:0'; ln.append(inp, ob); c.append(ln);
        const bt = el('div'); bt.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px'; const ap = el('button', 'btn pri', '✅ Aprovar'), rc = el('button', 'btn', '❌ Recusar');
        ap.addEventListener('click', () => { const v = Number(inp.value); if (!(v > 0 && v <= 90)) { toast('Defina o desconto (1 a 90%).'); inp.focus(); return; } ap.disabled = true; rodar('pdDefeitoDecidir', [S.token, x.id, true, v, ob.value], (rr) => { PD.r = rr; toast('Aprovada com ' + v + '% ✓'); desenharPd_(b); try { carregarPendencias(); } catch (e) {} }, () => { ap.disabled = false; }); });
        rc.addEventListener('click', async () => { if (!await confirma_('Recusar o desconto dessa peça?')) return; rodar('pdDefeitoDecidir', [S.token, x.id, false, 0, ob.value], (rr) => { PD.r = rr; toast('Recusada'); desenharPd_(b); try { carregarPendencias(); } catch (e) {} }); });
        bt.append(ap, rc); c.append(bt); }
      lista.append(c); });
  }
}

// gera o PDF no servidor e abre o compartilhar do celular (WhatsApp, grupos…); no computador, baixa o arquivo
function gerarPdfPd_(qual, mes, loja, bt) {
  const t0 = bt.textContent; bt.disabled = true; bt.textContent = 'Gerando PDF…';
  rodar('pdPdf', [S.token, qual, mes || '', loja || ''], async (r) => { bt.disabled = false; bt.textContent = t0;
    const bin = atob(r.b64), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    const f = new File([u8], r.nome, { type: 'application/pdf' });
    try { if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: r.nome.replace(/\.pdf$/, '') }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = r.nome; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); toast('PDF baixado ✓'); }, () => { bt.disabled = false; bt.textContent = t0; });
}
// 📜 dossiê: tudo que foi lançado, em ordem, com quem fez e quando
function dossiePd_(cx) {
  const r = PD.r; PD.mes = PD.mes || r.hoje.slice(0, 7); const f = el('div'); f.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap';
  const m = el('input'); m.type = 'month'; m.value = PD.mes; m.style.cssText = 'flex:1;min-width:140px'; f.append(m);
  let lj = null; if (r.adm) { lj = el('select'); lj.style.cssText = 'flex:1;min-width:140px'; [['', 'Todas as lojas']].concat(LOJAS_TODAS.map((l) => [l, l])).forEach(([v, t]) => lj.append(new Option(t, v))); lj.value = PD.loja || ''; f.append(lj); }
  const pr = el('button', 'btn', '📄 PDF p/ WhatsApp'); f.append(pr); const lst = el('div'); lst.style.cssText = 'display:grid;gap:8px;margin-top:10px'; cx.append(f, lst);
  const carrega = () => { PD.mes = m.value; PD.loja = lj ? lj.value : ''; lst.replaceChildren(el('div', 'sub', 'Carregando…'));
    rodar('pdDossie', [S.token, PD.mes, PD.loja], (d) => { lst.replaceChildren(); if (!d.itens.length) { lst.append(el('div', 'sub', 'Nada lançado nesse mês.')); return; }
      lst.append(el('div', 'sub', d.itens.length + ' registros · do mais antigo para o mais novo'));
      d.itens.forEach((x) => { const c = el('div', 'card'); c.style.cssText = 'margin:0;padding:10px 12px';
        const h = el('div'); h.style.cssText = 'display:flex;justify-content:space-between;gap:8px'; h.append(el('b', '', x.acao), el('span', 'sub', x.quando)); c.append(h);
        c.append(el('div', '', [x.peca, x.ref ? 'ref ' + x.ref : ''].filter(Boolean).join(' · ')), el('div', 'sub', x.loja + ' · ' + (x.cod === 'divergencia' ? 'vendedora: ' : x.cod === 'defeito_vendido' ? '' : 'por ') + (x.cod === 'defeito_vendido' ? 'conferido pelo sistema' : x.quem)));
        if (x.detalhe) c.append(el('div', 'sub', x.detalhe));
        if (x.foto) { const im = el('img'); im.src = x.foto; im.loading = 'lazy'; im.referrerPolicy = 'no-referrer'; im.style.cssText = 'width:120px;height:90px;object-fit:cover;border-radius:8px;margin-top:6px'; c.append(im); }
        lst.append(c); }); }, () => { lst.replaceChildren(el('div', 'sub', 'Não consegui carregar agora.')); }); };
  m.addEventListener('change', carrega); if (lj) lj.addEventListener('change', carrega); carrega();
  pr.addEventListener('click', () => gerarPdfPd_('dossie', PD.mes, PD.loja, pr));
}
// busca de peça no estoque (reaproveita a busca do Estoque)
function buscaPecaPd_(cx, loja, aoEscolher) {
  const ln = el('div'); ln.style.cssText = 'display:flex;gap:8px'; const q = el('input'); q.type = 'search'; q.placeholder = '🔎 Nome, referência ou código'; q.style.cssText = 'flex:1;min-width:0'; const go = el('button', 'btn', 'Buscar'); ln.append(q, go);
  const res = el('div'); res.style.cssText = 'display:grid;gap:6px;margin-top:8px'; cx.append(ln, res);
  const busca = () => { const t = q.value.trim(); if (t.length < 2) { toast('Digite pelo menos 2 letras.'); return; } res.replaceChildren(el('div', 'sub', 'Buscando…'));
    rodar('estoqueBuscar', [S.token, t, loja || '', true, 0], (r) => { res.replaceChildren(); if (!r.itens.length) { res.append(el('div', 'sub', 'Nada encontrado.')); return; }
      r.itens.slice(0, 20).forEach((m) => { const x = el('button', 'btn'); x.type = 'button'; x.style.cssText = 'text-align:left;width:100%'; x.append(el('b', '', m.nome), el('div', 'sub', 'Ref ' + m.ref + ' · ' + rs(m.preco) + ' · ' + m.total + ' na loja')); x.addEventListener('click', () => aoEscolher(m, x)); res.append(x); }); }); };
  go.addEventListener('click', busca); q.addEventListener('keydown', (e) => { if (e.key === 'Enter') busca(); }); setTimeout(() => q.focus(), 50);
}
function formPromo_(b) {
  const r = PD.r, sel = [], st = { lojas: LOJAS_TODAS.slice() }; b.replaceChildren(); const volta = el('button', 'btn', '‹ Voltar'); volta.addEventListener('click', () => desenharPd_(b)); b.append(volta, el('h2', '', '🏷️ Nova promoção'));
  b.append(el('div', 'sub', '1. Escolha as peças (pode escolher várias). A promoção vale para todas as cores e tamanhos da referência.'));
  const chips = el('div'); chips.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin:6px 0';
  const pinta = () => { chips.replaceChildren(...sel.map((m, i) => { const c = el('button', 'btn', '✕ ' + m.nome + ' (ref ' + m.ref + ')'); c.style.fontSize = '13px'; c.addEventListener('click', () => { sel.splice(i, 1); pinta(); }); return c; })); if (!sel.length) chips.append(el('div', 'sub', 'Nenhuma peça escolhida ainda.')); };
  const bx = el('div'); b.append(chips, bx); pinta();
  buscaPecaPd_(bx, '', (m) => { if (!sel.some((x) => x.ref === m.ref && x.nome === m.nome)) sel.push({ ref: m.ref, nome: m.nome }); pinta(); });
  b.append(el('div', 'sub', '2. Desconto e período'));
  const g = el('div'); g.style.cssText = 'display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px'; const pc = el('input'); pc.type = 'number'; pc.inputMode = 'numeric'; pc.placeholder = '%'; const di = el('input'); di.type = 'date'; di.value = r.hoje; const df = el('input'); df.type = 'date';
  const lb = (t, i) => { const d = el('label', 'sub'); d.style.display = 'grid'; d.append(document.createTextNode(t), i); return d; }; g.append(lb('Desconto (%)', pc), lb('Começa', di), lb('Termina', df)); b.append(g);
  b.append(el('div', 'sub', '3. Lojas'));
  const lj = el('div'); lj.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px'; LOJAS_TODAS.forEach((l) => { const x = el('button', 'btn pri', l); x.addEventListener('click', () => { const i = st.lojas.indexOf(l); if (i >= 0) st.lojas.splice(i, 1); else st.lojas.push(l); x.className = 'btn' + (st.lojas.indexOf(l) >= 0 ? ' pri' : ''); }); lj.append(x); }); b.append(lj);
  const ob = el('textarea'); ob.placeholder = 'Recado para as gerentes (opcional)'; ob.style.cssText = 'width:100%;margin-top:10px;min-height:60px'; b.append(ob);
  const sv = el('button', 'btn pri', 'Salvar e avisar as gerentes'); sv.style.cssText = 'width:100%;margin-top:10px';
  sv.addEventListener('click', () => { if (!sel.length) { toast('Escolha pelo menos uma peça.'); return; } if (!(Number(pc.value) > 0)) { toast('Informe o desconto.'); pc.focus(); return; } if (!st.lojas.length) { toast('Escolha pelo menos uma loja.'); return; }
    sv.disabled = true; rodar('pdPromoSalvar', [S.token, { refs: sel, desconto: Number(pc.value), inicio: di.value, fim: df.value, lojas: st.lojas, obs: ob.value }], (rr) => { PD.r = rr; PD.aba = 'promo'; toast('Promoção salva e gerentes avisadas ✓'); desenharPd_(b); }, () => { sv.disabled = false; }); });
  b.append(sv);
}
function formDefeito_(b) {
  const r = PD.r, st = { m: null, cor: '', tam: '', foto: '', loja: r.minhaLoja !== 'TODAS' ? r.minhaLoja : '' }; b.replaceChildren(); const volta = el('button', 'btn', '‹ Voltar'); volta.addEventListener('click', () => desenharPd_(b)); b.append(volta, el('h2', '', '🩹 Peça com defeito'));
  b.append(el('div', 'sub', 'A administração aprova e define o desconto. Só depois de aprovada a peça pode sair com desconto.'));
  if (!st.loja) { const sl = el('select'); sl.append(new Option('Escolha a loja…', '')); LOJAS_TODAS.forEach((l) => sl.append(new Option(l, l))); sl.addEventListener('change', () => { st.loja = sl.value; }); b.append(sl); }
  const pec = el('div'), det = el('div'); b.append(pec, det);
  const pintaPeca = () => { pec.replaceChildren(); det.replaceChildren(); if (!st.m) { pec.append(el('div', 'sub', '1. Qual é a peça?')); buscaPecaPd_(pec, st.loja, (m) => { st.m = m; st.cor = ''; st.tam = ''; pintaPeca(); }); return; }
    const t = el('div', 'card'); t.style.margin = '6px 0'; const tr = el('button', 'btn', 'Trocar'); tr.style.float = 'right'; tr.addEventListener('click', () => { st.m = null; pintaPeca(); }); t.append(tr, el('b', '', st.m.nome), el('div', 'sub', 'Ref ' + st.m.ref + ' · ' + rs(st.m.preco))); pec.append(t);
    const cores = Object.keys(st.m.cores || {}); det.append(el('div', 'sub', '2. Cor e tamanho'));
    const cc = el('div'); cc.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px'; const tt = el('div'); tt.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin-top:6px';
    const pintaTam = () => { tt.replaceChildren(); if (!st.cor) return; Object.keys(st.m.cores[st.cor] || {}).forEach((z) => { const x = el('button', 'btn' + (st.tam === z ? ' pri' : ''), z); x.addEventListener('click', () => { st.tam = z; pintaTam(); }); tt.append(x); }); };
    cores.forEach((c) => { const x = el('button', 'btn' + (st.cor === c ? ' pri' : ''), c); x.addEventListener('click', () => { st.cor = c; st.tam = ''; [...cc.children].forEach((y) => { y.className = 'btn' + (y === x ? ' pri' : ''); }); pintaTam(); }); cc.append(x); });
    if (cores.length === 1) { st.cor = cores[0]; cc.firstChild.className = 'btn pri'; const ts = Object.keys(st.m.cores[st.cor] || {}); if (ts.length === 1) st.tam = ts[0]; } det.append(cc, tt); pintaTam();
    det.append(el('div', 'sub', '3. Foto do defeito (obrigatória)'));
    const fi = el('input'); fi.type = 'file'; fi.accept = 'image/*'; fi.capture = 'environment'; fi.className = 'hide'; const fb = el('button', 'btn', '📷 Tirar foto do defeito'); fb.style.width = '100%'; const pv = el('img'); pv.className = 'hide'; pv.style.cssText = 'width:100%;max-height:260px;object-fit:cover;border-radius:12px;margin-top:8px';
    fb.addEventListener('click', () => fi.click()); fi.addEventListener('change', async () => { const f = fi.files[0]; if (!f) return; try { st.foto = await comprimir(f, 1200, 0.8, false); pv.src = st.foto; pv.classList.remove('hide'); fb.textContent = '📷 Trocar a foto'; } catch (x) { toast(x.message); } }); det.append(fi, fb, pv);
    det.append(el('div', 'sub', '4. Qual é o defeito?')); const tx = el('textarea'); tx.placeholder = 'Ex.: furo pequeno na manga esquerda, mancha na barra…'; tx.style.cssText = 'width:100%;min-height:70px'; det.append(tx);
    const sg = el('input'); sg.type = 'number'; sg.inputMode = 'numeric'; sg.placeholder = 'Desconto que você sugere (%) · opcional'; sg.style.cssText = 'width:100%;margin-top:8px'; det.append(sg);
    const ok = el('button', 'btn pri', 'Enviar para a administração aprovar'); ok.style.cssText = 'width:100%;margin-top:10px';
    ok.addEventListener('click', () => { if (!st.loja) { toast('Escolha a loja.'); return; } if (cores.length && !st.cor) { toast('Escolha a cor.'); return; } if (st.cor && Object.keys(st.m.cores[st.cor] || {}).length && !st.tam) { toast('Escolha o tamanho.'); return; } if (!st.foto) { toast('A foto do defeito é obrigatória.'); return; } if (tx.value.trim().length < 4) { toast('Descreva o defeito.'); tx.focus(); return; }
      ok.disabled = true; ok.textContent = 'Enviando…'; rodar('pdDefeitoEnviar', [S.token, { ref: st.m.ref, nome: st.m.nome, cor: st.cor === '—' ? '' : st.cor, tam: st.tam, foto: st.foto, defeito: tx.value.trim(), sugestao: Number(sg.value) || 0, loja: st.loja }], (rr) => { PD.r = rr; PD.aba = 'def'; toast('Enviada ✓ A administração vai aprovar e definir o desconto.'); desenharPd_(b); }, () => { ok.disabled = false; ok.textContent = 'Enviar para a administração aprovar'; }); });
    det.append(ok); };
  pintaPeca();
}

// ---------- 👗 Looks prontos e 📦 Chegou mercadoria (piloto) ----------
const LK = { loja: '', r: null };
const lojaPil_ = () => LK.loja || (S.loja && S.loja !== 'TODAS' ? S.loja : LOJAS_TODAS[0]);
function seletorLojaPil_(b, recarrega) { if (S.cargo !== 'ADMIN') return; const sl = el('select'); sl.style.cssText = 'width:100%;margin-bottom:8px'; LOJAS_TODAS.forEach((l) => sl.append(new Option('🏬 ' + l, l))); sl.value = lojaPil_(); sl.addEventListener('change', () => { LK.loja = sl.value; recarrega(); }); b.append(sl); }
const brl_ = (v) => 'R$ ' + Number(v || 0).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
// cartão (foto + faixa com as peças) desenhado no celular, para mandar como uma imagem só
async function cartaoLook_(look, loja) {
  const img = await new Promise((res, rej) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.referrerPolicy = 'no-referrer'; i.onload = () => res(i); i.onerror = () => rej(new Error('Não consegui abrir a foto do look.')); i.src = look.fotoLocal || look.foto; });
  const W = 1080, H1 = 1240, pad = 64, linhaH = 64, H2 = pad + 80 + look.pecas.length * linhaH + 110 + 60, c = document.createElement('canvas'); c.width = W; c.height = H1 + H2; const g = c.getContext('2d');
  const s = Math.max(W / img.width, H1 / img.height), sw = W / s, sh = H1 / s; g.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, 0, 0, W, H1);
  g.fillStyle = 'rgba(255,255,255,.88)'; const tg = 'LOOK SEPARADO PRA VOCÊ'; g.font = '600 30px Arial'; const tw = g.measureText(tg).width; g.beginPath(); g.roundRect(40, 40, tw + 48, 60, 30); g.fill(); g.fillStyle = '#6e2349'; g.fillText(tg, 64, 81);
  g.fillStyle = '#faf7f3'; g.fillRect(0, H1, W, H2); let y = H1 + pad + 40; g.fillStyle = '#6e2349'; g.font = '52px Georgia'; g.fillText(look.nome, pad, y); y += 40;
  g.font = '34px Arial'; let tot = 0; look.pecas.forEach((p) => { y += linhaH; g.fillStyle = '#2b2a28'; g.textAlign = 'left'; let n = (p.nome + (p.cor ? ' · ' + p.cor.toLowerCase() : '')); n = n.charAt(0) + n.slice(1).toLowerCase(); while (g.measureText(n).width > W - pad * 2 - 230 && n.length > 8) n = n.slice(0, -2); g.fillText(n, pad, y); g.font = 'bold 34px Arial'; g.textAlign = 'right'; g.fillText(brl_(p.preco), W - pad, y); g.font = '34px Arial'; tot += p.preco;
    g.strokeStyle = '#e5ddd2'; g.setLineDash([6, 6]); g.beginPath(); g.moveTo(pad, y + 22); g.lineTo(W - pad, y + 22); g.stroke(); g.setLineDash([]); });
  y += 80; g.font = 'bold 38px Arial'; g.fillStyle = '#2b2a28'; g.textAlign = 'left'; g.fillText('Look completo', pad, y); g.textAlign = 'right'; g.fillText(brl_(tot), W - pad, y);
  y += 56; g.textAlign = 'left'; g.font = '28px Arial'; g.fillStyle = '#8b7d70'; g.fillText('Amorata ' + loja, pad, y);
  return await new Promise((res) => c.toBlob((b) => res(new File([b], (look.nome || 'look').replace(/[^\w\- ]+/g, '') + '.jpg', { type: 'image/jpeg' })), 'image/jpeg', 0.88));
}
// manda a imagem + texto: no celular abre o compartilhar (WhatsApp); o texto vai copiado para colar na legenda se o WhatsApp não puxar
async function mandarImagemWhats_(file, texto, fone) {
  try { await navigator.clipboard.writeText(texto); } catch (e) {}
  try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], text: texto }); toast('Se a mensagem não apareceu junto, é só colar na legenda (já copiei) 📋'); return true; } } catch (e) { if (e && e.name === 'AbortError') return false; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  if (fone) abrirWhats(fone, texto); toast('Imagem baixada. Anexe no WhatsApp; o texto já está copiado 📋'); return true;
}
function abrirLooks() { abrirDet('👗 Looks prontos', (b) => galeriaLooks_(b)); }
function galeriaLooks_(b, foco) {
  b.replaceChildren(el('div', 'sub', 'Carregando…'));
  rodar('looksListar', [S.token, lojaPil_()], (r) => { LK.r = r; LK.loja = r.loja; b.replaceChildren(); seletorLojaPil_(b, () => galeriaLooks_(b));
    b.append(el('div', 'sub', '🧪 Piloto. Monte o look com foto, mande para a cliente como um cartão e ele fica salvo para a equipe reaproveitar.'));
    const nv = el('button', 'btn pri', '➕ Montar novo look'); nv.style.cssText = 'width:100%;margin:8px 0'; nv.addEventListener('click', () => montarLook_(b, null)); b.append(nv);
    if (!r.looks.length) { b.append(el('div', 'sub', 'Nenhum look montado nessa loja ainda.')); return; }
    const tags = [...new Set(r.looks.flatMap((x) => x.tags))]; let filtro = '';
    const fl = el('div'); fl.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;margin:4px 0 10px'; const g = el('div'); g.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:10px';
    const pinta = () => { g.replaceChildren(); r.looks.filter((x) => !filtro || x.tags.indexOf(filtro) >= 0).forEach((x) => { const c = el('button', 'card'); c.style.cssText = 'margin:0;padding:0;overflow:hidden;text-align:left;border:1px solid var(--line, #e4e1da);cursor:pointer;background:var(--card, #fff)'; const im = el('img'); im.src = x.fotoP; im.referrerPolicy = 'no-referrer'; im.loading = 'lazy'; im.alt = x.nome; im.style.cssText = 'width:100%;height:170px;object-fit:cover;display:block'; const t = el('div'); t.style.padding = '8px 10px'; t.append(el('b', '', x.nome), el('div', 'sub', 'por ' + x.quem + ' · ' + brl_(x.pecas.reduce((a, p) => a + p.preco, 0))), el('div', 'sub', x.envios ? '💬 enviado ' + x.envios + 'x' : 'ainda não enviado')); c.append(im, t); c.addEventListener('click', () => verLook_(b, x)); g.append(c); }); };
    if (tags.length) [''].concat(tags).forEach((t) => { const x = el('button', 'btn' + (t === filtro ? ' pri' : ''), t || 'Todos'); x.style.cssText = 'font-size:13px;padding:6px 10px'; x.addEventListener('click', () => { filtro = t; [...fl.children].forEach((y) => { y.className = 'btn' + (y === x ? ' pri' : ''); }); pinta(); }); fl.append(x); });
    b.append(fl, g); pinta(); if (foco) { const x = r.looks.find((y) => y.id === foco); if (x) verLook_(b, x); } });
}
function verLook_(b, x) {
  b.replaceChildren(); const vt = el('button', 'btn', '‹ Looks'); vt.addEventListener('click', () => galeriaLooks_(b)); b.append(vt);
  const im = el('img'); im.src = x.foto; im.referrerPolicy = 'no-referrer'; im.alt = x.nome; im.style.cssText = 'width:100%;max-height:380px;object-fit:cover;border-radius:14px;margin:8px 0'; b.append(im, el('h2', '', x.nome), el('div', 'sub', 'por ' + x.quem + ' em ' + x.quando + (x.envios ? ' · enviado ' + x.envios + 'x' : '')));
  x.pecas.forEach((p) => { const c = el('div', 'card'); c.style.cssText = 'margin:6px 0;padding:10px 12px'; const h = el('div'); h.style.cssText = 'display:flex;justify-content:space-between;gap:8px'; h.append(el('b', '', p.nome), el('b', '', brl_(p.preco))); c.append(h, el('div', 'sub', 'Ref ' + p.ref + (p.cor ? ' · ' + p.cor : '') + (p.tams ? ' · tamanhos: ' + p.tams : ''))); b.append(c); });
  const en = el('button', 'btn pri', '💬 Enviar para uma cliente'); en.style.cssText = 'width:100%;margin-top:8px'; en.addEventListener('click', () => enviarLook_(b, x)); b.append(en);
  if (x.meu || S.cargo === 'ADMIN' || S.cargo === 'GERENTE') { const ap = el('button', 'btn', '🗑️ Apagar look'); ap.style.cssText = 'width:100%;margin-top:8px'; ap.addEventListener('click', async () => { if (!await confirma_('Apagar o look "' + x.nome + '"?')) return; rodar('lookApagar', [S.token, x.id], () => { toast('Look apagado'); galeriaLooks_(b); }); }); b.append(ap); }
}
function montarLook_(b) {
  const st = { foto: '', pecas: [], tags: [] }; b.replaceChildren(); const vt = el('button', 'btn', '‹ Looks'); vt.addEventListener('click', () => galeriaLooks_(b)); b.append(vt, el('h2', '', '👗 Novo look'));
  const fi = el('input'); fi.type = 'file'; fi.accept = 'image/*'; fi.className = 'hide'; const pv = el('img'); pv.className = 'hide'; pv.style.cssText = 'width:100%;max-height:380px;object-fit:cover;border-radius:14px;margin:8px 0'; const fb = el('button', 'btn pri', '📷 Foto do look (manequim ou provador)'); fb.style.width = '100%';
  fb.addEventListener('click', () => fi.click()); fi.addEventListener('change', async () => { const f = fi.files[0]; if (!f) return; try { st.foto = await comprimir(f, 1400, 0.85, false); pv.src = st.foto; pv.classList.remove('hide'); fb.textContent = '📷 Trocar a foto'; fb.className = 'btn'; } catch (e) { toast(e.message); } }); b.append(fi, fb, pv);
  b.append(el('div', 'sub', 'Peças do look')); const lst = el('div'); const tot = el('div'); tot.style.cssText = 'display:flex;justify-content:space-between;margin:8px 2px;font-weight:700'; b.append(lst);
  const pinta = () => { lst.replaceChildren(); st.pecas.forEach((p, i) => { const c = el('div', 'card'); c.style.cssText = 'margin:6px 0;padding:10px 12px'; const h = el('div'); h.style.cssText = 'display:flex;justify-content:space-between;gap:8px;align-items:center'; const x = el('button', 'btn', '✕'); x.style.cssText = 'padding:4px 10px'; x.addEventListener('click', () => { st.pecas.splice(i, 1); pinta(); }); h.append(el('b', '', p.nome), el('span', '', brl_(p.preco)), x); c.append(h, el('div', 'sub', 'Ref ' + p.ref + (p.cor ? ' · ' + p.cor : '') + ' · tem: ' + p.tams)); lst.append(c); }); if (!st.pecas.length) lst.append(el('div', 'sub', 'Nenhuma peça ainda.')); tot.replaceChildren(el('span', '', 'Look completo'), el('span', '', brl_(st.pecas.reduce((a, p) => a + p.preco, 0)))); };
  const bx = el('div'); bx.style.marginTop = '6px'; b.append(bx, tot); pinta();
  buscaPecaPd_(bx, lojaPil_(), (m) => { const cores = Object.keys(m.cores || {}); const add = (cor) => { const tams = Object.keys((m.cores || {})[cor] || {}).filter((t) => m.cores[cor][t] > 0); st.pecas.push({ ref: m.ref, nome: m.nome.replace(/^\d+\s+/, ''), cor: cor === '—' ? '' : cor, preco: m.preco, tams: tams.join(' · ') }); pinta(); toast('Peça adicionada'); };
    if (cores.length <= 1) add(cores[0] || ''); else escolher(m.nome, 'Qual cor vai no look?', cores.map((c) => [c, '', () => { fechar(); add(c); }])); });
  const nm = el('input'); nm.placeholder = 'Nome do look (ex.: Look trabalho chique)'; nm.style.cssText = 'width:100%;margin-top:10px'; b.append(nm);
  const tg = el('div'); tg.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin:8px 0'; ['Trabalho', 'Festa', 'Casual', 'Praia', 'Plus size', 'Básico'].forEach((t) => { const x = el('button', 'btn', t); x.style.cssText = 'font-size:13px;padding:6px 10px'; x.addEventListener('click', () => { const i = st.tags.indexOf(t); if (i >= 0) st.tags.splice(i, 1); else st.tags.push(t); x.className = 'btn' + (st.tags.indexOf(t) >= 0 ? ' pri' : ''); }); tg.append(x); }); b.append(tg);
  const sv = el('button', 'btn pri', 'Salvar look'); sv.style.width = '100%'; b.append(sv);
  sv.addEventListener('click', () => { if (!st.foto) { toast('Tire a foto do look.'); return; } if (!st.pecas.length) { toast('Adicione as peças do look.'); return; } sv.disabled = true; sv.textContent = 'Salvando…';
    rodar('lookSalvar', [S.token, { loja: lojaPil_(), nome: nm.value, tags: st.tags, foto: st.foto, pecas: st.pecas }], (r) => { toast('Look salvo ✓'); LK.r = r; const x = r.looks.find((y) => y.id === r.novo); if (x) { x.fotoLocal = st.foto; verLook_(b, x); } else galeriaLooks_(b); }, () => { sv.disabled = false; sv.textContent = 'Salvar look'; }); });
}
function enviarLook_(b, x) {
  b.replaceChildren(); const vt = el('button', 'btn', '‹ Voltar'); vt.addEventListener('click', () => verLook_(b, x)); b.append(vt, el('h2', '', '💬 Enviar "' + x.nome + '"'));
  const st = { cli: null }; b.append(el('div', 'sub', 'Para quem? (nome, CPF ou telefone)'));
  const ln = el('div'); ln.style.cssText = 'display:flex;gap:8px'; const q = el('input'); q.type = 'search'; q.style.cssText = 'flex:1;min-width:0'; const go = el('button', 'btn', 'Buscar'); ln.append(q, go); const res = el('div'); res.style.cssText = 'display:grid;gap:6px;margin:8px 0'; b.append(ln, res);
  const tx = el('textarea'); tx.style.cssText = 'width:100%;min-height:150px';
  const msg = (n) => 'Oi' + (n ? ', ' + primeiroNome(n) : '') + '! Aqui é ' + (LK.r && LK.r.nomeEu || '') + ', da Amorata ' + lojaPil_() + ' 😊\nSeparei esse look pensando em você!\n\n' + x.pecas.map((p) => '• ' + p.nome.charAt(0) + p.nome.slice(1).toLowerCase() + (p.cor ? ' ' + p.cor.toLowerCase() : '') + ' – ' + brl_(p.preco)).join('\n') + '\n\nQuer que eu separe pra você? 💜';
  tx.value = msg('');
  const busca = () => { const t = q.value.trim(); if (t.length < 3) { toast('Digite pelo menos 3 letras.'); return; } res.replaceChildren(el('div', 'sub', 'Buscando…'));
    rodar('clienteBuscar', [S.token, lojaPil_(), t], (r) => { res.replaceChildren(); const cs = (r && (r.clientes || r.itens || r)) || []; if (!cs.length) { res.append(el('div', 'sub', 'Nenhuma cliente encontrada. Dá para enviar sem escolher.')); return; }
      cs.slice(0, 8).forEach((c) => { const k = el('button', 'btn'); k.style.cssText = 'text-align:left;width:100%'; k.append(el('b', '', c.nome), el('div', 'sub', (c.fone ? '📱 ' + c.fone : 'sem celular no cadastro') + (c.cpf ? ' · CPF ' + String(c.cpf).slice(0, 3) + '…' : ''))); k.addEventListener('click', () => { st.cli = c; [...res.children].forEach((y) => { y.className = 'btn' + (y === k ? ' pri' : ''); y.querySelectorAll('.sub').forEach((z) => { z.style.color = y === k ? 'inherit' : ''; }); }); tx.value = msg(c.nome); }); res.append(k); }); }); };
  go.addEventListener('click', busca); q.addEventListener('keydown', (e) => { if (e.key === 'Enter') busca(); });
  b.append(el('div', 'sub', 'Mensagem (pode editar)'), tx);
  const pv = el('img'); pv.style.cssText = 'width:100%;border-radius:12px;margin:8px 0;display:none'; b.append(pv);
  const vr = el('button', 'btn', '👀 Ver o cartão que vai'); vr.style.width = '100%'; vr.addEventListener('click', async () => { try { vr.disabled = true; const f = await cartaoLook_(x, lojaPil_()); pv.src = URL.createObjectURL(f); pv.style.display = 'block'; } catch (e) { toast(e.message); } vr.disabled = false; }); b.append(vr);
  const en = el('button', 'btn pri', '💬 Mandar no WhatsApp'); en.style.cssText = 'width:100%;margin-top:8px'; b.append(en);
  en.addEventListener('click', async () => { en.disabled = true; try { const f = await cartaoLook_(x, lojaPil_()); const ok = await mandarImagemWhats_(f, tx.value, st.cli && st.cli.fone); if (ok) rodar('lookEnviado', [S.token, x.id, { nome: st.cli ? st.cli.nome : '', cli: st.cli ? st.cli.loja + '-' + st.cli.codigo : '' }], () => {}); } catch (e) { toast(e.message); } en.disabled = false; });
  setTimeout(() => q.focus(), 50);
}
// 📦 Chegou mercadoria
function abrirChegou() { abrirDet('📦 Chegou mercadoria', (b) => desenharChegou_(b)); }
function desenharChegou_(b) {
  LK.dias = LK.dias || 3; b.replaceChildren(el('div', 'sub', 'Vendo o que chegou e cruzando com as clientes… (pode levar alguns segundos)'));
  rodar('chegouMercadoria', [S.token, lojaPil_(), LK.dias], (r) => { LK.ch = r; LK.loja = r.loja; b.replaceChildren(); seletorLojaPil_(b, () => desenharChegou_(b));
    const dd = el('div'); dd.style.cssText = 'display:flex;gap:6px;margin-bottom:8px'; [[1, 'Hoje e ontem'], [3, '3 dias'], [7, '7 dias']].forEach(([d, t]) => { const x = el('button', 'btn' + (LK.dias === d ? ' pri' : ''), t); x.style.cssText = 'flex:1;font-size:13px'; x.addEventListener('click', () => { LK.dias = d; desenharChegou_(b); }); dd.append(x); }); b.append(dd);
    const av = el('div', 'card'); av.style.cssText = 'margin:0 0 10px;background:var(--accent);color:#fff'; av.append(el('b', '', r.novidades.length ? '📦 ' + r.pecas + ' peças novas em ' + r.novidades.length + ' modelos' : '📦 Nada novo chegou nesse período'), el('div', '', r.novidades.length ? r.totalClientes + ' clientes compram essas categorias no tamanho que chegou' : 'Tente um período maior.')); b.append(av);
    if (!r.novidades.length) return;
    const nv = el('details'); nv.append(el('summary', '', 'Ver as novidades (' + r.novidades.length + ')')); r.novidades.forEach((o) => { const c = el('div', 'card'); c.style.cssText = 'margin:6px 0;padding:10px 12px'; const h = el('div'); h.style.cssText = 'display:flex;justify-content:space-between;gap:8px'; h.append(el('b', '', o.nome), el('b', '', o.preco ? brl_(o.preco) : '')); c.append(h, el('div', 'sub', o.cat + ' · ' + o.qt + ' peças · ' + o.tams.join(' · ') + (o.cores.length ? ' · ' + o.cores.slice(0, 3).join(', ').toLowerCase() : '') + ' · ' + o.origem + ' ' + o.data.slice(8, 10) + '/' + o.data.slice(5, 7))); nv.append(c); }); b.append(nv);
    const cats = {}; r.clientes.forEach((c) => c.cats.forEach((k) => { cats[k] = (cats[k] || 0) + 1; })); let filtro = ''; const nmEu = String(r.nomeEu || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), minha = (c) => String(c.vend || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase() === nmEu; let soMinhas = S.cargo === 'VENDEDORA' && r.clientes.some(minha);
    if (S.cargo === 'VENDEDORA') { const sm = el('div', 'rs-chips'); [[true, 'Minhas clientes (' + r.clientes.filter(minha).length + ')'], [false, 'Todas da loja']].forEach(([v, t]) => { const x = el('button', soMinhas === v ? 'on' : '', t); x.type = 'button'; x.addEventListener('click', () => { soMinhas = v; [...sm.children].forEach((y) => y.classList.toggle('on', y === x)); pinta(); }); sm.append(x); }); b.append(sm); }
    b.append(el('div', 'sub', 'Clientes para avisar (' + r.totalClientes + (r.totalClientes > r.clientes.length ? ', mostrando ' + r.clientes.length : '') + ')'));
    const fl = el('div'); fl.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;margin:4px 0 8px'; const lst = el('div');
    const pinta = () => { lst.replaceChildren(); r.clientes.filter((c) => (!filtro || c.cats.indexOf(filtro) >= 0) && (!soMinhas || minha(c))).forEach((c) => { const k = el('div', 'card'); k.style.cssText = 'margin:0 0 8px;padding:10px 12px' + (c.avisada ? ';opacity:.6' : '');
      const h = el('div'); h.style.cssText = 'display:flex;justify-content:space-between;gap:8px'; h.append(el('b', '', c.nome), el('span', 'sub', c.vend ? 'cliente da ' + c.vend : '')); k.append(h, el('div', 'sub', 'compra ' + c.cats.join(', ').toLowerCase() + (c.tams.length ? ' · veste ' + c.tams.join(' / ') : '') + ' · última compra ' + c.ult.slice(8, 10) + '/' + c.ult.slice(5, 7)), el('div', '', '✨ ' + c.por));
      const bt = el('div'); bt.style.cssText = 'display:grid;grid-template-columns:1fr auto;gap:8px;margin-top:8px';
      const wa = el('button', c.avisada ? 'btn' : 'btn pri', c.avisada ? '✅ Avisada ' + c.avisada : '💬 Avisar no WhatsApp'), pl = el('button', 'btn', 'Pular');
      wa.addEventListener('click', () => avisarChegou_(c, k, wa)); pl.addEventListener('click', () => { k.remove(); }); bt.append(wa, pl); k.append(bt); lst.append(k); }); };
    [''].concat(Object.keys(cats).sort((a, b2) => cats[b2] - cats[a]).slice(0, 6)).forEach((t) => { const x = el('button', 'btn' + (t === filtro ? ' pri' : ''), t ? t + ' (' + cats[t] + ')' : 'Todas'); x.style.cssText = 'font-size:13px;padding:6px 10px'; x.addEventListener('click', () => { filtro = t; [...fl.children].forEach((y) => { y.className = 'btn' + (y === x ? ' pri' : ''); }); pinta(); }); fl.append(x); });
    b.append(fl, lst); pinta(); }, () => { b.replaceChildren(el('div', 'sub', 'Não consegui ver as entradas agora. Tente de novo em instantes.')); });
}
function avisarChegou_(c, card, bt) {
  const r = LK.ch, pecas = r.novidades.filter((o) => c.refs.indexOf(o.ref) >= 0).slice(0, 3);
  const nomes = pecas.map((o) => { const t = c.tams.find((x) => o.tams.indexOf(x) >= 0); return o.nome.charAt(0) + o.nome.slice(1).toLowerCase() + (t ? ' (tem ' + t + ')' : ''); });
  const tx = 'Oi, ' + primeiroNome(c.nome) + '! Aqui é ' + r.nomeEu + ', da Amorata ' + r.loja + ' 😊\nChegou novidade aqui na loja e lembrei de você!\n\n' + nomes.map((n) => '• ' + n).join('\n') + '\n\nQuer que eu te mande fotos ou separe pra você provar? 💜';
  escolher(c.nome, 'Mensagem pronta (você ainda pode editar no WhatsApp):\n\n' + tx, [['💬 Abrir no WhatsApp', 'pri', () => { fechar(); bt.disabled = true; bt.textContent = 'Buscando o celular…';
    rodar('clienteFoneCpf', [S.token, r.loja, c.cpf], (fone) => { bt.disabled = false; if (!fone) { bt.textContent = '💬 Avisar no WhatsApp'; try { navigator.clipboard.writeText(tx); } catch (e) {} toast('Ela não tem celular no cadastro. Copiei a mensagem 📋'); return; }
      abrirWhats(fone, tx); rodar('chegouAvisada', [S.token, r.loja, c.cli, c.nome, c.refs], () => {}); bt.className = 'btn'; bt.textContent = '✅ Avisada agora'; card.style.opacity = '.6'; }, () => { bt.disabled = false; bt.textContent = '💬 Avisar no WhatsApp'; }); }], ['📋 Só copiar a mensagem', '', () => { fechar(); try { navigator.clipboard.writeText(tx); toast('Mensagem copiada 📋'); } catch (e) { toast('Não consegui copiar.'); } }]]);
}
function abrirDet(titulo, montar) {
  const w = el('div', 'tc'); w.id = 'det'; const movidos = [];
  const mover = (id) => { const n = $(id); if (!n) return null; if (!n._casa) n._casa = [n.parentNode, n.nextSibling]; movidos.push([n, n.parentNode, n.nextSibling]); n.classList.remove('hide'); return n; };
  const h = el('div', 'dhead'), x = el('button', '', '×'); h.append(el('h1', '', titulo), x); const b = el('div', 'dbody'); w.append(h, b); document.body.append(w);
  if (S && aba === 'fila' && !chefe()) { w.dataset.fila = '1'; const fx = el('div', 'det-vez'); fx.id = 'det-vez'; b.append(fx); try { vezNoDet_(E); } catch (e) {} }
  const fechaD = () => { movidos.reverse().forEach(([n, p, nx]) => { if (!p.isConnected && n._casa) { p = n._casa[0]; nx = null; } if (!w.contains(n) && n.isConnected) return; if (nx && nx.parentNode === p) p.insertBefore(n, nx); else p.append(n); }); w.remove(); };
  w._reabrir = DET_PEND && Date.now() - DET_PEND.t < 20000 ? DET_PEND : null; DET_PEND = null; w._refazer = () => { b.replaceChildren(); montar(b, mover); };
  try { if (w._reabrir) sessionStorage.setItem('amorata_det', JSON.stringify({ n: w._reabrir.n, a: w._reabrir.a })); } catch (e) {}
  x.addEventListener('click', () => { try { if (!document.querySelectorAll('#det').length || document.querySelectorAll('#det').length <= 1) sessionStorage.removeItem('amorata_det'); } catch (e) {} }); x.addEventListener('click', fechaD); montar(b, mover);
}
// ---------- 🕘 histórico da fila do dia: entradas, saídas, atendimentos e vendas com horário ----------
function abrirHistoricoFila(lj, dia) {
  abrirDet('🕘 Histórico da fila', (b) => {
    const f = el('div', 'filtros'), sl = el('select'), dt = el('input'), ps = el('select'); dt.type = 'date'; dt.value = dia || diaISO(0); f.append(sl, dt); b.append(f, ps); ps.style.cssText = 'width:100%;margin-top:6px';
    const out = el('div'); b.append(out);
    const carregar = () => { out.replaceChildren(el('div', 'sub', 'Carregando…'));
      rodar('historicoFila', [S.token, sl.value || lj || loja, dt.value], (r) => {
        if (!sl.options.length) { r.lojas.forEach((l) => sl.append(new Option(l, l))); } sl.value = r.loja;
        const atual = ps.value; ps.replaceChildren(new Option('Todas as pessoas (' + r.pessoas.length + ')', '')); r.pessoas.forEach((p) => ps.append(new Option(primeiroNome(p.nome), p.usuario))); ps.value = atual;
        const desenha = () => { out.replaceChildren(); const qq = ps.value;
          if (!r.eventos.length) { out.append(el('div', 'card', 'Nenhum movimento na fila neste dia.')); return; }
          const res = el('div', 'card'); res.append(el('b', '', 'Resumo do dia'));
          r.pessoas.filter((p) => !qq || p.usuario === qq).forEach((p) => res.append(el('div', 'sm', primeiroNome(p.nome) + ': ' + p.primeira.slice(0, 5) + ' → ' + p.ultima.slice(0, 5) + ' · ' + p.at + (p.at === 1 ? ' atendimento' : ' atendimentos') + ' · ' + p.v + (p.v === 1 ? ' venda' : ' vendas') + (p.at ? ' · média ' + Math.round(p.min / p.at) + ' min' : '') + (p.pausas ? ' · ' + p.pausas + (p.pausas === 1 ? ' saída' : ' saídas') : ''))));
          out.append(res);
          const lst = el('div', 'hist-lista'); r.eventos.filter((e) => !qq || e.u === qq).forEach((e) => { const it = el('div', 'hist-it ' + e.k); it.append(el('span', 'hh', e.h.slice(0, 5)), el('span', 'hq', primeiroNome(e.nome)), el('span', 'ht', e.txt + (e.por ? ' · por ' + e.por : ''))); lst.append(it); });
          out.append(lst); };
        ps.onchange = desenha; desenha();
      }, (e) => out.replaceChildren(el('div', 'aviso-meta', '⚠️ ' + ((e && e.message) || e))));
    };
    sl.addEventListener('change', carregar); dt.addEventListener('change', carregar); carregar();
  });
}
// ---------- tela "Agora": o que fazer neste momento, por cargo ----------
const AJUDA = {
  vendido: ['Vendido hoje', 'Suas vendas de hoje no USE (caixa), atualizadas ao longo do dia, mais ou menos de hora em hora. Venda recém-passada no caixa pode levar um pouco para aparecer.'],
  falta: ['Falta para a meta', 'Quanto ainda falta para bater a sua meta de hoje. Cada venda a mais diminui esse número.'],
  conv: ['Conversão', 'De cada cliente que você atendeu hoje, quantas compraram. Para subir: ofereça o provador para toda cliente e mostre uma peça a mais.'],
  loja: ['Loja agora', 'Quem está na fila, atendendo e em pausa neste minuto. O ideal é cada vendedora com no máximo 2 clientes ao mesmo tempo.'],
  metaLoja: ['Meta de hoje', 'Quanto a loja já vendeu hoje (vendas do USE) e a previsão de fechamento no ritmo atual. Verde: vai bater; laranja: atenção.'],
  pend: ['Precisa de você', 'Coisas que só a gerente resolve: pedidos de troca, feriados, metas e escala para lançar, tarefas para conferir. Some sozinho quando resolve.'],
  fazer: ['Para fazer', 'Clientes para chamar hoje, peças que chegaram para quem pediu e as suas tarefas do dia.'],
  'Rede no período': ['Resultado do período', 'Quanto a rede vendeu no período escolhido, comparado à meta. "No ritmo fecha em" é a previsão se as vendas continuarem iguais.'],
  'Loja no período': ['Resultado do período', 'Quanto a loja vendeu no período escolhido, comparado à meta. "No ritmo fecha em" é a previsão se as vendas continuarem iguais.'],
  'Ritmo de hoje': ['Ritmo de hoje', 'Vendas marcadas na fila até agora em cada loja, comparadas com o normal para este horário.'],
  'Equipe': ['Equipe', 'Quem está mais perto ou acima da meta no período. Toque para ver todas.'],
  '🔎 Conferência': ['Conferência', 'Compara as vendas do caixa (USE) com o "Vendeu" marcado na fila. Diferença grande = venda que não passou pela fila.']
};
function ajudaQ(chave) {
  const a = AJUDA[chave]; if (!a) return null; const q = el('button', 'aq', '?'); q.type = 'button'; q.setAttribute('aria-label', 'O que é isso?');
  q.addEventListener('click', (ev) => { ev.stopPropagation(); const ab = document.querySelector('.aq-tip'); if (ab) { const era = ab._de === q; ab.remove(); if (era) return; }
    const t = el('div', 'aq-tip'); t._de = q; t.append(el('b', '', a[0]), el('div', '', a[1])); document.body.append(t);
    const r = q.getBoundingClientRect(), w = Math.min(260, innerWidth - 24); t.style.width = w + 'px'; t.style.left = Math.max(12, Math.min(innerWidth - w - 12, r.right - w + 10)) + 'px'; t.style.top = (r.bottom + 8) + 'px';
    setTimeout(() => document.addEventListener('click', function f() { t.remove(); document.removeEventListener('click', f); }), 0); });
  return q;
}
function desenharAgora() {
  const box = $('agora'); if (!box || !S) return;
  // o quadro de pendências pode estar dentro do "Agora": tira antes de limpar, senão ele sai da tela e o app perde o #pend
  const pd0 = PEND_EL || $('pend'); if (pd0 && box.contains(pd0)) { box.after(pd0); pd0.classList.add('hide'); }
  if (S.cargo === 'AUXILIAR' || S.cargo === 'ESTOQUISTA' || telaLoja()) { box.replaceChildren(); return; }
  box.replaceChildren(); box.className = 'agora';
  const tit = (t, chave, n) => { const h = el('div', 'ag-lb'); const a = el('span', '', t); if (chave) { const q = ajudaQ(chave); if (q) a.append(q); } h.append(a); if (n) h.append(el('span', 'ag-n', String(n))); return h; };
  const eu = S.usuario, e = E || { fila: [], atendendo: [], fora: [] };
  if (!chefe()) {
    // AGORA: o estado na fila e o botão certo
    const nf = (e.fila || []).find((x) => x.usuario === eu), at = (e.atendendo || []).find((x) => x.usuario === eu), fo = (e.fora || []).find((x) => x.usuario === eu), fg = (e.folga || []).find((x) => x.usuario === eu);
    const h = el('div', 'ag-hero'), k = el('div', 'k', 'AGORA'); let t = '', sub = '', bt = '👥 Abrir a fila';
    if (at) { t = 'Você está atendendo'; sub = 'quando terminar, marque Vendeu ou Não vendeu'; bt = '✅ Encerrar na fila'; }
    else if (nf && nf.pos === 1) { t = 'É a sua vez! 🙋‍♀️'; sub = 'a próxima cliente que entrar é sua'; bt = '🛍️ Atender cliente'; h.classList.add('sua'); }
    else if (nf) { t = 'Você é a ' + nf.pos + 'ª da vez'; sub = e.fila[0] ? primeiroNome(e.fila[0].nome) + ' é a próxima · fique perto da porta' : ''; }
    else if (fg && fg.motivo === 'folga na escala') { t = 'Hoje é sua folga 🌴'; sub = 'bom descanso!'; bt = ''; }
    else if (fo && fo.motivo) { t = 'Você está em pausa'; sub = fo.motivo; bt = '👥 Voltar para a fila'; }
    else { t = 'Você ainda não entrou na fila'; sub = 'chegou na loja? entre na fila para receber clientes'; bt = '👥 Entrar na fila'; }
    h.append(k, el('div', 't', t), el('div', 's', sub)); if (bt) { const g = el('button', 'go', bt); g.addEventListener('click', () => mudarAba('fila')); h.append(g); } box.append(h); jogoCard_(box); atalhosHoje_(box, tit);
    // HOJE: três números grandes
    // vendido: USE de hoje (oficial); se o USE ainda não trouxe nada hoje, vale o valor marcado na fila
    const mh = (e.hoje && e.hoje.meu) || {}, use = VH && VH.dia === diaISO(0) ? VH.venda || 0 : 0, vend = use > 0 ? use : mh.rs || 0;
    // meta de hoje: o porDia do servidor já desconta as vendas de hoje do que falta no mês; devolve essa parte para a meta do dia não encolher ao longo do dia
    let meta = MH && !MH.loja && !MH.folga ? MH.porDia || 0 : 0; if (meta && use > 0 && MH.falta > 0) meta = Math.round(meta + use * meta / MH.falta);
    const falta = Math.max(0, meta - vend);
    box.append(tit('Hoje'));
    const row = el('div', 'ag-row'), kp = (v, l, cls, chave) => { const c = el('div', 'ag-k'); const q = ajudaQ(chave); if (q) c.append(q); c.append(el('div', 'v ' + (cls || ''), v), el('div', 'l', l)); row.append(c); };
    kp(rs(vend).replace(/,\d\d$/, ''), 'vendido', '', 'vendido');
    if (meta) kp(falta ? rs(falta).replace(/,\d\d$/, '') : '✅', falta ? 'falta p/ meta' : 'meta batida', falta ? 'y' : 'g', 'falta');
    kp((mh.v || 0) + ' de ' + (mh.at || 0), 'conversão', mh.at && mh.v / mh.at >= 0.5 ? 'g' : mh.at ? 'y' : '', 'conv');
    box.append(row);
    if (TRX && TRX.raio && !(TRX.treino && TRX.treino.concluido)) { const tc = cardTreino(); tc.classList.add('ag-tr'); box.append(tit('Treino da semana'), tc); }
    // PARA FAZER: clientes, peças que chegaram, tarefas
    const fazer = [], hj = diaISO(0);
    ((CART && CART.desejos) || []).filter((d) => d.status === 'CHEGOU').slice(0, 2).forEach((d) => fazer.push(['🛍️', 'Chegou para ' + primeiroNome(d.cliente || 'a cliente'), (d.produto || d.descricao || 'peça que ela pediu') + (d.tamanho ? ' · tam. ' + d.tamanho : ''), 'Avisar ›', abrirCart_]));
    ((CART && CART.abertos) || []).filter((c) => c.atrasado || c.hoje || c.retorno <= hj).slice(0, 3).forEach((c) => fazer.push(['📞', 'Chamar ' + primeiroNome(c.nome), (c.atrasado ? 'atrasado · ' : 'hoje · ') + (c.motivo || c.interesse || 'retorno'), 'WhatsApp ›', abrirCart_]));
    ((CK && CK.tarefas) || []).filter((x) => !x.feito && (x.minha || !x.respNome)).slice(0, 3).forEach((x) => fazer.push(['✅', x.texto, x.minha ? 'sua tarefa de hoje' : 'tarefa da equipe', 'Ver ›', abrirCk_]));
    box.append(tit('Para fazer', 'fazer', fazer.length || ''));
    const td = el('div', 'ag-todo'); if (!fazer.length) td.append(el('div', 'ag-vazio', '✨ Nada pendente agora. Bora vender!'));
    fazer.slice(0, 5).forEach(([ic, a, b2, ac, fn]) => { const it = el('button', 'ag-it'); it.type = 'button'; const tx = el('div'); tx.append(el('b', '', a), el('small', '', b2)); it.append(el('span', 'e', ic), tx, el('span', 'a', ac)); it.addEventListener('click', fn); td.append(it); });
    box.append(td);
  } else {
    // PRECISA DE VOCÊ: as pendências da gerente
    const pd = PEND_EL || $('pend'), its = pd ? [...pd.children].filter((x) => !x.classList.contains('mais')) : [];
    if (its.length) { box.append(tit('Precisa de você', 'pend', its.length)); if (pd.parentNode !== box) box.append(pd); else box.append(pd); pd.classList.remove('hide'); }
    // LOJA AGORA: fila ao vivo (gerente de uma loja)
    if (S.cargo !== 'ADMIN' && E) {
      const nf = (e.fila || []).length, na = (e.atendendo || []).length, np = (e.fora || []).filter((x) => x.motivo && !/folga/.test(x.motivo)).length, cli = (e.atendendo || []).reduce((a, x) => a + ((x.clientes || []).length || 1), 0);
      box.append(tit('Loja agora', 'loja'));
      const c = el('div', 'ag-card'), ln = el('div', 'ag-chips'); [[nf, 'na fila', ''], [na, 'atendendo', ''], [np, 'em pausa', np ? 'y' : '']].forEach(([v, l, cl]) => { const ch = el('div', 'chip'); ch.append(el('b', cl, String(v)), el('span', '', l)); ln.append(ch); }); c.append(ln);
      let av = ''; if (!nf && na) av = '⚠️ Ninguém livre na fila: a próxima cliente pode ficar sem atendimento. Chame quem está em pausa ou entre na fila.'; else if (na && cli > 2 * (nf + na)) av = '⚠️ Mais de 2 clientes por vendedora agora. Segure as pausas e entre na fila para ajudar.'; else if (np >= 2 && nf <= 1) av = '⚠️ ' + np + ' em pausa ao mesmo tempo e só ' + nf + ' livre na fila. Escalone as pausas.';
      if (av) c.append(el('div', 'ag-warn', av)); c.addEventListener('click', () => mudarAba('fila')); box.append(c);
    }
    // META DE HOJE: da loja (gerente) ou da rede (administração)
    if (INI && INI.rede && INI.de === INI.ate) {
      const R = INI.rede, k = nivelCor(R.fechaPct, R.pct); box.append(tit(S.cargo === 'ADMIN' && INI.multi ? 'Meta de hoje da rede' : R.objDes ? 'Meta de hoje (desafio)' : 'Meta de hoje', 'metaLoja'));
      const c = el('div', 'ag-card'), l1 = el('div', 'ag-ml'); l1.append(el('b', '', rs(R.vendido || 0).replace(/,\d\d$/, '')), el('span', 'p ' + k, R.meta ? pc(R.pct) + (R.fechaPct != null && !INI.encerrado ? ' · no ritmo fecha em ' + pc(R.fechaPct) : '') : 'sem meta lançada')); c.append(l1);
      if (R.meta) { const bar = el('div', 'ag-bar'), f = el('i'); f.style.width = Math.min(100, Math.round((R.pct || 0) * 100)) + '%'; f.className = k; bar.append(f); c.append(bar); const fal = Math.max(0, R.meta - (R.vendido || 0)); c.append(el('div', 'sm', (R.objDes ? '✅ meta do mês batida · agora rumo à meta desafio · ' : '') + (fal ? 'faltam ' + rs(fal) : '✅ meta do dia batida'))); }
      c.id = 'ag-meta'; onlMesHoje_(c); c.addEventListener('click', verResultados); box.append(c);
    }
    if (S.cargo !== 'ADMIN') jogoCard_(box); else jogoCardRede_(box);
    atalhosHoje_(box, tit);
  }
}
// 🛍️ online do mês no card da meta de hoje (gerente e administração) — busca o mês uma vez a cada 10 min
const ONM = { t: 0, r: null, ld: false, k: '' };
function onlMesHoje_(c) {
  const pinta = () => { const ls = (ONM.r && ONM.r.lojas) || []; const on = ls.reduce((a, l) => a + (l.online || 0), 0), mt = ls.reduce((a, l) => a + (l.metaOnline || 0), 0); if (!mt || !c.isConnected) return; const o = c.querySelector('.ag-onl') || el('div', 'ag-onl'); o.replaceChildren();
    const l1 = el('div', 'ag-ml'), p = on / mt; l1.append(el('span', 'onl-t', 'Online no mês'), el('span', 'p', pc(p))); const v = el('div'); v.append(el('b', '', rs(on).replace(/,\d\d$/, '')), el('span', 'sm', ' de ' + rs(mt).replace(/,\d\d$/, '')));
    const bar = el('div', 'ag-bar'), f = el('i'); f.style.width = Math.min(100, Math.round(p * 100)) + '%'; bar.append(f); const rt = Math.max.apply(null, [0].concat(ls.map((l) => l.restam || 0)));
    o.append(l1, v, bar, el('div', 'sm', on >= mt ? '✅ meta online batida' : 'faltam ' + rs(mt - on) + (rt ? ' · cerca de ' + rs((mt - on) / rt) + ' por dia' : ''))); c.append(o); };
  const l0 = (INI && INI.lojas) || [], lj = l0.length === 1 ? l0[0].loja : S.cargo === 'ADMIN' ? 'TODAS' : (S.lojas || [])[0] || 'TODAS';
  if (ONM.r && ONM.k === lj && Date.now() - ONM.t < 600000) { pinta(); return; } if (ONM.ld) return; ONM.ld = true;
  google.script.run.withSuccessHandler((r) => { ONM.r = r; ONM.k = lj; ONM.t = Date.now(); ONM.ld = false; c = $('ag-meta') || c; pinta(); }).withFailureHandler(() => { ONM.ld = false; }).metas(S.token, lj, 'mes', '', '');
}
function abrirCart_() { mudarAba('dia'); setTimeout(() => { const c = $('cart'); if (c) { c.open = true; c.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }, 250); }
function abrirCk_() { mudarAba(casaAba_()); setTimeout(() => { const c = $('ck'); if (c) { c.open = true; c.scrollIntoView({ behavior: 'smooth', block: 'center' }); } }, 250); }
// ---------- atalhos dentro da fila: estoque, cashback, anotar cliente e meta sem sair da tela ----------
let VEZ_POS = null, VEZ_FECHA = null;
function desenharFerrFila_(naFilaOuDentro) {
  const bh = $('b-hist'); if (bh) { bh.classList.toggle('hide', !(S && chefe() && !telaLoja())); if (!bh._ok) { bh._ok = 1; bh.addEventListener('click', () => abrirHistoricoFila(loja, diaISO(0))); } }
  const box = $('fila-ferr'); if (!box) return;
  const mostra = S && !chefe() && S.cargo !== 'AUXILIAR' && S.cargo !== 'ESTOQUISTA' && !telaLoja();
  box.classList.toggle('hide', !mostra); if (!mostra) return; if (!box.childElementCount) {
  const itens = [['💜', 'Cliente', () => true, () => conhecerCliente(false)], ['🔎', 'Estoque', () => !$('tab-est').classList.contains('hide'), abrirEstoqueFila], ['💳', 'Cashback', () => abaVisivel_('cb'), abrirCashback], ['📲', 'Anotar cliente', () => true, () => anotarCliente('', '', 3)], ['🎯', 'Minha meta', () => true, abrirMetaFila]];
  itens.forEach(([ic, nm, ok, fn]) => { const b = el('button', 'ff'); b.type = 'button'; b.append(el('i', '', ic), document.createTextNode(nm)); b.dataset.ok = ''; b.addEventListener('click', fn); b._ok = ok; box.append(b); }); }
  [...box.children].forEach((b) => b.classList.toggle('hide', !b._ok()));
}
function abrirEstoqueFila() {
  abrirDet('🔎 Estoque', (b, mv) => { ['es-busca', 'es-zl', 'es-tit', 'es-res'].forEach((id) => { const n = mv(id); if (n) b.append(n); }); setTimeout(() => { try { $('es-q').focus(); } catch (e) {} }, 200); });
}
function abrirMetaFila() {
  abrirDet('🎯 Minha meta', (b) => {
    const m = $('eu-meta'); if (m && !m.classList.contains('hide') && m.textContent.trim()) { const c = el('div', 'card'); c.append(...[...m.childNodes].map((n) => n.cloneNode(true))); b.append(c); }
    else b.append(el('div', 'card', 'A sua meta de hoje aparece aqui assim que a gerente lançar as metas do mês.'));
    const mh = (E && E.hoje && E.hoje.meu) || null; if (mh) b.append(el('div', 'card sm', 'Hoje na fila: ' + (mh.at || 0) + ' atendimentos · ' + (mh.v || 0) + ' vendas' + (mh.rs ? ' · ' + rs(mh.rs) : '')));
    const bt = el('button', 'btn big', 'Ver todas as metas'); bt.addEventListener('click', () => { const d = $('det'); if (d) d.querySelector('.dhead button').click(); mudarAba('meta'); }); b.append(bt);
  });
}
// faixa no topo das telas abertas a partir da fila: posição sempre à vista; chegou a vez → vibra, avisa e fecha em 5 s
function vezNoDet_(e, naFila, at) {
  if (!S || !e) return; const eu = S.usuario;
  naFila = naFila || (e.fila || []).find((x) => x.usuario === eu); at = at || (e.atendendo || []).find((x) => x.usuario === eu);
  const pos = naFila ? naFila.pos : null, antes = VEZ_POS; VEZ_POS = pos;
  const d = $('det'), fx = $('det-vez'); if (!d || !d.dataset.fila || !fx) return;
  fx.replaceChildren(); fx.className = 'det-vez';
  const volta = el('button', 'x', 'Voltar à fila'); volta.addEventListener('click', () => { const dd = $('det'); if (dd) dd.querySelector('.dhead button').click(); });
  const tx = el('div');
  if (pos === 1) {
    fx.classList.add('sua'); tx.append(el('b', '', '🙋‍♀️ É a sua vez!'), el('div', 'sm', 'a consulta fecha em 5 s')); fx.append(tx, volta);
    if (antes !== 1 && !VEZ_FECHA) { try { navigator.vibrate && navigator.vibrate([300, 150, 300]); } catch (x) {} VEZ_FECHA = setTimeout(() => { VEZ_FECHA = null; const dd = $('det'); if (dd && dd.dataset.fila) dd.querySelector('.dhead button').click(); }, 5000); }
    return;
  }
  const quem = (e.atendendo || []).filter((x) => x.usuario !== eu).map((x) => primeiroNome(x.nome)).slice(0, 2);
  tx.append(el('b', '', at ? 'Você está atendendo' : pos ? 'Você é a ' + pos + 'ª da vez' : 'Você está fora da fila'), el('div', 'sm', at ? 'encerre o atendimento na fila quando terminar' : pos === 2 && (e.fila || [])[0] ? primeiroNome(e.fila[0].nome) + ' é a próxima… depois é você' : quem.length ? quem.join(' e ') + ' atendendo agora' : ''));
  fx.append(tx, volta);
}
// ---------- peças vendidas no dia (administração) ----------
const PV2 = { loja: 'TODAS', dia: '', filtro: '' };
function abrirPecasVendidas() { abrirDet('🛍️ Peças vendidas', (b) => pecasVendidasUI(b)); }
function pecasVendidasUI(b) {
  b.replaceChildren(); const hj = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10), dia = PV2.dia && PV2.dia < hj ? PV2.dia : hj;
  const topo = el('div'); topo.style.cssText = 'display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:6px';
  const sl = el('select'); [['TODAS', 'Rede inteira']].concat((S.lojas || []).filter((l) => l !== 'TODAS').map((l) => [l, l])).forEach(([v, t]) => { const o = el('option', '', t); o.value = v; if (v === PV2.loja) o.selected = true; sl.append(o); }); sl.addEventListener('change', () => { PV2.loja = sl.value; PV2.filtro = ''; pecasVendidasUI(b); });
  const mv = (n) => { const t = new Date(dia + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + n); const x = t.toISOString().slice(0, 10); PV2.dia = x >= hj ? '' : x; PV2.filtro = ''; pecasVendidasUI(b); };
  const nav = el('div'); nav.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%';
  const a = el('button', 'btn sm', '← Dia anterior'), lb = el('b', '', dia === hj ? 'Hoje' : dia.slice(8, 10) + '/' + dia.slice(5, 7)), p = el('button', 'btn sm', 'Próximo dia →'); a.addEventListener('click', () => mv(-1)); p.addEventListener('click', () => mv(1)); if (dia === hj) p.style.visibility = 'hidden';
  nav.append(a, lb, p); topo.append(sl, nav); b.append(topo);
  const box = el('div'); box.append(el('div', 'sub', 'Buscando as vendas do dia no USE… (a primeira vez do dia pode levar alguns segundos)')); b.append(box);
  google.script.run.withSuccessHandler((r) => { if (!box.isConnected) return; box.replaceChildren();
    const k = el('div', 'pv-kpi'); [[r.pecas, 'peças'], [rs(r.valor), 'vendido'], [r.modelos, 'modelos']].forEach(([v, t]) => { const d = el('div'); d.append(el('b', '', String(v)), el('span', '', t)); k.append(d); }); box.append(k);
    if (r.loja === 'TODAS') { const ls = Object.keys(r.porLoja || {}).filter((l) => r.porLoja[l].pecas || r.porLoja[l].erro); if (ls.length) { const c = el('div', 'sub'); c.style.margin = '4px 0 8px'; c.textContent = ls.map((l) => l + ': ' + (r.porLoja[l].erro ? 'sem dados' : r.porLoja[l].pecas + ' pç · ' + rs(r.porLoja[l].valor))).join(' · '); box.append(c); } }
    if (!r.lista.length) { box.append(el('div', 'card', 'Nenhuma peça vendida neste dia.')); return; }
    const NOMES = { nov_bem: '🆕🔥 Novidades vendendo bem', nov: '🆕 Novidades', parada: '💤 Estavam paradas', campea: '🔥 Campeãs da semana', lenta: '🐢 Saída lenta', esgotou: '⚠️ Esgotaram', baixo: '⚠️ Estoque baixo' };
    const ch = el('div'); ch.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 10px';
    const chip = (key, txt) => { const x = el('button', 'btn sm', txt); if (PV2.filtro === key) { x.style.background = 'var(--pri,#6e2349)'; x.style.color = '#fff'; } x.addEventListener('click', () => { PV2.filtro = PV2.filtro === key ? '' : key; desenha(); }); return x; };
    const desenha = () => { ch.replaceChildren(chip('', 'Todas (' + r.lista.length + ')')); Object.keys(NOMES).filter((x) => r.cont[x]).forEach((x) => ch.append(chip(x, NOMES[x] + ' (' + r.cont[x] + ')')));
      lst.replaceChildren(); r.lista.filter((x) => !PV2.filtro || x.tags.some((t) => t[0] === PV2.filtro)).forEach((x) => { const c = el('div', 'card'); c.style.cssText = 'padding:10px 12px;margin-bottom:8px';
        const h = el('div'); h.style.cssText = 'display:flex;justify-content:space-between;gap:8px;align-items:baseline'; h.append(el('b', '', x.nome + ' · ref ' + x.ref), el('b', '', x.q + (x.q > 1 ? ' peças' : ' peça'))); c.append(h);
        const tg = el('div'); tg.style.cssText = 'display:flex;flex-wrap:wrap;gap:4px;margin:4px 0'; x.tags.forEach((t) => { const s2 = el('span', 'badge', t[1]); tg.append(s2); }); if (x.tags.length) c.append(tg);
        const linhas = [rs(x.v) + ' vendido', 'semana: ' + x.semana + ' pç', 'estoque agora: ' + x.estoque + (x.entrou30 ? ' · entraram ' + x.entrou30 + ' em 30 dias' : '')];
        if (r.loja === 'TODAS') linhas.push(Object.keys(x.lojas).map((l) => l + ' ' + x.lojas[l]).join(' · '));
        if (x.cores.length || x.tams.length) linhas.push([x.cores.join(', '), x.tams.length ? 'tam ' + x.tams.join(', ') : ''].filter(Boolean).join(' · '));
        linhas.forEach((t) => c.append(el('div', 'sub', t))); lst.append(c); }); };
    const lst = el('div'); box.append(ch, lst); desenha();
    box.append(el('div', 'nota', 'Como a peça é classificada: Novidade = entrou na loja nos últimos 30 dias e não vendia antes (vendendo bem = 4 ou mais na semana). Estava parada = nenhuma venda nos 60 dias anteriores. Campeã = 6 ou mais na semana. Saída lenta = até 2 vendas em 60 dias. O estoque é o de agora.'));
  }).withFailureHandler((e) => { if (box.isConnected) box.replaceChildren(el('div', 'card', '⚠️ ' + amigavel((e && e.message) || String(e)))); }).pecasVendidas(S.token, PV2.loja, dia === hj ? '' : dia);
}
function desenharCards() {
  const box = $('i-cards'); if (!box || !INI) return; const r = INI, R = r.rede; box.replaceChildren();
  const card = (cls, dt, dt2, fn) => { const c = el('div', 'dc ' + (cls || '')), t = el('div', 'dt'); const s1 = el('span', '', dt), q = ajudaQ(dt); if (q) s1.append(q); t.append(s1, el('span', '', dt2 || 'ver ›')); c.append(t); if (fn) c.addEventListener('click', fn); box.append(c); return c; };
  // 🛍️ peças vendidas no dia (administração): abre a lista geral ou por loja
  if (S.cargo === 'ADMIN') { const pc = card('full', '🛍️ Peças vendidas no dia', 'ver ›', () => abrirPecasVendidas()); pc.append(el('div', 'sm', 'O que saiu hoje (ou em outro dia), na rede ou por loja: novidades vendendo bem, peças que estavam paradas, campeãs e o que está acabando.')); }
  const serieTot = r.serie && r.serie.dias.length ? r.serie.dias.map((_, i) => Object.keys(r.serie.lojas).reduce((a, l) => a + (r.serie.lojas[l][i] || 0), 0)) : [];
  const metaDiaTot = r.serie ? Object.keys(r.serie.metaDia).reduce((a, l) => a + (r.serie.metaDia[l] || 0), 0) : 0;
  // 1. resultado do mês
  const k = nivelCor(R.fechaPct, R.pct), h = card('full', r.multi ? 'Rede no período' : 'Loja no período', 'detalhar ›', () => abrirDet(r.multi ? 'Resultado da rede' : 'Resultado da loja', (b, mv) => {
    const top = el('div', 'card'), hh = el('div'); hh.style.cssText = 'display:flex;gap:16px;align-items:center';
    const tx = el('div'); tx.append(el('div', 'sm', 'Vendido'), el('div', 'big', rs(R.vendido)), el('div', 'sm', 'de ' + rs(R.meta) + (R.fecha != null ? ' · no ritmo fecha em ' + rs(R.fecha) : ''))); hh.append(ring(R.pct, 110, COR[k]), tx); top.append(hh); b.append(top);
    if (serieTot.length && (r.serie.dias || []).length > 1) { const c = el('div', 'card'); c.append(el('b', '', '📊 Vendas por dia'), el('div', 'sm', 'barra verde = dia acima da meta diária (linha laranja)'), barrasDia(r.serie.dias, serieTot, metaDiaTot, 140, true)); b.append(c); }
    { const tv = tabelaVendedoras((r.equipe || []), r.multi); if (tv) b.append(tv); }
    mv('i-res'); b.append($('i-res')); [ 'm-lojas-box', 'i-nota'].forEach((id) => { const n = mv(id); if (n) b.append(n); });
  }));
  const hr = el('div', 'hero'), tx = el('div', 'tx'); tx.append(el('div', 'big', rs(R.vendido)), el('div', 'sm', 'de ' + rs(R.meta) + ' · faltam ' + rs(Math.max(0, (R.meta || 0) - (R.vendido || 0)))));
  if (R.metaPlan) tx.append(el('div', 'sm', '🎯 meta = objetivo do dia (o mesmo do cartão da manhã) · planejado para hoje: ' + rs(R.metaPlan)));
  if (R.fechaPct != null && !r.encerrado) tx.append(el('span', 'pill ' + k, (R.fechaPct >= 1 ? '🚀 ' : k === 'r' ? '⚠️ ' : '') + 'no ritmo fecha em ' + pc(R.fechaPct)));
  if (R.comp) tx.append(el('div', 'sm', (R.comp.var >= 0 ? '▲ ' : '▼ ') + PCT.format(Math.abs(R.comp.var)) + ' vs mesmo período do mês passado'));
  hr.append(ring(R.pct, 92, COR[k]), tx); h.append(hr); if (serieTot.length > 1) { const m = barrasDia(r.serie.dias, serieTot, metaDiaTot, 46); m.style.marginTop = '10px'; h.append(m); }
  // 2. lojas
  if (r.multi) r.lojas.forEach((l) => {
    const kl = nivelCor(l.fechaPct, l.pct), c = card('', l.loja, l.nivel ? (l.nivel > 1 ? '🔴' : '🟡') : '🟢', () => detLoja(l));
    const lj = el('div', 'lj'), t = el('div'); t.append(el('div', 'nm', rsK(l.vendido)), el('div', 'sm', l.fechaPct != null ? 'fecha em ' + pc(l.fechaPct) : 'de ' + rsK(l.meta))); lj.append(ring(l.pct, 54, COR[kl]), t); c.append(lj);
    { const sl = r.serie && r.serie.lojas[l.loja]; // gráfico por dia só faz sentido com mais de um dia; num dia só mostra quanto falta
      if (sl && sl.length > 1) { const m = barrasDia(r.serie.dias, sl, r.serie.metaDia[l.loja], 26); m.style.marginTop = '8px'; c.append(m); }
      else if (l.meta) { const f = (l.meta || 0) - (l.vendido || 0), d = el('div', 'sm', f > 0 ? 'faltam ' + rs(f) : '✅ meta batida' + (f < 0 ? ' · +' + rs(-f) : '')); d.style.cssText = 'margin-top:8px;font-weight:600;color:' + (f > 0 ? 'var(--warn)' : 'var(--ok)'); c.append(d); } }
  });
  // 3. ritmo de hoje
  if (RIT && RIT.lojas && RIT.lojas.length) {
    const c = card(r.multi ? 'meio' : '', '⏱️ Ritmo de hoje', 'até ' + RIT.quando, () => abrirDet('Ritmo de hoje', (b, mv) => b.append(mv('i-ritmo-box'))));
    RIT.lojas.forEach((l) => { const rr = el('div', 'mini-r'), t = el('div', 'tr'), i = el('i'), cor = { ok: COR.g, atencao: COR.y, atras: COR.r }[l.status] || COR.n; i.style.width = (l.normal ? Math.min(100, l.vendasHoje / l.normal * 100) : 0) + '%'; i.style.background = cor; t.append(i); rr.append(el('div', 'nm', r.multi ? l.loja : 'vendas'), t, el('div', 'v', String(l.vendasHoje))); c.append(rr); });
  }
  // 4. fila
  { const c = card(r.multi ? 'meio' : '', '👥 Fila', '', () => abrirDet('Fila e conversão', (b, mv) => {
      const f = el('div', 'card'); f.append(el('b', '', 'Do atendimento à venda')); const fu = el('div', 'funil'), a = el('div', '', R.at + ' atendimentos'), v = el('div', '', R.v + ' vendas · ' + pc(R.conv)); a.style.cssText = 'background:#8c7bb0;width:100%'; v.style.cssText = 'background:#1e7a46;width:' + Math.max(25, (R.conv || 0) * 100) + '%'; fu.append(a, v); f.append(fu, el('div', 'sm', 'Vendas do caixa que passaram pela fila: ' + pc(R.pctFila) + ' · perdas estimadas: ' + rs(R.perdasR$))); b.append(f);
      if (r.multi) { const cc = el('div', 'card'); cc.append(el('b', '', 'Conversão por loja')); cc.append(linhasPct(r.lojas.map((l) => ({ rot: l.loja, pct: l.conv, fechaPct: l.conv != null ? l.conv / 0.5 : null })))); b.append(cc); }
      const n = mv('i-lojas-box'); if (n && r.multi) b.append(n); const at = mv('i-att-box'); if (at && r.multi) b.append(at);
    }));
    c.append(el('div', 'big', pc(R.conv)), el('div', 'sm', 'conversão · ' + R.at + ' atend.'));
    const fu = el('div', 'funil'), a = el('div', '', 'pela fila ' + pc(R.pctFila)); a.style.cssText = 'background:#8c7bb0;width:' + Math.max(40, Math.min(100, (R.pctFila || 0) * 100)) + '%'; fu.append(a); c.append(fu);
    if (R.perdasR$) c.append(el('div', 'sm', '~' + rsK(R.perdasR$) + ' em perdas'));
  }
  // 4b. conferência fila × USE
  { const c = card(r.multi ? 'meio' : '', '🔎 Conferência', 'abrir ›', abrirConferencia); c.id = 'i-conf'; c.append(el('div', 'sm', 'Vendas do USE (loja física) × "Vendeu" marcado na fila, por vendedora.'), el('div', 'big', '🧾 × 👥')); c.lastChild.style.fontSize = '22px'; }
  // 5. por que não vendemos
  if (r.perdasMotivos && r.perdasMotivos.length) { const c = card(r.multi ? 'meio' : '', '💸 Por que não vendemos', '', () => abrirDet('Por que não vendemos', (b, mv) => { b.append(mv('i-mot-box')); if (r.procurados && r.procurados.length) { const p = el('div', 'card'); p.append(el('b', '', '🛍️ O que procuraram e não acharam')); r.procurados.slice(0, 8).forEach((x) => p.append(el('div', 'sm', x.produto + ' · ' + x.n + 'x'))); b.append(p); } })); c.append(donut(r.perdasMotivos.slice(0, 3), 80)); }
  // 7. fechamento do mês anterior (primeira semana do mês)
  if (new Date().getDate() <= 7 && $('i-per').value === 'mes') {
    const nm = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'][(new Date().getMonth() + 11) % 12];
    const c = card('full', '📅 Fechamento de ' + nm, 'abrir ›', () => abrirFechamento(nm)); c.append(el('div', 'sm', 'O resumo do mês que passou: resultado, ranking das lojas, destaques da equipe. Dá para salvar em PDF e apresentar na reunião.')); box.insertBefore(c, box.children[1]);
  }
  // a reposição de hoje fica na aba Estoque (não aparece mais aqui)
  // 7. avaliações das clientes (destaque)
  cardAvaliacoes(box);
  // 6. equipe
  if (r.equipe && r.equipe.length) {
    const eq = r.equipe.filter((x) => x.meta).sort((a, b) => (b.pct || 0) - (a.pct || 0));
    const c = card(r.multi ? 'meio' : '', '🏅 Equipe', r.precisam.length ? r.precisam.length + ' precisam de você' : '', () => abrirDet('Equipe', (b, mv) => { const cc = el('div', 'card'); cc.append(el('b', '', '% da meta de cada consultora'), el('div', 'sm', 'verde: no ritmo da meta · laranja: perto · vermelho: precisa de ajuda')); cc.append(linhasPct(eq.map((x) => ({ rot: primeiroNome(x.nome) + (r.multi ? ' · ' + x.loja.slice(0, 3) : ''), pct: x.pct, fechaPct: x.fechaPct })))); b.append(cc); const mp = mapaEquipe(r.equipe); if (mp) b.append(mp); ['i-prec-box', 'm-equipe-box'].concat(S.cargo === 'ADMIN' ? [] : ['m-eu']).forEach((id) => { const n = mv(id); if (n) b.append(n); }); }));
    eq.slice(0, 3).forEach((x, i) => { const rr = el('div', 'mini-r'), t = el('div', 'tr'), ii = el('i'); ii.style.width = Math.min(100, (x.pct || 0) * 100) + '%'; ii.style.background = COR[nivelCor(x.fechaPct, x.pct)]; t.append(ii); rr.append(el('div', 'nm', ['🥇', '🥈', '🥉'][i] + ' ' + primeiroNome(x.nome)), t, el('div', 'v', pc(x.pct))); c.append(rr); });
  }
}
// ⭐ avaliações das clientes em destaque (cards do Início e de Metas)
function cardReposicao(box) {
  const c = el('div', 'dc full'); c.append(el('div', 'sub', '🔄 Carregando a reposição de hoje…')); if (box.children.length > 1) box.insertBefore(c, box.children[1]); else box.append(c); // logo no topo do Início
  google.script.run.withSuccessHandler((r) => {
    c.replaceChildren(); const ls = ((r && r.lojas) || []).filter((x) => !x.fechada && !x.erro); if (!ls.length) { c.remove(); return; }
    const t = el('div', 'dt'); t.append(el('span', '', '🔄 Reposição de hoje'), el('span', '', 'abrir ›')); c.append(t); c.style.cursor = 'pointer'; c.addEventListener('click', () => abrirReposicao());
    ls.forEach((x) => {
      const w = el('div'); w.style.cssText = 'margin-top:10px'; const base = x.total || 0, feitas = x.feitas + x.sem, pc = base ? feitas / base : 1;
      const h = el('div'); h.style.cssText = 'display:flex;justify-content:space-between;gap:8px;font-size:14px'; h.append(el('b', '', ls.length > 1 || (S.lojas || []).length > 1 ? x.loja : 'Peças vendidas hoje'), el('span', '', base ? x.feitas + ' de ' + base + ' repostas' + (x.sem ? ' · ' + x.sem + ' sem peça' : '') : 'nenhuma venda hoje ainda'));
      const bar = el('div'); bar.style.cssText = 'height:10px;border-radius:5px;background:#f6ebf0;margin-top:5px;overflow:hidden;display:flex'; const f1 = el('div'), f2 = el('div');
      f1.style.cssText = 'height:100%;background:#1e7a46;width:' + (base ? Math.round(x.feitas / base * 100) : 0) + '%'; f2.style.cssText = 'height:100%;background:#e8a29a;width:' + (base ? Math.round(x.sem / base * 100) : 0) + '%'; bar.append(f1, f2);
      w.append(h, bar);
      const st = el('div', 'sm'); st.style.marginTop = '4px'; st.textContent = (x.pendentes ? '⏳ ' + x.pendentes + ' para repor agora' : base ? '✅ tudo reposto' : '') + (x.ultima ? ' · última às ' + x.ultima.quando.slice(11, 16) + ' (' + x.ultima.nome + ')' : '') + (base && pc >= 1 ? '' : ''); w.append(st);
      if (x.slots.length) { const sl = el('div'); sl.style.cssText = 'display:flex;gap:4px;flex-wrap:wrap;margin-top:6px';
        const mn_ = (h) => +String(h).slice(0, 2) * 60 + +String(h).slice(3, 5);
        x.slots.forEach((z) => { if (z.st === 'pendente' && x.agora && mn_(x.agora) - mn_(z.hora) < 30) z.st = 'aguarda'; // 30 min de tolerância (mesmo prazo do alerta de atraso para a gerente)
          const ch = el('span', 'sm', z.hora + ' ' + z.nome + ' ' + (z.st === 'feito' ? '✅ ' + z.quando : z.st === 'outra' ? '☑️ ' + z.por + ' fez' : z.redir ? '➡️ com ' + z.redir : z.st === 'pendente' ? '⚠️ não fez' : z.st === 'aguarda' ? '⏳ aguardando' : '🕘')); ch.style.cssText = 'padding:3px 8px;border-radius:12px;background:' + (z.st === 'feito' ? '#e8f4ec' : z.st === 'pendente' && !z.redir ? '#fdecea' : '#f3efe9'); sl.append(ch);
          if (z.st === 'pendente' && !z.redir && x.temEstoquista) { const bt = el('button', 'btn sm pri', '➡️ Passar para a estoquista'); bt.addEventListener('click', (ev) => { ev.stopPropagation(); bt.disabled = true; google.script.run.withSuccessHandler((q) => { toast('Reposição das ' + z.hora + ' enviada para ' + q.para + ' ✅'); z.redir = q.para; bt.remove(); ch.textContent = z.hora + ' ' + z.nome + ' ➡️ com ' + q.para; ch.style.background = '#f3efe9'; }).withFailureHandler((e) => { bt.disabled = false; toast((e && e.message) || 'erro'); }).reposicaoRedirecionar(S.token, x.loja, z.hora); }); sl.append(bt); } }); w.append(sl); }
      else w.append(el('div', 'sm', '👤 Sem escala de reposição — monte na tela de Reposição.'));
      if ((x.sessoes || []).length) { const hs = el('div'); hs.style.cssText = 'margin-top:6px;border-top:1px dashed var(--line);padding-top:6px'; hs.append(el('div', 'sm', '📋 Reposições feitas hoje'));
        x.sessoes.forEach((z) => hs.append(el('div', 'sm', '• ' + (z.ini === z.fim ? z.ini : z.ini + '–' + z.fim) + ' · ' + z.nome + ' · ' + z.feitas + (z.feitas === 1 ? ' peça reposta' : ' peças repostas') + (z.sem ? ' · ' + z.sem + ' sem peça' : '')))); w.append(hs); }
      else if (base) w.append(el('div', 'sm', '📋 Nenhuma reposição feita ainda hoje.'));
      w.addEventListener('click', (ev) => { ev.stopPropagation(); abrirReposicao(false, x.loja); }); c.append(w);
    });
  }).withFailureHandler(() => c.remove()).reposicaoPainel(S.token);
}
const ALB_CAPAS = { p1: 'linear-gradient(135deg,#f6c1d6,#c9a7e8 60%,#9fc3e8)', p2: 'linear-gradient(135deg,#ffd29d,#f59b7c)', p3: 'linear-gradient(135deg,#a8e6cf,#5fb4a2)' }, ALB_CORES = ['#6e2349', '#d6497f', '#e8862a', '#1e7a46', '#1d5fa8', '#3a3a3a'];
// 💜 perfil = álbum de recordações: medalhas, elogios das clientes, posts e recados de carinho da equipe
function abrirPerfil(usuario) {
  abrirDet(usuario === S.usuario ? '📌 Meu Mural' : '📌 Mural', (b) => {
    b.append(el('div', 'sub', 'Carregando…'));
    const pinta = (r) => { b.replaceChildren(); const es = r.estilo || {}, cor = es.cor || '#e8862a';
      b.style.setProperty('--alb', cor); b.classList.add('pf-box');
      const cp = el('div', 'pf-capa'); if (ALB_CAPAS[es.capa]) cp.style.background = ALB_CAPAS[es.capa]; else if (es.capa) { const i = el('img'); i.src = es.capa; i.referrerPolicy = 'no-referrer'; cp.append(i); } else cp.style.background = ALB_CAPAS.p1;
      if (r.eu) { const eb = el('button', 'pf-ed', '✏️ Enfeitar meu mural'); eb.type = 'button'; eb.addEventListener('click', () => enfeitar(r)); cp.append(eb); } b.append(cp);
      const h = el('div', 'pf-h'); const ft = avatar(r.foto, r.nome); ft.classList.add('pf-av'); h.append(ft, el('b', '', primeiroNome(r.nome)), el('div', 'sm', r.cargo + ' · ' + r.loja)); if (r.casa) { const cs = el('div', 'pf-casa' + (r.casa.niver ? ' niver' : '')); cs.append(el('b', '', r.casa.niver ? '🎉 Hoje faz ' + r.casa.anos + (r.casa.anos > 1 ? ' anos' : ' ano') + ' de Amorata!' : '🏠 ' + r.casa.texto + ' de Amorata'), el('span', '', 'desde ' + r.casa.desde)); h.append(cs); }
      if (r.podeAdm) { const ad = el('button', 'pf-adm', r.casa ? '📅 alterar admissão' : '📅 definir data de admissão'); ad.type = 'button'; ad.addEventListener('click', () => { const i = el('input'); i.type = 'date'; if (r.casa) i.value = r.casa.desde.split('/').reverse().join('-'); const ok = el('button', 'btn sm pri', 'Salvar'); ok.addEventListener('click', () => { if (!i.value) return; ok.disabled = true; rodar('definirAdmissao', [S.token, r.usuario, i.value], pinta, () => { ok.disabled = false; }); }); ad.replaceWith(el('div', 'pf-admf'), ); h.querySelector('.pf-admf').append(i, ok); }); h.append(ad); }
      if (es.frase) h.append(el('div', 'pf-frase', '“' + es.frase + '”'));
      const st = el('div', 'pf-st'); [[r.posts.length, 'posts'], [r.medalhas.length, 'medalhas'], [r.cinco, 'avaliações 5★']].forEach(([n, l]) => { const d = el('div'); d.append(el('b', '', String(n)), el('span', '', l)); st.append(d); }); h.append(st);
      if (r.medalhas.length) { const md = el('div', 'pf-med'); r.medalhas.slice(0, 3).forEach((m) => md.append(el('span', '', m.ic + ' ' + m.nome))); if (r.medalhas.length > 3) { const mx = el('span', '', '+' + (r.medalhas.length - 3)); mx.style.cursor = 'pointer'; mx.addEventListener('click', () => { md.replaceChildren(...r.medalhas.map((m) => el('span', '', m.ic + ' ' + m.nome))); }); md.append(mx); } h.append(md); }
      b.append(h);
      if (es.fixo) { const fx = el('button', 'pf-fix'); fx.type = 'button'; fx.append(el('div', 'k', '📌 ' + (r.eu ? 'MEU' : 'O') + ' MOMENTO FAVORITO')); if (es.fixo.foto) { const i = el('img'); i.src = es.fixo.foto; i.referrerPolicy = 'no-referrer'; fx.append(i); } if (es.fixo.texto) fx.append(el('div', 't', es.fixo.texto));
        fx.addEventListener('click', () => { const dd = $('det'); if (dd) dd.querySelector('.dhead button').click(); MU_FOCO = es.fixo.id; MU_ABA = 'tudo'; mudarAba('mural'); }); b.append(fx); }
      if (r.elogios.length) { b.append(el('div', 'pf-lb', 'O QUE AS CLIENTES DISSERAM')); r.elogios.forEach((x) => b.append(el('div', 'pf-elo', '“' + x.texto + '” · ' + x.quando.slice(0, 5)))); }
      if (r.posts.length) { b.append(el('div', 'pf-lb', 'PUBLICAÇÕES')); const g = el('div', 'pf-grid'); r.posts.forEach((x) => { const d = el('button', 'pg'); d.type = 'button'; if (x.foto) { const i = el('img'); i.src = x.foto; i.loading = 'lazy'; i.referrerPolicy = 'no-referrer'; d.append(i); if (x.video) d.append(el('span', 'play', '▶')); } else d.append(el('span', 'pt', x.texto || '✨'));
        d.addEventListener('click', () => { const dd = $('det'); if (dd) dd.querySelector('.dhead button').click(); MU_FOCO = x.id; MU_ABA = 'tudo'; mudarAba('mural'); }); g.append(d); }); b.append(g); }
      // deixar uma recordação
      const cx = el('div', 'card'), ta = el('textarea'); ta.maxLength = 500; ta.rows = 3; ta.placeholder = r.eu ? 'Guarde um momento especial no seu mural…' : 'Deixe um recado de carinho para ' + primeiroNome(r.nome) + ' 💜';
      let foto = null; const fi = el('input'); fi.type = 'file'; fi.accept = 'image/*'; fi.className = 'hide'; const fb = el('button', 'btn sm', '📷 Foto'), pv = el('img'); pv.className = 'hide'; pv.style.cssText = 'width:100%;border-radius:10px;margin-top:6px';
      fb.addEventListener('click', () => fi.click()); fi.addEventListener('change', async () => { const f = fi.files[0]; if (!f) return; try { foto = await comprimir(f, 1100, 0.78, false); pv.src = foto; pv.classList.remove('hide'); } catch (x) { toast(x.message); } });
      const ok = el('button', 'btn pri', '💌 Publicar no mural'); const ln = el('div'); ln.style.cssText = 'display:flex;gap:8px;justify-content:space-between;margin-top:8px'; ln.append(fb, ok);
      ok.addEventListener('click', () => { const t = ta.value.trim(); if (!t && !foto) { toast('Escreva uma mensagem ou escolha uma foto 💜'); return; } ok.disabled = true; ok.textContent = 'Publicando…';
        rodar('deixarRecordacao', [S.token, r.usuario, t, foto], (x) => { toast('Recado publicado 💜'); pinta(x); }, () => { ok.disabled = false; ok.textContent = '💌 Publicar no mural'; }); });
      cx.append(ta, fi, pv, ln); cx.classList.add('hide'); b.append(el('div', 'pf-lb', '💌 RECADOS' + (r.recordacoes.length ? ' · ' + r.recordacoes.length : '')));
      const abre = el('button', 'btn pri pf-abre', r.eu ? '💌 Guardar um momento no meu mural' : '💌 Deixar um recado para ' + primeiroNome(r.nome)); abre.addEventListener('click', () => { abre.classList.add('hide'); cx.classList.remove('hide'); ta.focus(); }); b.append(abre, cx);
      if (!r.recordacoes.length) b.append(el('div', 'sub', r.eu ? 'Ainda não tem recados. Quando alguém deixar um recado de carinho, ele aparece aqui 💜' : 'Seja a primeira a deixar um recado de carinho 💜'));
      if (r.recordacoes.length) {  r.recordacoes.forEach((x) => { const c = el('div', 'pf-rec'), cab = el('div', 'cab'); const t = el('div'); t.append(el('b', '', x.de), el('span', 'sm', ' · ' + String(x.quando).slice(0, 5))); cab.append(avatar(x.avatar, x.de), t);
        if (x.podeApagar) { const ap = el('button', 'btn sm', '🗑'); ap.style.marginLeft = 'auto'; ap.addEventListener('click', () => escolher('Apagar este recado?', '', [['Apagar', 'bad', () => { fechar(); rodar('apagarRecordacao', [S.token, x.id], pinta); }]])); cab.append(ap); }
        c.append(cab); if (x.texto) c.append(el('div', 'tx', x.texto)); if (x.foto) { const i = el('img'); i.src = x.foto; i.loading = 'lazy'; i.referrerPolicy = 'no-referrer'; c.append(i); } b.append(c); }); }
    };
    // ✏️ só a dona: capa, frase, cor, 3 medalhas e o momento favorito
    const enfeitar = (r) => { const es = r.estilo || {}; let capa = es.capa && ALB_CAPAS[es.capa] ? es.capa : es.capa ? 'foto' : 'p1', capaFoto = null, cor = es.cor || '', meds = (es.medalhas || []).slice(), fixo = es.fixo ? es.fixo.id : '';
      b.replaceChildren(); const w = el('div', 'pf-edt'); w.append(el('b', 't', '✏️ Enfeitar meu mural'));
      w.append(el('div', 'pf-lb', 'FOTO DE CAPA')); const cps = el('div', 'pf-capas'), fi = el('input'); fi.type = 'file'; fi.accept = 'image/*'; fi.className = 'hide';
      const pc = () => { cps.replaceChildren(); const mf = el('button', 'cf' + (capa === 'foto' ? ' on' : ''), capaFoto || (capa === 'foto' && es.capa) ? '' : '📷 Minha foto'); mf.type = 'button'; if (capaFoto || (capa === 'foto' && es.capa)) { mf.style.backgroundImage = 'url(' + (capaFoto || es.capa) + ')'; mf.style.backgroundSize = 'cover'; } mf.addEventListener('click', () => fi.click()); cps.append(mf);
        Object.keys(ALB_CAPAS).forEach((k) => { const x = el('button', 'cf' + (capa === k ? ' on' : '')); x.type = 'button'; x.style.background = ALB_CAPAS[k]; x.addEventListener('click', () => { capa = k; pc(); }); cps.append(x); }); };
      fi.addEventListener('change', async () => { const f = fi.files[0]; if (!f) return; try { capaFoto = await comprimir(f, 1400, 0.8, false); capa = 'foto'; pc(); } catch (x) { toast(x.message); } }); pc(); w.append(cps, fi);
      w.append(el('div', 'pf-lb', 'MINHA FRASE')); const fr = el('textarea'); fr.maxLength = 120; fr.rows = 2; fr.value = es.frase || ''; fr.placeholder = 'Ex.: Apaixonada por moda e por fazer a cliente se sentir linda 💜'; w.append(fr);
      w.append(el('div', 'pf-lb', 'COR DO ÁLBUM')); const crs = el('div', 'pf-cores'); const pcr = () => { crs.replaceChildren(); ALB_CORES.forEach((c) => { const x = el('button', c === cor ? 'on' : ''); x.type = 'button'; x.style.background = c; x.addEventListener('click', () => { cor = c; pcr(); }); crs.append(x); }); }; pcr(); w.append(crs);
      if (r.medalhas.length) { w.append(el('div', 'pf-lb', '3 MEDALHAS EM DESTAQUE')); const ms = el('div', 'pf-ms'); const pm = () => { ms.replaceChildren(); r.medalhas.forEach((m) => { const x = el('button', meds.indexOf(m.k) >= 0 ? 'on' : '', m.ic + ' ' + m.nome); x.type = 'button'; x.addEventListener('click', () => { const i = meds.indexOf(m.k); if (i >= 0) meds.splice(i, 1); else { if (meds.length >= 3) meds.shift(); meds.push(m.k); } pm(); }); ms.append(x); }); }; pm(); w.append(ms); }
      if (r.posts.length) { w.append(el('div', 'pf-lb', 'MOMENTO FAVORITO (POST FIXADO)')); const g = el('div', 'pf-grid pf-esc'); const pg = () => { g.replaceChildren(); r.posts.forEach((x) => { const d = el('button', 'pg' + (x.id === fixo ? ' on' : '')); d.type = 'button'; if (x.foto) { const i = el('img'); i.src = x.foto; i.loading = 'lazy'; i.referrerPolicy = 'no-referrer'; d.append(i); } else d.append(el('span', 'pt', x.texto || '✨')); if (x.id === fixo) d.append(el('span', 'ok', '📌')); d.addEventListener('click', () => { fixo = fixo === x.id ? '' : x.id; pg(); }); g.append(d); }); }; pg(); w.append(el('div', 'sm', 'Toque num post para fixar (toque de novo para tirar).'), g); }
      const ln = el('div'); ln.style.cssText = 'display:flex;gap:8px;margin-top:16px'; const cc = el('button', 'btn', 'Cancelar'), ok = el('button', 'btn pri', 'Salvar'); ok.style.flex = '1'; ln.append(cc, ok); w.append(ln); b.append(w);
      cc.addEventListener('click', () => pinta(r));
      ok.addEventListener('click', () => { ok.disabled = true; ok.textContent = 'Salvando…'; rodar('salvarAlbum', [S.token, { capa: capa === 'foto' ? undefined : capa, capaFoto: capa === 'foto' ? capaFoto : null, frase: fr.value, cor: cor, medalhas: meds, fixo: fixo }], (x) => { toast('Mural enfeitado 💜'); pinta(x); }, () => { ok.disabled = false; ok.textContent = 'Salvar'; }); });
    };
    rodar('perfilPessoa', [S.token, usuario], pinta, (e) => b.replaceChildren(el('div', 'aviso-meta', '⚠️ ' + ((e && e.message) || e))));
  });
}
// 📈 indicadores de venda (iguais ao USE › Inteligência › Indicadores de Venda): período x mesmas semanas do ano passado
function abrirIndicadores() {
  abrirDet('📈 Indicadores de venda', (b) => {
    const f = el('div', 'filtros'), per = el('select'), lj = el('select'); [['mes', 'Mês atual'], ['hoje', 'Hoje'], ['7', 'Últimos 7 dias'], ['mes_ant', 'Mês anterior'], ['custom', 'Personalizado…']].forEach(([v, t]) => per.append(new Option(t, v)));
    const f2 = el('div', 'filtros hide'), d1 = el('input'), d2 = el('input'); d1.type = d2.type = 'date'; f2.append(d1, d2); f2.style.marginTop = '6px';
    f.append(per, lj); const out = el('div'); b.append(f, f2, out);
    const periodo = () => { const h = diaISO(0), m = h.slice(0, 8) + '01'; if (per.value === 'hoje') return [h, h]; if (per.value === '7') return [diaISO(-6), h]; if (per.value === 'mes') return [m, h];
      if (per.value === 'mes_ant') { const d = new Date(m + 'T12:00:00'); d.setDate(0); const fim = d.toISOString().slice(0, 10); return [fim.slice(0, 8) + '01', fim]; } return [d1.value || m, d2.value || h]; };
    const pct = (a, b) => (b ? (a - b) / b : null), n2 = (x) => String(Math.round(x * 100) / 100).replace('.', ',');
    const card = (L, r) => { const A = L.atual, P = L.anterior, c = el('div', 'card'); c.style.marginTop = '8px'; c.append(el('b', '', L.loja));
      const met = [['Valor vendido', A.valor, P.valor, rs], ['Vendas', A.vendas, P.vendas, String], ['Peças', A.itens, P.itens, String], ['P.A. (peças por venda)', A.vendas ? A.itens / A.vendas : 0, P.vendas ? P.itens / P.vendas : 0, n2], ['Ticket médio', A.vendas ? A.valor / A.vendas : 0, P.vendas ? P.valor / P.vendas : 0, rs], ['Preço médio da peça', A.itens ? A.valor / A.itens : 0, P.itens ? P.valor / P.itens : 0, rs]];
      met.forEach(([nm, a, p0, fm]) => { const v = pct(a, p0), ln = el('div', 'ind-l'); const ch = el('span', 'ind-p ' + (v == null ? '' : v >= 0 ? 'up' : 'dn'), v == null ? '—' : (v >= 0 ? '+' : '') + DEC1.format(v * 100) + '%');
        const tx = el('div'); tx.append(el('div', 'sm', nm), el('div', '', fm(a) + '  '), el('div', 'sm', 'ano passado ' + fm(p0))); ln.append(tx, ch); c.append(ln); });
      return c; };
    const carregar = () => { const [a, z] = periodo(); out.replaceChildren(el('div', 'sub', 'Buscando no USE… (a primeira vez de um período leva alguns segundos)'));
      rodar('indicadoresVenda', [S.token, lj.value || 'TODAS', a, z], (r) => {
        if (!lj.options.length) { if (r.opcoes.length > 1) lj.append(new Option('Todas as lojas', 'TODAS')); r.opcoes.forEach((l) => lj.append(new Option(l, l))); }
        out.replaceChildren(el('div', 'sm', isoBR(r.de) + ' a ' + isoBR(r.ate) + ' comparado com ' + isoBR(r.de0) + ' a ' + isoBR(r.ate0) + ' (mesmos dias da semana do ano passado, como no USE)'));
        if (r.total) out.append(card(r.total, r)); r.lojas.forEach((L) => out.append(card(L, r))); }, (e) => out.replaceChildren(el('div', 'aviso-meta', '⚠️ ' + ((e && e.message) || e)))); };
    per.addEventListener('change', () => { f2.classList.toggle('hide', per.value !== 'custom'); if (per.value !== 'custom') carregar(); });
    [d1, d2].forEach((x) => x.addEventListener('change', () => { if (d1.value && d2.value) carregar(); })); lj.addEventListener('change', carregar); carregar();
  });
}
// 📋 todas as avaliações em lista, com filtros (gerente e administração)
function abrirAvaliacoes() {
  abrirDet('⭐ Avaliações das clientes', (b) => {
    if (S.cargo === 'ADMIN') { const md = el('div', 'card'); md.style.cssText = 'display:flex;gap:8px;align-items:center;justify-content:space-between;margin-bottom:10px'; const tx = el('div', 'sub', 'Página do QR Code: carregando…'), bt = el('button', 'btn sm', 'Trocar'); md.append(tx, bt); b.append(md);
      const pinta = (m) => { tx.textContent = m === 'google' ? '📱 Página do QR: ⭐ Google primeiro (elogiar a consultora é opcional)' : '📱 Página do QR: consultora primeiro (Google depois)'; bt.textContent = m === 'google' ? 'Voltar como era' : 'Usar Google primeiro'; bt.onclick = () => { bt.disabled = true; rodar('avalModo', [S.token, m === 'google' ? 'app' : 'google'], (n) => { bt.disabled = false; pinta(n); toast('Página do QR atualizada ✅'); }, () => { bt.disabled = false; }); }; };
      rodar('avalModo', [S.token, null], pinta); }
    const f = el('div', 'filtros'), lj = el('select'), per = el('select'), nt = el('select'), q = el('input'), sc = el('label', 'sub');
    [['mes', 'Mês atual'], ['7', 'Últimos 7 dias'], ['30', 'Últimos 30 dias'], ['mes_ant', 'Mês anterior'], ['tudo', 'Tudo']].forEach(([v, t]) => per.append(new Option(t, v)));
    [['', 'Todas as notas'], ['5', '★★★★★ 5'], ['4', '★★★★ 4'], ['b', 'Abaixo de 4']].forEach(([v, t]) => nt.append(new Option(t, v)));
    q.type = 'search'; q.placeholder = '🔎 vendedora ou palavra do comentário'; q.style.cssText = 'width:100%;margin-top:6px';
    const cb = el('input'); cb.type = 'checkbox'; sc.append(cb, document.createTextNode(' só com comentário')); sc.style.cssText = 'display:flex;gap:6px;align-items:center;margin-top:6px';
    f.append(lj, per); const f2 = el('div', 'filtros'); f2.style.marginTop = '6px'; f2.append(nt); b.append(f, f2, q, sc); const out = el('div'); b.append(out);
    let R = null; const nrm = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const periodo = () => { const h = diaISO(0), m = h.slice(0, 8) + '01'; if (per.value === 'mes') return [m, h]; if (per.value === '7') return [diaISO(-6), h]; if (per.value === '30') return [diaISO(-29), h];
      if (per.value === 'mes_ant') { const d = new Date(m + 'T12:00:00'); d.setDate(0); const fim = d.toISOString().slice(0, 10); return [fim.slice(0, 8) + '01', fim]; } return ['', '']; };
    const desenha = () => { if (!R) return; const tq = nrm(q.value);
      const it = R.itens.filter((x) => (!nt.value || (nt.value === 'b' ? x.nota && x.nota < 4 : x.nota === +nt.value)) && (!cb.checked || x.comentario) && (!tq || nrm(x.nome + ' ' + x.comentario).indexOf(tq) >= 0));
      const notas = it.filter((x) => x.nota && x.valida).map((x) => x.nota), med = notas.length ? notas.reduce((a, x) => a + x, 0) / notas.length : null;
      out.replaceChildren(el('div', 'sm', it.length + (it.length === 1 ? ' avaliação' : ' avaliações') + (med != null ? ' · média ' + DEC1.format(med) + ' ★' : '') + (R.total > R.itens.length ? ' · mostrando as ' + R.itens.length + ' mais recentes' : '')));
      const lst = el('div', 'pv-lista'); it.slice(0, 600).forEach((x) => { const c = el('div', 'pv-it'), l1 = el('div', 'pv-l1');
        l1.append(el('b', '', x.nota ? estr(x.nota) + ' ' + x.nota : 'só a loja'), el('span', 'sm', x.quando.slice(0, 5) + ' ' + x.quando.slice(11, 16)));
        c.append(l1, el('div', 'pv-l2', [x.loja, x.nome ? 'atendida por ' + x.nome : '', x.notaLoja ? 'loja ' + x.notaLoja + '★' : ''].filter(Boolean).join(' · ')));
        if (x.comentario) { const cm = el('div', '', '“' + x.comentario + '”'); cm.style.cssText = 'font-style:italic;margin-top:4px;font-size:14px'; c.append(cm); }
        if (!x.valida) { const nv = el('div', 'sm', '⚠️ não conferida' + (x.motivo ? ': ' + x.motivo : '')); nv.style.color = 'var(--warn)'; c.append(nv); }
        lst.append(c); }); out.append(lst); };
    const carregar = () => { out.replaceChildren(el('div', 'sub', 'Carregando…')); const [a, z] = periodo();
      rodar('avaliacoesLista', [S.token, lj.value || 'TODAS', a, z], (r) => { R = r; if (!lj.options.length) { if (r.lojas.length > 1) lj.append(new Option('Todas as lojas', 'TODAS')); r.lojas.forEach((l) => lj.append(new Option(l, l))); } desenha(); }, (e) => out.replaceChildren(el('div', 'aviso-meta', '⚠️ ' + ((e && e.message) || e)))); };
    [lj, per].forEach((x) => x.addEventListener('change', carregar)); [nt, cb].forEach((x) => x.addEventListener('change', desenha)); q.addEventListener('input', desenha);
    carregar();
  });
}
function cardAvaliacoes(box, cls) {
  const c = el('div', 'dc full av-dest ' + (cls || '')); c.append(el('div', 'sub', '⭐ Carregando avaliações…')); box.append(c);
  google.script.run.withSuccessHandler((r) => {
    c.replaceChildren(); if (!r || !r.mes) { c.remove(); return; }
    const MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'], nm = MES[(+r.mes.slice(0, 2)) - 1];
    const t = el('div', 'dt'); t.append(el('span', '', r.tipo === 'eu' ? '⭐ Suas avaliações' : '⭐ Avaliações das clientes'), el('span', '', nm)); c.append(t);
    if (r.tipo !== 'eu' && chefe()) { const vb = el('button', 'btn sm', '📋 Ver todas as avaliações'); vb.style.cssText = 'margin:6px 0 4px'; vb.addEventListener('click', (ev) => { ev.stopPropagation(); abrirAvaliacoes(); }); c.append(vb); }
    const big = (m, n, rot) => { const h = el('div', 'av-big'); h.append(el('div', 'av-n', m == null ? '—' : DEC1.format(m)), el('div', 'av-st', estr(m || 0)), el('div', 'sm', n + (n === 1 ? ' avaliação' : ' avaliações') + (rot ? ' · ' + rot : ''))); return h; };
    if (r.tipo === 'eu') {
      if (!r.n) { c.append(el('div', 'sm', 'Nenhuma avaliação sua neste mês ainda. Ao fim do atendimento, convide a cliente a avaliar pelo QR code do balcão — leva 10 segundos 💜')); }
      else { c.append(big(r.media, r.n, r.cinco + ' com 5 estrelas')); }
    } else {
      if (!r.n && !(r.lojas || []).length) { c.append(el('div', 'sm', 'Nenhuma avaliação neste mês ainda. Coloque o QR code no balcão (Relatórios › Avaliações).')); }
      else {
        c.append(big(r.media, r.n, 'atendimento'));
        if ((r.lojas || []).length > 1 || ((r.lojas || [])[0] && r.lojas[0].nLoja)) { const g = el('div', 'av-lojas'); r.lojas.slice().sort((a, b) => (b.media || 0) - (a.media || 0)).forEach((l) => { const d = el('div', 'av-lj'); d.append(el('b', '', l.loja), el('div', 'av-st sm2', l.media != null ? estr(l.media) + ' ' + DEC1.format(l.media) : '—'), el('div', 'sm', l.n + ' aval.' + (l.nLoja ? ' · loja ' + DEC1.format(l.mediaLoja) + ' ★' : ''))); g.append(d); }); c.append(g); }
        if ((r.destaques || []).length) { c.append(el('div', 'av-sec', '🌟 Destaques do mês')); const g = el('div', 'av-top'); r.destaques.forEach((p, i) => { const d = el('div', 'av-p'); const a = avatar(p.foto, p.nome); d.append(el('div', 'av-md', ['🥇', '🥈', '🥉'][i]), a, el('b', '', p.nome), el('div', 'av-st sm2', estr(p.media)), el('div', 'sm', DEC1.format(p.media) + ' · ' + p.n + ' aval.' + (S.lojas.length > 1 ? ' · ' + p.loja : ''))); g.append(d); }); c.append(g); }
      }
    }
    if ((r.elogios || []).length) { c.append(el('div', 'av-sec', '💬 O que as clientes disseram')); r.elogios.forEach((e) => { const q = el('div', 'av-q', '“' + e.texto + '”'); q.append(el('span', '', (e.nota ? estr(e.nota) + ' · ' : '') + (r.tipo === 'eu' ? '' : (e.nome ? e.nome + ' · ' : '') + (S.lojas.length > 1 ? e.loja + ' · ' : '')) + e.quando)); c.append(q); }); }
    if (r.tipo !== 'eu') { c.style.cursor = 'pointer'; c.addEventListener('click', () => { mudarAba('rel'); setTimeout(() => { const b = $('r-av-box'); if (b) b.scrollIntoView({ behavior: 'smooth' }); }, 900); }); }
  }).withFailureHandler(() => c.remove()).avaliacoesResumo(S.token);
}
// mapa da equipe: conversão na fila (→) × ticket médio (↑); linhas = média do grupo
function mapaEquipe(lista) {
  const pts = (lista || []).filter((x) => x.conv != null && x.tkm && x.at >= 5); if (pts.length < 2) return null;
  const W = 340, H = 260, m = { l: 44, r: 12, t: 14, b: 34 }, xs = pts.map((x) => x.conv), ys = pts.map((x) => x.tkm);
  const x0 = Math.max(0, Math.min(...xs) - 0.05), x1 = Math.min(1, Math.max(...xs) + 0.05), y0 = Math.min(...ys) * 0.9, y1 = Math.max(...ys) * 1.08;
  const X = (v) => m.l + (v - x0) / (x1 - x0 || 1) * (W - m.l - m.r), Y = (v) => H - m.b - (v - y0) / (y1 - y0 || 1) * (H - m.t - m.b);
  const mx = xs.reduce((a, b) => a + b, 0) / xs.length, my = ys.reduce((a, b) => a + b, 0) / ys.length;
  const s = sv('svg', { viewBox: '0 0 ' + W + ' ' + H, width: '100%' }), tx = (x, y, t, at) => { const e = sv('text', Object.assign({ x: x, y: y, 'font-size': 10, fill: '#6b6862' }, at || {})); e.textContent = t; s.append(e); };
  [['#e7f3ec', X(mx), m.t, W - m.r - X(mx), Y(my) - m.t], ['#fbe9e7', m.l, Y(my), X(mx) - m.l, H - m.b - Y(my)]].forEach(([c, x, y, w, h]) => s.append(sv('rect', { x: x, y: y, width: Math.max(0, w), height: Math.max(0, h), fill: c, opacity: 0.6 })));
  s.append(sv('line', { x1: X(mx), x2: X(mx), y1: m.t, y2: H - m.b, stroke: '#b9b3a8', 'stroke-dasharray': '3 3' }), sv('line', { x1: m.l, x2: W - m.r, y1: Y(my), y2: Y(my), stroke: '#b9b3a8', 'stroke-dasharray': '3 3' }));
  tx(W - m.r, m.t + 10, 'converte e vende alto ⭐', { 'text-anchor': 'end', fill: '#1e7a46' }); tx(m.l + 4, H - m.b - 6, 'precisa de treino', { fill: '#b3261e' });
  tx(W - m.r, m.t + 22, '', {}); tx(m.l + 4, m.t + 10, 'ticket alto, converte pouco', { fill: '#a85d00' }); tx(W - m.r, H - m.b - 6, 'converte, mas ticket baixo', { 'text-anchor': 'end', fill: '#a85d00' });
  tx((m.l + W - m.r) / 2, H - 6, 'conversão na fila →', { 'text-anchor': 'middle' }); const yl = sv('text', { x: 12, y: (m.t + H - m.b) / 2, 'font-size': 10, fill: '#6b6862', transform: 'rotate(-90 12 ' + (m.t + H - m.b) / 2 + ')', 'text-anchor': 'middle' }); yl.textContent = 'ticket médio →'; s.append(yl);
  pts.forEach((p) => { const cx = X(p.conv), cy = Y(p.tkm); s.append(sv('circle', { cx: cx, cy: cy, r: 6, fill: COR[nivelCor(p.fechaPct, p.pct)], stroke: '#fff', 'stroke-width': 1.5 })); tx(cx + 8, cy + 3, nomeCurto(p.nome, pts), { fill: '#2b2a28', 'font-size': 10.5 }); });
  const c = el('div', 'card'); c.append(el('b', '', '🗺️ Mapa da equipe'), el('div', 'sm', 'Cada bolinha é uma consultora (cor = meta). Direita = converte mais; para cima = ticket maior. Linhas tracejadas = média do grupo.'));
  const ch = el('div', 'chart'); ch.append(s); c.append(ch); return c;
}
function abrirFechamento(nm) {
  toast('Montando o fechamento…');
  rodar('inicio', [S.token, $('i-loja').value, 'mes_ant', '', ''], (r) => abrirDet('Fechamento de ' + nm, (b) => {
    const R = r.rede, k = nivelCor(R.pct, R.pct), top = el('div', 'card'), hh = el('div'); hh.style.cssText = 'display:flex;gap:16px;align-items:center';
    const tx = el('div'); tx.append(el('div', 'sm', r.multi ? 'Rede Amorata' : r.lojas[0] ? r.lojas[0].loja : ''), el('div', 'big', rs(R.vendido)), el('div', 'sm', 'de ' + rs(R.meta) + ' de meta')); if (R.comp) tx.append(el('span', 'pill ' + (R.comp.var >= 0 ? 'g' : 'r'), (R.comp.var >= 0 ? '▲ ' : '▼ ') + PCT.format(Math.abs(R.comp.var)) + ' vs mês anterior'));
    hh.append(ring(R.pct, 110, COR[k]), tx); top.append(hh); b.append(top);
    const tot = r.serie && r.serie.dias.length ? r.serie.dias.map((_, i) => Object.keys(r.serie.lojas).reduce((a, l) => a + (r.serie.lojas[l][i] || 0), 0)) : [];
    if (tot.length) { const c = el('div', 'card'), md = Object.keys(r.serie.metaDia).reduce((a, l) => a + (r.serie.metaDia[l] || 0), 0); c.append(el('b', '', '📊 Dia a dia'), barrasDia(r.serie.dias, tot, md, 130, true)); const mi = tot.indexOf(Math.max(...tot)); c.append(el('div', 'sm', '🔝 Melhor dia: ' + isoBR(r.serie.dias[mi]) + ' · ' + rs(tot[mi]) + ' · ' + tot.filter((v) => md && v >= md).length + ' dias acima da meta diária')); b.append(c); }
    if (r.multi) { const c = el('div', 'card'); c.append(el('b', '', '🏬 Lojas · % da meta')); c.append(linhasPct(r.lojas.slice().sort((a, x) => (x.pct || 0) - (a.pct || 0)).map((l) => ({ rot: l.loja, pct: l.pct, fechaPct: l.pct })))); b.append(c); }
    const eq = (r.equipe || []).filter((x) => x.meta).sort((a, x) => (x.pct || 0) - (a.pct || 0));
    if (eq.length) {
      const c = el('div', 'card'); c.append(el('b', '', '🏆 Pódio do mês')); const pod = el('div'); pod.style.cssText = 'display:flex;gap:8px;align-items:flex-end;justify-content:center;margin:10px 0 4px';
      [1, 0, 2].forEach((i) => { const x = eq[i]; if (!x) return; const col = el('div'); col.style.cssText = 'text-align:center;flex:1;max-width:110px'; const bar = el('div'); bar.style.cssText = 'border-radius:10px 10px 0 0;background:' + ['#f2b01e', '#b9b3a8', '#d08a00'][i] + ';height:' + [90, 64, 48][i] + 'px;display:flex;align-items:center;justify-content:center;font-size:26px'; bar.textContent = ['🥇', '🥈', '🥉'][i]; col.append(el('div', '', primeiroNome(x.nome)), el('div', 'sm', pc(x.pct) + (r.multi ? ' · ' + x.loja : '')), bar); pod.append(col); });
      c.append(pod); b.append(c);
      const dest = el('div', 'card'), d = []; dest.append(el('b', '', '✨ Destaques'));
      const cv = eq.filter((x) => x.conv != null && x.at >= 20).sort((a, x) => x.conv - a.conv)[0]; if (cv) d.push('🎯 Maior conversão na fila: ' + primeiroNome(cv.nome) + ' (' + pc(cv.conv) + ')');
      const tk = eq.filter((x) => x.tkm).sort((a, x) => x.tkm - a.tkm)[0]; if (tk) d.push('💎 Maior ticket médio: ' + primeiroNome(tk.nome) + ' (' + rs(tk.tkm) + ')');
      const pa = eq.filter((x) => x.pa).sort((a, x) => x.pa - a.pa)[0]; if (pa) d.push('🛍️ Mais peças por venda: ' + primeiroNome(pa.nome) + ' (' + DEC1.format(pa.pa) + ')');
      const bat = eq.filter((x) => x.pct >= 1).length; d.push('🏅 ' + bat + ' de ' + eq.length + ' consultoras bateram a meta');
      d.forEach((t) => dest.append(el('div', 'sm', t))); b.append(dest);
      const mp = mapaEquipe(r.equipe); if (mp) b.append(mp);
    }
    if (r.perdasMotivos && r.perdasMotivos.length) { const c = el('div', 'card'); c.append(el('b', '', '💸 Por que não vendemos'), donut(r.perdasMotivos.slice(0, 4), 96)); b.append(c); }
    const pr = el('button', 'btn pri big', '🖨️ Salvar em PDF / imprimir'); pr.addEventListener('click', () => window.print()); b.append(pr);
  }));
}
// horário da última atualização das vendas + resumo da conferência automática (feita a cada importação do dia completo)
function infoVendasUI(alvo) {
  google.script.run.withSuccessHandler((r) => {
    if (!r) return; const fmt = (x) => { const d = x.dia === diaISO(0) ? 'hoje' : x.dia === diaISO(-1) ? 'ontem' : isoBR(x.dia).slice(0, 5); return (S.lojas.length > 1 ? x.loja + ' ' : '') + d + ' · ' + x.quando.slice(8, 10) + '/' + x.quando.slice(5, 7) + ' ' + x.quando.slice(11, 16) ; };
    const t = $(alvo); if (t && r.atual.length) { const old = t.parentNode.querySelector('.vd-at'); if (old) old.remove(); const d = el('div', 'sub vd-at', '🧾 Vendas do USE atualizadas: ' + r.atual.map(fmt).join(' · ')); t.after(d); }
    const c = $('i-conf'); if (c && r.conf.length) { [...c.children].slice(1).forEach((n) => n.remove()); r.conf.slice(0, 3).forEach((k) => { const pc = k.pct != null ? Math.round(k.pct * 100) : null, ln = el('div', 'sm'); ln.append(el('b', '', (S.lojas.length > 1 ? k.loja + ' · ' : '') + isoBR(k.d).slice(0, 5) + ': ' + (pc != null ? pc + '%' : '—') + ' na fila'), document.createTextNode(' · ' + k.naFila + ' de ' + k.use + (k.fora.length ? ' · fora: ' + k.fora.map((x) => x.nome + ' ' + x.n).join(', ') : ' ✅'))); c.append(ln); }); }
  }).withFailureHandler(() => {}).infoVendas(S.token);
}
function abrirConferencia() {
  toast('Conferindo com o USE…');
  rodar('conferenciaFila', [S.token, $('i-loja').value].concat(perArgs('i')), (r) => abrirDet('Conferência fila × USE', (b) => {
    b.append(el('div', 'sm', 'Compara as vendas da loja física no USE (sem online) com os "Vendeu" marcados na fila, só nos dias com vendas importadas e com a fila em uso. ' + r.titulo + '.'));
    r.lojas.forEach((L) => {
      const c = el('div', 'card'); b.append(c);
      if (!L.dias.length) { c.append(el('b', '', '🏬 ' + L.loja), el('div', 'sm', 'Ainda sem dias para conferir (precisa ter vendas do USE importadas em dias em que a fila foi usada).')); return; }
      const hh = el('div'); hh.style.cssText = 'display:flex;gap:14px;align-items:center';
      const tx = el('div'); tx.append(el('b', '', '🏬 ' + L.loja), el('div', 'sm', L.naFila + ' de ' + L.use + ' vendas do USE passaram pela fila'), el('div', 'sm', L.dias.length + (L.dias.length === 1 ? ' dia conferido: ' : ' dias conferidos: ') + L.dias.map((d) => d.slice(8, 10) + '/' + d.slice(5, 7)).join(', ')));
      hh.append(ring(L.pct, 74, COR[L.pct == null ? 'n' : L.pct >= 0.9 ? 'g' : L.pct >= 0.7 ? 'y' : 'r']), tx); c.append(hh);
      const mx = Math.max(1, ...L.pessoas.map((p) => Math.max(p.use, p.fila)));
      L.pessoas.forEach((p) => {
        const row = el('div'); row.style.cssText = 'margin-top:12px;border-top:1px solid var(--line);padding-top:8px';
        const top = el('div'); top.style.cssText = 'display:flex;justify-content:space-between;gap:8px;align-items:center';
        const tag = p.dif > 0 ? el('span', 'pill r', p.dif + (p.dif === 1 ? ' venda fora da fila' : ' vendas fora da fila')) : p.dif < 0 ? el('span', 'pill y', (-p.dif) + ' a mais na fila que no USE') : el('span', 'pill g', '✓ confere');
        top.append(el('b', '', nomeCurto(p.nome, L.pessoas)), tag); row.append(top);
        [['🧾 USE', p.use, '#6e2349'], ['👥 Fila', p.fila, '#1e7a46']].forEach(([lb, v, cor]) => { const r2 = el('div', 'mini-r'), t = el('div', 'tr'), i = el('i'); i.style.width = (v / mx * 100) + '%'; i.style.background = cor; t.append(i); r2.append(el('div', 'nm', lb), t, el('div', 'v', String(v))); row.append(r2); });
        if (p.dias.length) row.append(el('div', 'sm', 'Dias com diferença: ' + p.dias.map((d) => d.dia.slice(8, 10) + '/' + d.dia.slice(5, 7) + ' (USE ' + d.use + ' · fila ' + d.fila + ')').join(' · ')));
        if (!p.at && p.use) row.append(el('div', 'sm', 'Não usou a fila nesses dias (ou o nome no USE é diferente do cadastro do app).'));
        c.append(row);
      });
    });
    b.append(el('div', 'sm', '💡 "Fora da fila" = venda registrada no caixa que não foi marcada como Vendeu na fila. "A mais na fila" costuma ser venda marcada no nome de outra pessoa no caixa, ou troca/cancelamento.'));
  }));
}
// vendas de cada vendedora no período (detalhe da rede e da loja)
function tabelaVendedoras(lista, comLoja) {
  const vs = (lista || []).filter((x) => x.venda || x.meta).sort((a, b) => (b.venda || 0) - (a.venda || 0)); if (!vs.length) return null;
  const c = el('div', 'card'); c.append(el('b', '', '👩‍💼 Vendas por vendedora'));
  const wr = el('div', 'tbl-x'), tb = el('table'), th = el('tr'); wr.style.marginTop = '8px';
  ['Vendedora'].concat(comLoja ? ['Loja'] : [], ['Vendido', '% meta', 'Ticket', 'Peças/venda', 'Conv.']).forEach((t, i) => { const h = el('th', i ? 'n' : '', t); if (t === 'Loja') h.className = ''; th.append(h); });
  const hd = el('thead'); hd.append(th); tb.append(hd); const bd = el('tbody'); let tot = 0;
  vs.forEach((x) => { tot += x.venda || 0; const tr = el('tr'), td = (t, n) => tr.append(el('td', n ? 'n' : '', t));
    td(primeiroNome(x.nome)); if (comLoja) td(x.loja); td(rs(x.venda || 0), 1); td(x.meta ? pc(x.pct) : '—', 1); td(x.tkm ? rs(x.tkm) : '—', 1); td(x.pa ? String(Math.round(x.pa * 10) / 10).replace('.', ',') : '—', 1); td(x.conv != null ? pc(x.conv) : '—', 1); bd.append(tr); });
  const tr = el('tr'); tr.style.fontWeight = '600'; tr.append(el('td', '', 'Total')); if (comLoja) tr.append(el('td', '', '')); tr.append(el('td', 'n', rs(tot))); for (let i = 0; i < 4; i++) tr.append(el('td', 'n', '')); bd.append(tr);
  tb.append(bd); wr.append(tb); c.append(wr); return c;
}
function detLoja(l) {
  const r = INI; abrirDet(l.loja, (b) => {
    const kl = nivelCor(l.fechaPct, l.pct), top = el('div', 'card'), hh = el('div'); hh.style.cssText = 'display:flex;gap:16px;align-items:center';
    const tx = el('div'); tx.append(el('div', 'sm', 'Vendido'), el('div', 'big', rs(l.vendido)), el('div', 'sm', 'de ' + rs(l.meta) + (l.fecha != null ? ' · fecha em ' + rs(l.fecha) : ''))); if (l.fechaPct != null) tx.append(el('span', 'pill ' + kl, 'no ritmo fecha em ' + pc(l.fechaPct))); hh.append(ring(l.pct, 104, COR[kl]), tx); top.append(hh); b.append(top);
    if (r.serie && r.serie.lojas[l.loja] && (r.serie.dias || []).length > 1) { const c = el('div', 'card'); c.append(el('b', '', '📊 Vendas por dia'), barrasDia(r.serie.dias, r.serie.lojas[l.loja], r.serie.metaDia[l.loja], 130, true)); b.append(c); }
    const kp = el('div', 'kpis'), k2 = (v, t) => { const d = el('div', 'kpi'); d.append(el('div', 'v', v), el('div', 'l', t)); kp.append(d); };
    k2(pc(l.conv), 'conversão'); k2(pc(l.pctFila), 'pela fila'); k2(rs(l.ticket), 'ticket médio'); k2(String(l.at || 0), 'atendimentos'); k2(String(l.v || 0), 'vendas na fila'); k2(rs(l.perdasR$), 'perdas est.'); b.append(kp);
    if (l.atencoes.length) { const a = el('div', 'card'); a.append(el('b', '', '⚠️ Atenções')); l.atencoes.forEach((t) => a.append(el('div', 'sm', '• ' + t))); b.append(a); }
    const eq = (r.equipe || []).filter((x) => x.loja === l.loja && x.meta).sort((a, c) => (c.pct || 0) - (a.pct || 0));
    { const tv = tabelaVendedoras((r.equipe || []).filter((x) => x.loja === l.loja), false); if (tv) b.append(tv); }
    if (eq.length) { const c = el('div', 'card'); c.append(el('b', '', '🏅 Equipe · % da meta')); c.append(linhasPct(eq.map((x) => ({ rot: primeiroNome(x.nome), pct: x.pct, fechaPct: x.fechaPct })))); b.append(c); }
    { const mp = mapaEquipe((r.equipe || []).filter((x) => x.loja === l.loja)); if (mp) b.append(mp); }
    const rt = RIT && RIT.lojas ? RIT.lojas.find((x) => x.loja === l.loja) : null; if (rt) b.append(el('div', 'card sm', '⏱️ Hoje: ' + rt.vendasHoje + ' vendas na fila até ' + RIT.quando + (rt.esperado != null ? ' · o normal até agora é ' + rt.esperado : '')));
  });
}
function carregarInicio() {
  if (chefe()) { carregarMetas(); carregarRitmo(); }
  $('i-tit').textContent = 'Carregando…';
  rodar('inicio', [S.token, $('i-loja').value].concat(perArgs('i')), (r) => {
    INI = r; desenharCards(); desenharMenu(); try { desenharAgora(); } catch (e) {}
    const R = r.rede;
    $('i-tit').textContent = textoPeriodo(r);
    desenharResumo(r);
    const topo = $('i-topo'); topo.replaceChildren(); avisoSemMeta(topo, r);
    cartaoMeta.restam = r.restam; cartaoMeta.encerrado = r.encerrado;
    const k = cartaoMeta({ vendido: R.vendido, meta: R.meta, pct: R.pct, falta: Math.max(0, R.meta - R.vendido), porDia: R.porDia != null ? R.porDia : (r.restam ? Math.max(0, R.meta - R.vendido) / r.restam : 0), restam: R.restam }, r.multi ? 'Meta da rede no período' : 'Meta da loja no período');
    const kp = (v, l) => { const d = el('div', 'kpi'); d.append(el('div', 'v', v), el('div', 'l', l)); return d; };
    const g = el('div', 'kpis6'); g.style.marginTop = '8px';
    g.className = 'kpis';
    g.append(kp(pc(R.conv), 'conversão na fila'), kp(pc(R.pctFila), 'vendas pela fila'), kp(rs(R.perdasR$), 'perdas estimadas'));
    topo.append(k, g);
    const at = r.lojas.filter((l) => l.nivel > 0).sort((a, b) => b.nivel - a.nivel);
    $('i-att-box').classList.toggle('hide', !r.multi || !at.length);
    $('i-att-n').textContent = at.length || '';
    const ab = $('i-att'); ab.replaceChildren();
    if (!at.length) ab.append(el('div', 'vazio', 'Nenhuma atenção agora. 👏'));
    at.forEach((l) => { const d = el('div', 'att' + (l.nivel > 1 ? ' crit' : '')); d.append(el('b', '', (l.nivel > 1 ? 'Crítico · ' : 'Atenção · ') + l.loja)); l.atencoes.forEach((t) => d.append(el('span', '', t))); ab.append(d); });
    $('i-lojas-box').classList.toggle('hide', !r.multi);
    const tb = $('i-lojas'); tb.replaceChildren();
    r.lojas.forEach((l) => { const tr = el('tr'); [l.loja, rs(l.vendido), pc(l.pct), l.fechaPct == null ? '—' : pc(l.fechaPct), pc(l.conv), pc(l.pctFila), rs(l.ticket), rs(l.perdasR$)].forEach((v, i) => tr.append(el('td', i ? 'n' : '', v))); tb.append(tr); });
    $('i-prec-n').textContent = r.precisam.length || '';
    const pr = $('i-prec'); pr.replaceChildren();
    if (!r.precisam.length) pr.append(el('div', 'vazio', 'Todas no ritmo da meta.'));
    r.precisam.forEach((c) => { const d = el('div', 'pess'); const a = el('div'); a.append(el('b', '', c.nome + (r.multi ? ' · ' + c.loja : '')), el('span', '', pc(c.pct) + ' da meta · no ritmo fecha em ' + pc(c.fechaPct))); if (c.conversa && !r.encerrado) a.append(el('span', 'conv', '💬 ' + c.conversa)); if (c.ultimaConversa) a.append(el('span', 'ult-conv', '📝 Última conversa: ' + isoBR(c.ultimaConversa.data.split('/').reverse().join('-')).slice(0, 5) + ' com ' + c.ultimaConversa.por)); const rb = el('button', 'btn sm', '📝 Registrar conversa'); rb.style.marginTop = '8px'; rb.addEventListener('click', () => registrarConv(c)); a.append(rb); const b = el('div', 'n'); b.append(el('b', '', rs(c.porDia)), el('span', '', 'por dia')); d.append(a, b); pr.append(d); });
    const tot = r.perdasMotivos.reduce((s, m) => s + m.n, 0); r.perdasMotivos.forEach((m) => { m._txt = m.n + ' · ' + pc(m.n / tot); });
    barras($('i-mot'), r.perdasMotivos, r.perdasMotivos.length ? r.perdasMotivos[0].n : 0, (m) => m.motivo, (m) => m.n);
    $('i-nota-t').textContent = 'Ritmo: venda até ontem ÷ dias com venda × dias do período. "Pela fila" = vendas registradas na fila ÷ vendas do caixa (USE). Perdas estimadas = atendimentos sem venda × ticket médio da loja.';
  });
}
$('tab-ini').addEventListener('click', () => mudarAba('ini'));
$('tab-prod').addEventListener('click', () => mudarAba('prod'));
$('tab-mural').addEventListener('click', () => mudarAba('mural'));
$('tab-apr').addEventListener('click', () => mudarAba('apr'));
$('tab-est').addEventListener('click', () => mudarAba('est'));
// ---------- estoque (pela API do USE): consulta de disponibilidade por modelo, cor e tamanho ----------
let ESQ = { t: null, n: 0 };
function carregarEstoqueInfo() { if (!S) return; google.script.run.withSuccessHandler((r) => { const l = (r && r.lojas) || [], tem = S.cargo === 'ADMIN' ? l.length > 0 : l.some((x) => S.lojas.indexOf(x) >= 0); $('tab-est').classList.toggle('hide', !tem); setTimeout(desenharMenu, 0); const sl = $('es-loja'); const mx = S.cargo === 'ADMIN' ? l : l.filter((x) => S.lojas.indexOf(x) >= 0); sl.replaceChildren(...mx.map((x) => new Option(x, x))); sl.classList.toggle('hide', mx.length < 2); }).withFailureHandler(() => {}).estoqueInfo(S.token); }
function buscarEstoque(pg) {
  if (!$('es-q') || !$('es-tit')) { toast('Abra o estoque de novo.'); return; } const q = $('es-q').value.trim(), n = ++ESQ.n; pg = pg || 0; if (!pg) $('es-tit').textContent = 'Buscando…';
  google.script.run.withSuccessHandler((r) => { if (n !== ESQ.n) return; desenharEstoque(r, q, pg); }).withFailureHandler((e) => { $('es-tit').textContent = '⚠️ ' + ((e && e.message) || 'erro'); }).estoqueBuscar(S.token, q, $('es-loja').value, $('es-zero').checked, pg);
}
function desenharEstoque(r, q, pg) {
  const box = $('es-res'); if (!pg) box.replaceChildren(); { const mb = $('es-mais'); if (mb) mb.remove(); }
  if (r.msg) { $('es-tit').textContent = r.msg; return; }
  $('es-tit').textContent = r.loja + ' · ' + r.total + (r.total === 1 ? ' modelo' : ' modelos') + (q ? ' encontrados' : ' em estoque') + ' · ' + (r.pecas || 0) + ' peças' + (r.atualizado ? ' · USE de ' + r.atualizado : '') + (r.aproximado ? ' · nenhum modelo tem todas as palavras; mostrando os mais parecidos' : '') + (r.etiqueta ? ' · 🏷️ etiqueta: ' + r.etiqueta : '');
  if (!r.itens.length) { box.append(el('div', 'vazio', q ? 'Nada encontrado com “' + q + '”. Tente só uma palavra (ex.: vestido) ou a referência.' : 'Sem estoque.')); return; }
  r.itens.forEach((m) => {
    const c = el('div', 'card es-m'), h = el('div', 'es-h');
    h.append(el('b', '', m.nome || ('Ref. ' + m.ref)), el('span', 'es-pr', rs(m.preco)));
    c.append(h, el('div', 'sub', 'Ref. ' + m.ref + ' · ' + m.total + (m.total === 1 ? ' peça' : ' peças') + (r.verCusto && m.custo ? ' · custo ' + rs(m.custo) : '')));
    Object.keys(m.cores).sort().forEach((cor) => {
      const ln = el('div', 'es-cor'); ln.append(el('span', 'es-cn', cor));
      const tz = el('div', 'es-tz'); const ord = ['PP', 'P', 'M', 'G', 'GG', 'XG', 'EG', 'G1', 'G2', 'G3', 'UN', 'U'];
      Object.keys(m.cores[cor]).sort((a, b) => { const ia = ord.indexOf(a), ib = ord.indexOf(b); return (ia < 0 ? 50 + (parseInt(a, 10) || 0) : ia) - (ib < 0 ? 50 + (parseInt(b, 10) || 0) : ib); }).forEach((t) => { const qn = m.cores[cor][t]; tz.append(el('span', 'es-t' + (qn <= 0 ? ' z' : ''), t + ' · ' + qn)); });
      ln.append(tz); c.append(ln);
    });
    box.append(c);
  });
  if (r.mais) { const rest = r.total - (r.pagina + 1) * 40, mb = el('button', 'btn big', 'Ver mais modelos (' + rest + ' restantes)'); mb.id = 'es-mais'; mb.style.cssText = 'width:100%;margin-top:10px'; mb.addEventListener('click', () => { mb.disabled = true; mb.textContent = 'Carregando…'; buscarEstoque(r.pagina + 1); }); box.append(mb); }
}
// leitor de código de barras pela câmera (biblioteca ZXing, carregada só quando usa)
function carregarZX() { return new Promise((ok, err) => { if (window.ZXing) return ok(); const sc = document.createElement('script'); sc.src = 'https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js'; sc.onload = () => (window.ZXing ? ok() : err(new Error('leitor indisponível'))); sc.onerror = () => err(new Error('Sem internet para abrir o leitor.')); document.head.append(sc); }); }
// dígito verificador do EAN-13 (a etiqueta da loja é EAN-13): leitura com dígito certo vale na hora; sem isso, precisa ler igual 2 vezes
function eanOk(t) { if (!/^\d{13}$/.test(t)) return false; let s = 0; for (let i = 0; i < 12; i++) s += (+t[i]) * (i % 2 ? 3 : 1); return (10 - (s % 10)) % 10 === +t[12]; }
// lê o código direto do vídeo, recortando a faixa do meio (onde fica o retângulo amarelo) e ampliando — funciona melhor no iPhone
function zxLer(fonte, w, h, recortes) {
  const Z = window.ZXing; if (!lerCodigoCamera.mf) { const hints = new Map(); hints.set(Z.DecodeHintType.POSSIBLE_FORMATS, [Z.BarcodeFormat.EAN_13, Z.BarcodeFormat.UPC_A, Z.BarcodeFormat.CODE_128]); hints.set(Z.DecodeHintType.TRY_HARDER, true); const mf = new Z.MultiFormatReader(); mf.setHints(hints); lerCodigoCamera.mf = mf; }
  const cv = lerCodigoCamera.cv || (lerCodigoCamera.cv = document.createElement('canvas')), g = cv.getContext('2d', { willReadFrequently: true });
  for (const [x0, y0, x1, y1] of recortes) for (const suave of [true, false]) for (const bin of ['H', 'G']) {
    const sw = (x1 - x0) * w, sh = (y1 - y0) * h, k = Math.max(1, Math.min(5, 1400 / sw)); cv.width = Math.round(sw * k); cv.height = Math.round(sh * k);
    g.imageSmoothingEnabled = suave; g.drawImage(fonte, x0 * w, y0 * h, sw, sh, 0, 0, cv.width, cv.height);
    try { const src = new Z.HTMLCanvasElementLuminanceSource(cv), bm = new Z.BinaryBitmap(bin === 'H' ? new Z.HybridBinarizer(src) : new Z.GlobalHistogramBinarizer(src)); return lerCodigoCamera.mf.decode(bm).getText(); } catch (e) {}
    if (k === 1) break;
  }
  return null;
}
async function lerCodigoCamera(cbCod) { if (typeof cbCod !== 'function') cbCod = null;
  const ov = el('div'); ov.id = 'es-scan'; const cx = el('div', 'cx'), vd = el('video'); vd.setAttribute('playsinline', ''); vd.setAttribute('autoplay', ''); vd.muted = true; const mira = el('div', 'mira'); cx.append(vd, mira);
  const tx = el('div', 'tx', 'Segure a etiqueta a uns 20 cm (de perto o iPhone não foca), com o código dentro do retângulo, parado por 1 segundo. Se demorar, toque em Capturar.');
  const cap = el('button', 'btn pri big', '📸 Capturar agora'), dig = el('button', 'btn big', '⌨️ Digitar o número'), x = el('button', 'btn big', 'Fechar');
  ov.append(cx, tx, cap, dig, x); document.body.append(ov); let fim = false, stream = null, tm = null, ult = '';
  const fechar = () => { fim = true; clearTimeout(tm); try { (stream && stream.getTracks() || []).forEach((t) => t.stop()); } catch (e) {} ov.remove(); };
  const achou = (cod) => { try { navigator.vibrate && navigator.vibrate(80); } catch (e) {} fechar(); if (cbCod) { cbCod(cod); return; } $('es-q').value = cod; buscarEstoque(); };
  x.addEventListener('click', fechar);
  dig.addEventListener('click', () => { fechar(); $('es-q').value = ''; $('es-q').setAttribute('inputmode', 'numeric'); $('es-q').focus(); setTimeout(() => $('es-q').removeAttribute('inputmode'), 4000); toast('Digite os números que estão embaixo das barras'); });
  const FAIXA = [[0.08, 0.36, 0.92, 0.64]], TUDO = [[0.08, 0.36, 0.92, 0.64], [0.02, 0.25, 0.98, 0.75], [0, 0, 1, 1], [0.15, 0.42, 0.85, 0.58]];
  const tentar = (recortes) => { if (fim || !vd.videoWidth || !window.ZXing) return null; return zxLer(vd, vd.videoWidth, vd.videoHeight, recortes); };
  // leitor nativo do Android (Chrome): bem mais rápido e firme que o leitor em JavaScript
  let det = null; try { if ('BarcodeDetector' in window) { const fs = await BarcodeDetector.getSupportedFormats(), q = ['ean_13', 'code_128', 'upc_a', 'ean_8'].filter((f) => fs.indexOf(f) >= 0); if (q.length) det = new BarcodeDetector({ formats: q }); } } catch (e) { det = null; }
  const nativo = async () => { if (!det || fim || !vd.videoWidth) return null; try { const rs = await det.detect(vd); const r = (rs || []).map((x) => String(x.rawValue || '').trim()).find((x) => x); return r || null; } catch (e) { return null; } };
  cap.addEventListener('click', async () => { const t = (await nativo()) || tentar(TUDO); if (t) achou(t); else tx.textContent = 'Ainda não deu. Afaste um pouco o celular até ficar nítido, deixe o código reto e com luz — ou digite o número.'; });
  try {
    if (det) carregarZX().catch(() => {}); else { await carregarZX(); } if (fim) return;
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
    if (fim) { stream.getTracks().forEach((t) => t.stop()); return; }
    // Android com várias câmeras atrás (ex.: Galaxy A55): o navegador às vezes abre a grande-angular, que não foca de perto — troca para a principal ("camera2 0")
    try { if (/Android/i.test(navigator.userAgent)) { const ds = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput'), atual = stream.getVideoTracks()[0].label || '', pri = ds.find((d) => /camera2 0\b.*back|\b0, facing back/i.test(d.label));
      if (pri && pri.label !== atual) { stream.getTracks().forEach((t) => t.stop()); stream = await navigator.mediaDevices.getUserMedia({ video: { deviceId: { exact: pri.deviceId }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false }); if (fim) { stream.getTracks().forEach((t) => t.stop()); return; } } } } catch (e) {}
    // zoom de 2x quando a câmera deixa: dá para segurar mais longe (o iPhone não foca muito perto) e o código continua grande
    try { const tr = stream.getVideoTracks()[0], cp = tr.getCapabilities ? tr.getCapabilities() : {}, adv = {}; if (cp.focusMode && cp.focusMode.indexOf('continuous') >= 0) adv.focusMode = 'continuous'; if (cp.zoom && cp.zoom.max >= 2) adv.zoom = Math.min(2, cp.zoom.max); if (Object.keys(adv).length) await tr.applyConstraints({ advanced: [adv] }); } catch (e) {}
    vd.srcObject = stream; await vd.play().catch(() => {});
    const ciclo = async () => { if (fim) return; const t = (await nativo()) || tentar(FAIXA); if (fim) return; if (t) { if (eanOk(t) || t === ult) { achou(t); return; } ult = t; } tm = setTimeout(ciclo, det ? 120 : 180); };
    ciclo();
  } catch (e) { tx.textContent = /Permission|NotAllowed/i.test(String(e && (e.name || e.message))) ? '📷 Libere a câmera para o app nas configurações do celular e tente de novo.' : '⚠️ ' + ((e && e.message) || 'Não consegui abrir a câmera.'); }
}
$('es-cam').addEventListener('click', lerCodigoCamera);
$('es-q').addEventListener('input', () => { clearTimeout(ESQ.t); ESQ.t = setTimeout(() => buscarEstoque(), 400); });
$('es-zero').addEventListener('change', () => buscarEstoque()); $('es-loja').addEventListener('change', () => buscarEstoque());
// ---------- fotos ----------
function comprimir(file, max, q, quadrado) {
  return new Promise((res, rej) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      let sx = 0, sy = 0, sw = img.width, sh = img.height;
      if (quadrado) { const m = Math.min(sw, sh); sx = (sw - m) / 2; sy = (sh - m) / 2; sw = sh = m; }
      const s = Math.min(1, max / Math.max(sw, sh)), c = document.createElement('canvas');
      c.width = Math.round(sw * s); c.height = Math.round(sh * s);
      c.getContext('2d').drawImage(img, sx, sy, sw, sh, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', q));
    };
    img.onerror = () => rej(new Error('Não consegui abrir a imagem.')); img.src = url;
  });
}
$('t-av').addEventListener('click', () => { if (novoNav_()) abrirPerfilConfig_(); else $('t-foto').click(); });
$('t-foto').addEventListener('change', async (e) => {
  const f = e.target.files[0]; if (!f) return; toast('Enviando sua foto…');
  try { const d = await comprimir(f, 320, 0.8, true); rodar('salvarPerfil', [S.token, d], (url) => { S.foto = url; salvar(); nuvemFoto(); $('t-av').replaceChildren(avatar(d, S.nome).firstChild); toast('Foto atualizada! 📸'); }); } catch (x) { toast(x.message); }
  e.target.value = '';
});
// ---------- mural ----------
let MU_TIPO = 'meta', MU_FOTO = null, MU_ABA = 'tudo', MU_R = null, MU_BPF = '';
const MU_TIPOS = { meta: '🏆 Meta batida', venda: '🎉 Grande venda', cliente: '⭐ Cliente feliz', vitrine: '👗 Vitrine/look', equipe: '💪 Equipe', outro: '✨ Outra' };
const BP_TIPOS = { bp_vitrine: ['🪟 Vitrine do dia', 'foto da vitrine/arara', '#e9f3ff', '#1d5fa8'], bp_ensino: ['📚 Ensinamento', 'algo que aprendi', '#f3eefb', '#6e2349'], bp_certo: ['✅ Deu certo', 'situação real que funcionou', '#e8f6ee', '#1e7a46'], bp_dica: ['💡 Dica de venda', 'frase, abordagem, técnica', '#fff3e3', '#a85d00'] };
function chipsMural() { const b = $('mu-tipos'); b.replaceChildren(); const bp = MU_ABA === 'bp';
  if (bp && !BP_TIPOS[MU_TIPO]) MU_TIPO = 'bp_vitrine'; if (!bp && !MU_TIPOS[MU_TIPO]) MU_TIPO = 'meta';
  b.classList.toggle('bp-g', bp); $('mu-res').classList.toggle('hide', !bp); $('mu-sum').textContent = bp ? '✨ Compartilhar uma boa prática' : '✨ Compartilhar uma conquista';
  $('mu-txt').placeholder = bp ? 'O que você fez? Por que funcionou? Conte para as outras lojas aplicarem também.' : 'Conte para a equipe: bateu a meta? fez uma venda incrível? Use @ para marcar uma colega.';
  if (bp) Object.keys(BP_TIPOS).forEach((k) => { const x = el('button', k === MU_TIPO ? 'on' : ''); x.type = 'button'; x.append(el('b', '', BP_TIPOS[k][0]), el('small', '', BP_TIPOS[k][1])); x.addEventListener('click', () => { MU_TIPO = k; chipsMural(); }); b.append(x); });
  else Object.keys(MU_TIPOS).forEach((k) => { const x = el('button', k === MU_TIPO ? 'on' : '', MU_TIPOS[k]); x.addEventListener('click', () => { MU_TIPO = k; chipsMural(); }); b.append(x); }); }
// ⭐ referências da rede: as boas práticas que a gerência marcou
function abrirReferencias() {
  const refs = ((MU_R && MU_R.posts) || []).filter((p) => p.referencia && BP_TIPOS[p.tipoK]); let f = '';
  abrirDet('⭐ Referências da rede', (b) => { const pinta = () => { b.replaceChildren(el('div', 'sub', 'As melhores práticas escolhidas pela gerência, para consultar e treinar.'));
    const ch = el('div', 'bp-sub'); [['', 'Todas']].concat(Object.keys(BP_TIPOS).map((k) => [k, BP_TIPOS[k][0]])).forEach(([k, t]) => { const x = el('button', k === f ? 'on' : '', t); x.type = 'button'; x.addEventListener('click', () => { f = k; pinta(); }); ch.append(x); }); b.append(ch);
    const l = refs.filter((p) => !f || p.tipoK === f); if (!l.length) b.append(el('div', 'vazio', 'Nenhuma referência aqui ainda. A gerência marca com ⭐ as boas práticas que todas devem conhecer.'));
    const g = el('div', 'bp-ref'); l.forEach((p) => { const d = el('button', 'it'); d.type = 'button'; const im = el('div', 'im'); if (p.foto) { const i = el('img'); i.src = p.foto; i.loading = 'lazy'; i.referrerPolicy = 'no-referrer'; im.append(i); } else im.append(el('span', '', '"' + String(p.texto || '').slice(0, 110) + '"')); if (p.video) im.append(el('span', 'play', '▶'));
      const tx = el('div', 'tt'); tx.append(el('b', '', String(p.texto || BP_TIPOS[p.tipoK][0]).split('\n')[0].slice(0, 40)), el('span', '', primeiroNome(p.nome) + ' · 💡 ' + (p.aplicar || 0))); d.append(im, tx);
      d.addEventListener('click', () => { const dd = $('det'); if (dd) dd.querySelector('.dhead button').click(); MU_ABA = 'bp'; MU_BPF = ''; MU_FOCO = p.id; desenharMural(MU_R); }); g.append(d); }); b.append(g); }; pinta(); });
}
// ---------- menções com @ ----------
let PESSOAS = null, MU_FOCO = '';
// abre o mural na publicação de quem postou (toque na notificação)
function irParaPost(id) { if (!S) return; ['rh', 'det', 'rhv'].forEach((x) => { const e = $(x); if (e) e.remove(); }); if (id) { MU_FOCO = id; try { $('mu-loja').value = 'TODAS'; } catch (e) {} } mudarAba('mural'); try { abaMural('mural'); } catch (e) {} }
function carregarPessoas(cb) { if (PESSOAS) { cb && cb(); return; } google.script.run.withSuccessHandler((ps) => { const cont = {}; ps.forEach((p) => { const f = primeiroNome(p.nome); cont[f] = (cont[f] || 0) + 1; }); PESSOAS = ps.map((p) => { const w = String(p.nome).trim().split(/\s+/), f = primeiroNome(p.nome); return Object.assign(p, { rot: cont[f] > 1 && w[1] ? f + ' ' + w[1].charAt(0) + w[1].slice(1).toLowerCase() : f }); }); cb && cb(); }).withFailureHandler(() => {}).pessoas(S.token); }
const semAc = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function ativarMencao(inp) {
  if (inp._men) return; inp._men = {}; let box = null, ini = -1, sel = 0, lst = [];
  const fechaBox = () => { if (box) { box.remove(); box = null; } };
  const escolhe = (p) => { const v = inp.value, fim = inp.selectionStart; inp.value = v.slice(0, ini) + '@' + p.rot + ' ' + v.slice(fim); inp._men[p.rot] = p.usuario; const pos = ini + p.rot.length + 2; inp.setSelectionRange(pos, pos); fechaBox(); inp.focus(); };
  const mostra = () => {
    fechaBox(); if (!lst.length) return; box = el('div', 'men-box'); const rc = inp.getBoundingClientRect();
    box.style.left = Math.max(8, Math.min(rc.left, innerWidth - 240)) + 'px'; box.style.width = Math.min(rc.width, 320) + 'px';
    if (rc.bottom + 240 < innerHeight) box.style.top = rc.bottom + 4 + 'px'; else box.style.bottom = innerHeight - rc.top + 4 + 'px';
    lst.forEach((p, i) => { const b = el('button', i === sel ? 'on' : ''); b.append(avatar(p.foto, p.nome), document.createTextNode(p.rot), el('span', '', p.loja)); b.addEventListener('mousedown', (ev) => { ev.preventDefault(); escolhe(p); }); box.append(b); });
    document.body.append(box);
  };
  inp.addEventListener('input', () => {
    const antes = inp.value.slice(0, inp.selectionStart), m = antes.match(/(^|\s)@([A-Za-zÀ-ÿ]*)$/);
    if (!m) { fechaBox(); return; }
    ini = antes.length - m[2].length - 1; const q = semAc(m[2]);
    carregarPessoas(() => { lst = PESSOAS.filter((p) => semAc(p.rot).startsWith(q) || semAc(p.nome).split(/\s+/).some((w) => w.startsWith(q))).slice(0, 6); sel = 0; mostra(); });
  });
  inp.addEventListener('keydown', (ev) => { if (!box) return; if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); sel = (sel + (ev.key === 'ArrowDown' ? 1 : lst.length - 1)) % lst.length; mostra(); } else if (ev.key === 'Enter' || ev.key === 'Tab') { ev.preventDefault(); ev.stopImmediatePropagation(); escolhe(lst[sel]); } else if (ev.key === 'Escape') fechaBox(); }, true);
  inp.addEventListener('blur', () => setTimeout(fechaBox, 150));
}
function mencoesDe(inp) { const m = inp._men || {}, v = inp.value; return Object.keys(m).filter((r) => v.indexOf('@' + r) >= 0).map((r) => m[r]); }
function limparMencoes(inp) { inp._men = {}; }
function comMencoes(t) {
  const frag = document.createDocumentFragment(), re = /@([A-ZÀ-Ý][a-zà-ÿ]+(?: [A-ZÀ-Ý][a-zà-ÿ]+)?)/g; let ult = 0, m;
  const txt = String(t || '');
  while ((m = re.exec(txt))) { frag.append(document.createTextNode(txt.slice(ult, m.index)), el('span', 'men', m[0])); ult = m.index + m[0].length; }
  frag.append(document.createTextNode(txt.slice(ult))); return frag;
}
function desenharMural(r) {
  if (r.posts.some((p) => p.eu && p.tipoK === 'mood' && p.hoje)) { S.moodDia = hojeStr(); salvar(); }
  desenharEquipeMood(r.posts); desenharMood();
  const box = $('mu-lista'); box.replaceChildren(); MU_R = r;
  const eu = el('button', 'mu-eu'); eu.type = 'button'; const ea = avatar(S.foto, S.nome); const et = el('div'); et.append(el('b', '', '📌 Meu Mural'), el('span', '', 'Seus posts, medalhas, recados e tempo de Amorata')); eu.append(ea, et, el('i', '', '›')); eu.addEventListener('click', () => abrirPerfil(S.usuario)); box.append(eu);
  // abas do feed
  const tabs = el('div', 'mu-tabs'); [['tudo', 'Tudo'], ['bp', '✨ Boas práticas'], ['loja', 'Minha loja'], ['conq', '🏅 Conquistas'], ['ger', '📣 Gerência'], ['cli', '💬 Clientes']].forEach(([k, t]) => { if (k === 'loja' && (!S.loja || S.loja === 'TODAS')) return; const b = el('button', k === MU_ABA ? 'on' : '', t); b.type = 'button'; b.addEventListener('click', () => { MU_ABA = k; chipsMural(); desenharMural(MU_R); }); tabs.append(b); });
  box.append(tabs);
  if (MU_ABA === 'bp') { const sub = el('div', 'bp-sub'); [['', 'Todas']].concat(Object.keys(BP_TIPOS).map((k) => [k, BP_TIPOS[k][0]]), [['salvas', '🔖 Minhas salvas']]).forEach(([k, t]) => { const x = el('button', k === MU_BPF ? 'on' : '', t); x.type = 'button'; x.addEventListener('click', () => { MU_BPF = k; desenharMural(MU_R); }); sub.append(x); }); box.append(sub);
    const nv = el('button', 'bp-novo', '＋ Compartilhar uma boa prática'); nv.type = 'button'; nv.addEventListener('click', () => { chipsMural(); const d = $('mu-comp'); d.open = true; d.scrollIntoView({ behavior: 'smooth', block: 'start' }); setTimeout(() => $('mu-txt').focus(), 300); }); box.append(nv);
    const refs = r.posts.filter((p) => p.referencia && BP_TIPOS[p.tipoK]); if (refs.length) { const rf = el('button', 'bp-refc'); rf.type = 'button'; rf.append(el('b', '', '⭐ REFERÊNCIAS DA REDE · ' + refs.length), el('span', '', refs.slice(0, 3).map((p) => String(p.texto || BP_TIPOS[p.tipoK][0]).split('\n')[0].slice(0, 30)).join(' · ') + ' '), el('i', '', 'ver ›')); rf.addEventListener('click', abrirReferencias); box.append(rf); } }
  if (MU_ABA === 'cli') { const el0 = r.elogios || []; if (!el0.length) box.append(el('div', 'vazio', 'Ainda não há elogios com comentário. Peça para as clientes avaliarem pelo QR code 💜'));
    el0.forEach((x) => { const c = el('div', 'post elog'); c.append(el('div', 'st5', estr(x.nota)), el('div', 'tx', '“' + x.texto + '”'), el('div', 'sm', (x.nome ? 'atendida por ' + x.nome + ' · ' : '') + x.loja + ' · ' + x.quando)); box.append(c); }); return; }
  const CONQ = ['medalha', 'meta', 'venda', 'desafio', 'outro', 'cliente'], GER = ['recado', 'equipe', 'destaque'];
  let lista = r.posts.filter((p) => (MU_ABA === 'bp' && BP_TIPOS[p.tipoK] && (!MU_BPF || p.tipoK === MU_BPF || (MU_BPF === 'salvas' && p.salvo))) || MU_ABA === 'tudo' || (MU_ABA === 'loja' && p.loja === S.loja) || (MU_ABA === 'conq' && CONQ.indexOf(p.tipoK) >= 0) || (MU_ABA === 'ger' && GER.indexOf(p.tipoK) >= 0));
  const fix = MU_ABA === 'tudo' ? r.posts.find((p) => p.tipoK === 'destaque') : null; if (fix) lista = [fix].concat(lista.filter((p) => p !== fix));
  if (!lista.length) box.append(el('div', 'vazio', MU_ABA === 'bp' ? (MU_BPF === 'salvas' ? 'Você ainda não salvou nenhuma boa prática. Toque em 🔖 Salvar para guardar aqui.' : 'Ainda não tem boas práticas aqui. Compartilhe a primeira! ✨') : MU_ABA === 'tudo' ? 'Ainda não tem nada no mural. Seja a primeira a compartilhar uma conquista! 🌟' : 'Nada aqui por enquanto.'));
  lista.forEach((p) => {
    if (p.tipoK === 'destaque') { const c = el('div', 'post destq' + (p === fix ? ' fix' : '')); c.dataset.id = p.id; c.append(el('div', 'k', '📌 DESTAQUES DA SEMANA'), ...String(p.texto || '').split('\n').map((l, i) => el('div', i ? 'l' : 't', l))); box.append(c); return; }
    const c = el('div', 'post ig'), cab = el('div', 'cab'); const t = el('div'); t.append(el('b', '', primeiroNome(p.nome) + (p.eu ? ' (você)' : '')), el('span', '', p.loja + ' · ' + quandoRel(p.quando) + (BP_TIPOS[p.tipoK] ? '' : ' · ' + p.tipo))); cab.append(avatar(p.avatar, p.nome), t); c.append(cab);
    if (BP_TIPOS[p.tipoK]) { const ct = el('span', 'bp-cat', (p.referencia ? '⭐ ' : '') + BP_TIPOS[p.tipoK][0]); ct.style.background = BP_TIPOS[p.tipoK][2]; ct.style.color = BP_TIPOS[p.tipoK][3]; cab.append(ct); }
    if (p.video) { const v = el('div', 'vid'); const i = document.createElement('img'); i.className = 'ft'; i.src = p.video.capa; i.loading = 'lazy'; i.referrerPolicy = 'no-referrer'; v.append(i, el('span', 'play', '▶'));
      v.addEventListener('click', () => { if (!p.video.id) return; const f = document.createElement('iframe'); f.src = 'https://drive.google.com/file/d/' + p.video.id + '/preview'; f.allow = 'autoplay; fullscreen'; f.allowFullscreen = true; f.className = 'vidf'; v.replaceWith(f); }, { once: true }); c.append(v); }
    else if ((p.fotos || []).length > 1) { const car = el('div', 'car'), n = el('span', 'cn', '1/' + p.fotos.length), dots = el('div', 'dots');
      p.fotos.forEach((u, k) => { const i = document.createElement('img'); i.src = u; i.loading = 'lazy'; i.referrerPolicy = 'no-referrer'; car.append(i); dots.append(el('i', k ? '' : 'on')); });
      car.addEventListener('scroll', () => { const k = Math.round(car.scrollLeft / car.clientWidth); n.textContent = (k + 1) + '/' + p.fotos.length; [...dots.children].forEach((d, j) => d.classList.toggle('on', j === k)); }, { passive: true });
      const w = el('div', 'carw'); w.append(car, n); c.append(w, dots); }
    else if (p.foto) { const i = document.createElement('img'); i.className = 'ft'; i.src = p.foto; i.loading = 'lazy'; i.referrerPolicy = 'no-referrer'; c.append(i); }
    if (p.usuario && p.usuario !== 'sistema') { cab.style.cursor = 'pointer'; cab.addEventListener('click', () => abrirPerfil(p.usuario)); }
    let txEl = null; const resEl = p.resultado ? el('div', 'bp-res', '📈 Resultado: ' + p.resultado) : null; if (p.texto) { txEl = el('div', 'tx'); txEl.append(el('b', '', primeiroNome(p.nome) + ' '), comMencoes(p.texto)); if (p.editado) txEl.append(el('span', 'ed', ' · editado')); }
    c.dataset.id = p.id;
    const ac = el('div', 'ac'); const like = el('button', 'btn sm', ''); const resumo = el('span', 'reac');
    const pintar = () => { like.textContent = (p.minha || (p.curti ? '❤️' : '🤍')); like.classList.toggle('on', !!p.minha || p.curti); resumo.textContent = Object.keys(p.reacoes || {}).sort((a, b) => p.reacoes[b] - p.reacoes[a]).map((e) => e + (c.classList.contains('ig') ? '' : (p.reacoes[e] > 1 ? p.reacoes[e] : ''))).join(c.classList.contains('ig') ? '' : ' ') + (c.classList.contains('ig') && p.curtidas ? ' ' + p.curtidas : ''); };
    const picker = el('div', 'rpick hide'); REACOES_APP.forEach((em) => { const b = el('button', '', em); b.addEventListener('click', () => { picker.classList.add('hide'); reagirPost(p, em, pintar); }); picker.append(b); });
    const cbox = el('div', 'coms'); const desenharComs = (lst) => { cbox.replaceChildren(); lst.forEach((x) => { const d = el('div', 'com'); const t = el('div'); t.style.flex = '1'; t.append(el('b', '', primeiroNome(x.nome)), comMencoes(x.texto)); if (x.editado) t.append(el('span', 'ed', ' (editado)')); d.append(avatar(x.avatar, x.nome), t); const meu = x.usuario === S.usuario, adm = S.cargo === 'ADMIN', ger = S.cargo === 'GERENTE' && S.lojas.indexOf(p.loja) >= 0; if (x.id && (meu || adm || ger)) { const mb = el('button', 'mnu', '⋯'); mb.title = 'Opções'; mb.addEventListener('click', () => escolher('Comentário', '', [].concat(meu || adm ? [['✏️ Editar', '', () => { fechar(); editarTexto(t, x.texto, 300, (nv) => rodar('editarComentario', [S.token, x.id, nv], (l) => { p.comentarios = l; desenharComs(l); toast('Comentário editado'); })); }]] : [], [['🗑️ Apagar', 'bad', () => { fechar(); rodar('apagarComentario', [S.token, x.id], (l) => { p.comentarios = l; desenharComs(l); cb.textContent = '💬 ' + l.length; toast('Comentário apagado'); }); }]]))); d.append(mb); } cbox.append(d); }); const f = el('div', 'envia'); const inp = el('input'); inp.placeholder = 'Comentar… (@ marca uma colega)'; inp.maxLength = 300; ativarMencao(inp); const b = el('button', 'btn sm pri', 'Enviar'); const go = () => { const v = inp.value.trim(); if (!v) return; b.disabled = true; rodar('comentar', [S.token, p.id, v, mencoesDe(inp)], (l) => { p.comentarios = l; desenharComs(l); cb.textContent = '💬 ' + l.length; }, () => { b.disabled = false; }); }; b.addEventListener('click', go); inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); }); f.append(inp, b); cbox.append(f); };
    desenharComs(p.comentarios || []); if (!(p.comentarios || []).length) cbox.classList.add('hide');
    const cb = el('button', 'btn sm', '💬' + ((p.comentarios || []).length ? ' ' + (p.comentarios || []).length : '')); cb.addEventListener('click', () => { cbox.classList.toggle('hide'); const i = cbox.querySelector('input'); if (i && !cbox.classList.contains('hide')) i.focus(); });
    pintar(); like.addEventListener('click', () => picker.classList.toggle('hide'));
    const esq = el('div'); esq.style.cssText = 'display:flex;gap:6px;align-items:center'; esq.append(like, cb); ac.append(esq); resumo.style.marginLeft = 'auto'; ac.append(resumo);
    if (p.podeApagar || p.podeEditar) {
      const mb = el('button', 'btn sm', '⋯'); mb.title = 'Opções';
      mb.addEventListener('click', () => escolher('Publicação', '', [].concat(p.podeEditar ? [['✏️ Editar texto', '', () => { fechar(); const tx0 = c.querySelector('.tx') || (() => { const z = el('div', 'tx'); c.insertBefore(z, ac); return z; })(); editarTexto(tx0, p.texto || '', 500, (nv) => rodar('editarPost', [S.token, p.id, nv], (r2) => { toast('Publicação editada ✏️'); desenharMural(r2); })); }]] : [], p.podeApagar ? [['🗑️ Apagar publicação', 'bad', () => { fechar(); escolher('Apagar publicação?', 'Ela sai do mural para todas.', [['Apagar', 'bad', () => { fechar(); rodar('apagarPost', [S.token, p.id], desenharMural); }]]); }]] : [])));
      ac.append(mb);
    }
    if (BP_TIPOS[p.tipoK]) { const bl = el('div', 'bp-ac');
      const ap = el('button', 'bp-b'), sv = el('button', 'bp-b'); ap.type = sv.type = 'button';
      const pa = () => { ap.textContent = '💡 ' + (p.apliquei ? 'Vou aplicar ✓' : 'Vou aplicar') + (p.aplicar ? ' · ' + p.aplicar : ''); ap.classList.toggle('on', !!p.apliquei); sv.textContent = p.salvo ? '🔖 Salva' : '🔖 Salvar'; sv.classList.toggle('on', !!p.salvo); }; pa();
      ap.addEventListener('click', () => { const a0 = [p.apliquei, p.aplicar]; p.apliquei = !p.apliquei; p.aplicar = (p.aplicar || 0) + (p.apliquei ? 1 : -1); pa(); if (p.apliquei) toast('Boa! A autora vai saber que inspirou você 💡'); rodar('bpAplicar', [S.token, p.id], (x) => { p.aplicar = x.aplicar; p.apliquei = x.apliquei; pa(); }, () => { p.apliquei = a0[0]; p.aplicar = a0[1]; pa(); }); });
      sv.addEventListener('click', () => { p.salvo = !p.salvo; pa(); rodar('bpSalvar', [S.token, p.id], (x) => { p.salvo = x.salvo; pa(); }, () => { p.salvo = !p.salvo; pa(); }); });
      bl.append(ap, sv);
      if (p.podeRef) { const rf = el('button', 'bp-b' + (p.referencia ? ' on' : ''), p.referencia ? '⭐ Referência' : '☆ Referência'); rf.type = 'button'; rf.title = 'Marcar como referência da rede'; rf.addEventListener('click', () => rodar('bpReferencia', [S.token, p.id], (x) => { p.referencia = x.referencia; toast(x.referencia ? '⭐ Virou referência da rede' : 'Saiu das referências'); desenharMural(MU_R); })); bl.append(rf); }
      c.append(ac, picker, bl); } else c.append(ac, picker);
    if (txEl) c.append(txEl); if (resEl) c.append(resEl); c.append(cbox); box.append(c);
  });
  if (MU_FOCO) { const alvo = box.querySelector('[data-id="' + MU_FOCO + '"]'); MU_FOCO = ''; if (alvo) { alvo.classList.add('foco'); alvo.scrollIntoView({ behavior: 'smooth', block: 'center' }); setTimeout(() => alvo.classList.remove('foco'), 2500); } }
}
// '06/11/2026 10:00:00' → 'há 12 min', 'há 3 h', 'ontem', '04/11'
function quandoRel(q) { const m = String(q || '').match(/(\d{2})\/(\d{2})\/(\d{4})\D+(\d{1,2}):(\d{2})/); if (!m) return String(q || '').slice(0, 5);
  const d = new Date(+m[3], +m[2] - 1, +m[1], +m[4], +m[5]), min = Math.round((Date.now() - d) / 60000);
  if (min < 1) return 'agora'; if (min < 60) return 'há ' + min + ' min'; if (min < 24 * 60) return 'há ' + Math.round(min / 60) + ' h'; if (min < 48 * 60) return 'ontem'; return m[1] + '/' + m[2]; }
const REACOES_APP = ['❤️', '😂', '😮', '👏', '🔥', '🙏'];
// reação: resposta na hora; o servidor confirma em segundo plano
function reagirPost(p, em, pintar) {
  const ant = { minha: p.minha, curti: p.curti, curtidas: p.curtidas, reacoes: Object.assign({}, p.reacoes || {}) };
  const r = p.reacoes = Object.assign({}, p.reacoes || {}), velho = p.minha || (p.curti ? '❤️' : '');
  if (velho) { r[velho] = (r[velho] || 1) - 1; if (r[velho] <= 0) delete r[velho]; }
  if (velho === em) { p.minha = ''; p.curti = false; p.curtidas = Math.max(0, (p.curtidas || 0) - 1); }
  else { r[em] = (r[em] || 0) + 1; if (!velho) p.curtidas = (p.curtidas || 0) + 1; p.minha = em; p.curti = true; }
  pintar();
  rodar('reagir', [S.token, p.id, em], (x) => { p.minha = x.minha; p.curti = x.curti; p.curtidas = x.curtidas; p.reacoes = x.reacoes; pintar(); }, () => { Object.assign(p, ant); pintar(); });
}
// edição no lugar: troca o texto por uma caixinha com Salvar/Cancelar
function editarTexto(alvo, atual, max, salvar) {
  const orig = [...alvo.childNodes], w = el('div', 'edbox'), ta = el('textarea'); ta.value = atual; ta.maxLength = max; ta.rows = 3;
  const ok = el('button', 'btn sm pri', 'Salvar'), cc = el('button', 'btn sm', 'Cancelar'), lin = el('div'); lin.style.cssText = 'display:flex;gap:6px;justify-content:flex-end;margin-top:6px'; lin.append(cc, ok); w.append(ta, lin);
  alvo.replaceChildren(w); setTimeout(() => ta.focus(), 50);
  cc.addEventListener('click', () => alvo.replaceChildren(...orig));
  ok.addEventListener('click', () => { const v = ta.value.trim(); if (!v) { toast('Escreva o texto.'); return; } ok.disabled = true; salvar(v); });
}
// ---------- Status (some em 24 h) ----------
let ST = null; const STB = {};
function carregarStatus() { if (!S) return; carregarCampeas(); google.script.run.withSuccessHandler((r) => { if (r && Array.isArray(r.grupos)) { ST = r; desenharStatus(); } }).withFailureHandler(() => {}).statusLista(S.token); }
function desenharStatus() {
  const b = $('st-strip'); if (!b || !ST) return; b.replaceChildren();
  const meu = ST.grupos.find((g) => g.eu);
  const mi = el('div', 'st'); const ma = avatar(S.foto, S.nome); if (meu) { ma.classList.add('st-ring'); } const wrap = el('div', 'mais'); wrap.append(ma); mi.append(wrap, el('div', '', meu ? 'Seu status' : 'Novo status'));
  mi.addEventListener('click', () => { if (meu) escolher('Seu status', meu.itens.length + (meu.itens.length > 1 ? ' publicações' : ' publicação') + ' · somem 24 h depois', [['👀 Ver meu status', 'pri', () => { fechar(); rodar('statusLista', [S.token], (r) => { if (r && Array.isArray(r.grupos)) ST = r; const k = ST.grupos.findIndex((g) => g.eu); if (k >= 0) verStatus(k, 0); }); }], ['➕ Publicar outro', '', () => { fechar(); novoStatus(); }]]); else novoStatus(); });
  b.append(mi);
  ST.grupos.forEach((g, gi) => { if (g.eu) return; const d = el('div', 'st'); const a = avatar(g.foto, g.nome); a.classList.add('st-ring'); if (!g.novo) a.classList.add('visto'); d.append(a, el('div', '', g.nome)); d.addEventListener('click', () => verStatus(gi, Math.max(0, g.itens.findIndex((i) => !i.visto)))); b.append(d); });
  aneisStatus(); bolhaStatus();
}
// ---------- 🛍️ PRÉ-VENDA: monta a compra no app, o caixa bipa os códigos da tela no USE ----------
const PVD = { loja: '', itens: [], cliente: null, modo: 'caixa', canal: 'loja', entrega: 0 };
const PV_ST = { paga: ['paga · lançar no USE', 'a'], aberta: ['aguardando', 'a'], reservada: ['reservada', 'a'], vendida: ['✓ vendida', 'f'], desistiu: ['desistiu', 'x'], cancelada: ['cancelada', 'x'] };
// Code 128-B em SVG (o leitor do caixa lê da tela do celular)
const C128 = ['212222','222122','222221','121223','121322','131222','122213','122312','132212','221213','221312','231212','112232','122132','122231','113222','123122','123221','223211','221132','221231','213212','223112','312131','311222','321122','321221','312212','322112','322211','212123','212321','232121','111323','131123','131321','112313','132113','132311','211313','231113','231311','112133','112331','132131','113123','113321','133121','313121','211331','231131','213113','213311','213131','311123','311321','331121','312113','312311','332111','314111','221411','431111','111224','111422','121124','121421','141122','141221','112214','112412','122114','122411','142112','142211','241211','221114','413111','241112','134111','111242','121142','121241','114212','124112','124211','411212','421112','421211','212141','214121','412121','111143','111341','131141','114113','114311','411113','411311','113141','114131','311141','411131','211412','211214','211232','2331112'];
// EAN-13 (o mesmo padrão da etiqueta da peça): metade da largura do Code 128, barras mais grossas e o leitor do caixa lê na hora
function eanBarras(v, w, h) {
  const L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'], G = L.map((x) => x.split('').map((b) => (b === '1' ? '0' : '1')).reverse().join('')), R = L.map((x) => x.split('').map((b) => (b === '1' ? '0' : '1')).join(''));
  const PAR = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'], d = String(v).split('').map(Number);
  let bits = '101'; for (let i = 1; i <= 6; i++) bits += (PAR[d[0]][i - 1] === 'L' ? L : G)[d[i]]; bits += '01010'; for (let i = 7; i <= 12; i++) bits += R[d[i]]; bits += '101';
  w = w || 3; h = h || 80; const q = 11 * w; let r = ''; for (let i = 0; i < bits.length; i++) if (bits[i] === '1') { let j = i; while (bits[j + 1] === '1') j++; r += '<rect x="' + (q + i * w) + '" y="0" width="' + (j - i + 1) * w + '" height="' + h + '"/>'; i = j; }
  const tw = bits.length * w + 2 * q, px = Math.round(tw / w * 4);
  const el0 = el('div', 'pv-bc'); el0.innerHTML = '<svg viewBox="0 0 ' + tw + ' ' + h + '" width="100%" height="' + h + '" preserveAspectRatio="none" style="display:block;margin:0 auto;max-width:' + px + 'px;background:#fff" fill="#000">' + r + '</svg>'; return el0;
}
function codBarras(v, w, h) {
  if (/^\d{13}$/.test(String(v)) && typeof eanOk === 'function' && eanOk(String(v))) return eanBarras(v, 3, h);
  // Code 128 B; caractere de controle (ex.: TAB, que pula para o próximo campo no USE) vai com SHIFT para o conjunto A
  const cs = [104]; for (const ch of String(v)) { const k = ch.charCodeAt(0); if (k < 32) cs.push(98, k + 64); else cs.push(Math.max(0, k - 32)); } let sm = 104; cs.slice(1).forEach((c, i) => { sm += c * (i + 1); }); cs.push(sm % 103, 106);
  // margem branca de 10 módulos dos dois lados (o leitor precisa) e cada módulo com ~3 px na tela: código curto não fica minúsculo
  w = w || 2; h = h || 70; const q = 10 * w; let x = q, r = ''; cs.forEach((c) => { const p = C128[c]; for (let i = 0; i < p.length; i++) { const bw = +p[i] * w; if (i % 2 === 0) r += '<rect x="' + x + '" y="0" width="' + bw + '" height="' + h + '"/>'; x += bw; } });
  const tw = x + q, px = Math.round(tw / w * 3);
  const d = el('div', 'pv-bc'); d.innerHTML = '<svg viewBox="0 0 ' + tw + ' ' + h + '" width="100%" height="' + h + '" preserveAspectRatio="none" style="display:block;margin:0 auto;max-width:' + px + 'px;background:#fff" fill="#000">' + r + '</svg>'; return d;
}
function abrirPreVenda() {
  PVD.loja = PVD.loja || (S.loja && S.loja !== 'TODAS' ? S.loja : (S.lojas || [])[0] || '');
  abrirDet('🛍️ Pré-venda', (b) => pvListaUI(b)); const d = $('det'); if (d) d.classList.add('pv-leve');
}
function pvListaUI(b) {
  b.replaceChildren(); if (chefe() && (S.lojas || []).length > 1) { const sl = el('select'); S.lojas.forEach((l) => { const o = el('option', '', l); o.value = l; if (l === PVD.loja) o.selected = true; sl.append(o); }); sl.addEventListener('change', () => { PVD.loja = sl.value; pvListaUI(b); }); b.append(sl); }
  const nv = el('button', 'btn pri big', '+ Nova pré-venda'); nv.addEventListener('click', () => { PVD.itens = []; PVD.cliente = null; PVD.usarCash = null; PVD.editId = ''; PVD.editP = null; pvClienteUI(b); }); b.append(nv);
  if (S.cargo === 'ADMIN') { const cf = el('button', 'btn sm', '⚙️ InfiniteTag das lojas'); cf.style.marginTop = '6px'; cf.addEventListener('click', () => pvTagsUI(b)); b.append(cf); }
  // dia da lista: ← e → para ver outros dias (padrão: hoje)
  const hj = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10), dia = PVD.dia && PVD.dia < hj ? PVD.dia : hj, mvDia = (n) => { const t = new Date(dia + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + n); const x = t.toISOString().slice(0, 10); PVD.dia = x >= hj ? '' : x; pvListaUI(b); };
  const nav = el('div', 'pv-dia'); nav.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;margin:8px 0 2px';
  const ant = el('button', 'btn sm', '← Dia anterior'), lb = el('b', '', dia === hj ? 'Hoje' : dia.slice(8, 10) + '/' + dia.slice(5, 7)), prx = el('button', 'btn sm', 'Próximo dia →');
  ant.addEventListener('click', () => mvDia(-1)); prx.addEventListener('click', () => mvDia(1)); if (dia === hj) prx.style.visibility = 'hidden';
  nav.append(ant, lb, prx); b.append(nav);
  const box = el('div'); b.append(box);
  // abre na hora com a última lista guardada no aparelho e atualiza por trás
  const ck = 'amorata_pvl_' + (S && S.usuario) + '_' + PVD.loja + '_' + dia; let jaDesenhou = false;
  const desenha = (r) => {
    jaDesenhou = true; box.replaceChildren();
    // pré-vendas de dias anteriores que ficaram sem fechar
    if (dia === hj && r.pend && r.pend.length) { const pc = el('div', 'card'); pc.style.borderLeft = '4px solid #e08a00'; pc.append(el('b', '', '⚠️ Pendentes de outros dias (' + r.pend.length + ')'), el('div', 'sub', 'Ficaram aguardando, reservadas ou pagas sem lançar no USE. Toque para resolver.'));
      r.pend.forEach((p) => { const row = el('div', 'pv-row'), tx = el('div'), st = PV_ST[p.status] || [p.status, 'a']; tx.append(el('b', '', p.num + ' · ' + primeiroNome(p.vendedora)), el('div', 'sub', String(p.criada).slice(8, 10) + '/' + String(p.criada).slice(5, 7) + ' ' + String(p.criada).slice(11, 16) + ' · ' + p.itens.reduce((a, i) => a + i.qt, 0) + ' peça(s) · ' + rs(p.total) + (p.cliente ? ' · ' + primeiroNome(p.cliente) : '')));
        row.append(tx, el('span', 'pv-st ' + st[1], st[0])); row.addEventListener('click', () => pvCaixaUI(b, p)); pc.append(row); }); box.append(pc); }
    const k = el('div', 'pv-kpi'); [[r.total, 'pré-vendas'], [r.vendidas, 'viraram venda'], r.aLancar ? [r.aLancar, 'pagas a lançar no USE'] : [r.conversao == null ? '—' : Math.round(r.conversao * 100) + '%', 'conversão']].forEach(([v, t]) => { const d = el('div'); d.append(el('b', '', String(v)), el('span', '', t)); k.append(d); }); box.append(k);
    if (!r.lista.length) { box.append(el('div', 'card', dia === hj ? 'Nenhuma pré-venda hoje' + (r.chefe ? ' na loja.' : '. Toque em "Nova pré-venda" quando a cliente for ao caixa.') : 'Nenhuma pré-venda neste dia' + (r.chefe ? ' na loja.' : '.'))); return; }
    const c = el('div', 'card'); r.lista.forEach((p) => { const row = el('div', 'pv-row'), tx = el('div'), st = PV_ST[p.status] || [p.status, 'a'];
      tx.append(el('b', '', p.num + ' · ' + primeiroNome(p.vendedora)), el('div', 'sub', p.itens.reduce((a, i) => a + i.qt, 0) + ' peça(s) · ' + rs(p.total) + ' · ' + String(p.criada).slice(11, 16) + (p.cliente ? ' · ' + primeiroNome(p.cliente) : '') + (p.nova ? ' · cliente nova' : '')));
      row.append(tx, el('span', 'pv-st ' + st[1], st[0] + (p.motivo ? ' · ' + p.motivo : ''))); row.addEventListener('click', () => pvCaixaUI(b, p)); c.append(row); }); box.append(c);
    box.append(el('div', 'sub', 'A pré-venda vira "vendida" sozinha quando as peças aparecem nas vendas do USE.'));
  };
  try { const c0 = JSON.parse(localStorage.getItem(ck) || 'null'); if (c0) desenha(c0); } catch (e) {}
  if (!jaDesenhou) box.append(el('div', 'sub', dia === hj ? 'Carregando as pré-vendas de hoje…' : 'Carregando as pré-vendas do dia…'));
  google.script.run.withSuccessHandler((r) => { if (!b.isConnected || !box.isConnected) return; try { localStorage.setItem(ck, JSON.stringify(r)); } catch (e) {} desenha(r); })
    .withFailureHandler((e) => { if (!jaDesenhou) box.replaceChildren(el('div', 'card', '⚠️ ' + amigavel((e && e.message) || String(e)))); }).pvLista(S.token, PVD.loja, dia === hj ? '' : dia);
}
// passo 1: cliente (CPF ou celular; se não tiver cadastro, cadastra)
function pvClienteUI(b) {
  b.replaceChildren(); b.append(el('div', 'pv-pass', 'Passo 1 de 2 · Cliente'));
  const f = el('div', 'card'), inp = el('input'); inp.type = 'tel'; inp.placeholder = 'CPF ou celular com DDD'; inp.inputMode = 'numeric'; const bt = el('button', 'btn pri big', 'Buscar cliente'), pula = el('button', 'btn big', 'Seguir sem identificar a cliente');
  f.append(inp, bt, pula); const res = el('div'); b.append(f, res); setTimeout(() => inp.focus(), 200);
  pula.addEventListener('click', () => { PVD.cliente = null; pvPecasUI(b); });
  const buscar = () => { const t = inp.value.replace(/\D/g, ''); if (t.length < 10) { toast('Digite o CPF (11 números) ou o celular com DDD.'); return; } bt.disabled = true; bt.textContent = 'Buscando…';
    rodar('pvCliente', [S.token, PVD.loja, t], (r) => { bt.disabled = false; bt.textContent = 'Buscar cliente'; res.replaceChildren();
      if (r.achou) { const c = el('div', 'card'), cl = r.cliente; c.append(el('b', '', '👩 ' + cl.nome), el('div', 'sub', (cl.cpf ? 'CPF ' + cl.cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4') : 'celular ' + t) + (cl.nova ? ' · cadastrada pelo app (ainda pode não estar no USE)' : ' · cliente do USE')));
        if (r.cash && r.cash.agora > 0) c.append(el('div', 'pv-cash', '💜 Tem ' + rs(r.cash.agora) + ' de cashback' + (r.cash.minimo ? ' (resgate em compras a partir de ' + rs(r.cash.minimo) + ')' : '')));
        else c.append(el('div', 'sub', 'Sem cashback disponível agora.'));
        const ok = el('button', 'btn pri big', 'Continuar com ' + primeiroNome(cl.nome)); ok.addEventListener('click', () => { PVD.cliente = { cpf: cl.cpf || (r.cpf || ''), nome: cl.nome, fone: cl.fone || r.fone, nova: false, cash: r.cash }; pvPecasUI(b); }); c.append(ok); res.append(c); return; }
      res.append(pvCadastroUI(b, r.cpf, r.fone));
    }, () => { bt.disabled = false; bt.textContent = 'Buscar cliente'; });
  };
  bt.addEventListener('click', buscar); inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') buscar(); });
  inp.addEventListener('input', () => { const t = inp.value.replace(/\D/g, ''); if (t.length === 11 && !bt.disabled && inp._ult !== t) { inp._ult = t; buscar(); } }); // CPF ou celular completo: já busca
}
function pvCadastroUI(b, cpf, fone) {
  const c = el('div', 'card'); c.append(el('div', 'sub', 'Não achamos essa cliente no sistema. Cadastre para ela ganhar o cashback:'));
  const campo = (lb, tp, v, ph) => { const w = el('label', 'pv-lb', lb), i = el('input'); i.type = tp; if (v) i.value = v; if (ph) i.placeholder = ph; w.append(i); c.append(w); return i; };
  const iCpf = campo('CPF', 'tel', cpf, '000.000.000-00'), iNome = campo('Nome completo', 'text', '', 'Nome e sobrenome'), iFone = campo('Celular (WhatsApp)', 'tel', fone, '(68) 99999-9999'), iNasc = campo('Data de nascimento', 'date', ''), iMail = campo('E-mail (opcional)', 'email', '');
  iNome.autocapitalize = 'words'; const cons = el('label', 'pv-chk'), ck = el('input'); ck.type = 'checkbox'; ck.checked = true; cons.append(ck, document.createTextNode(' A cliente autorizou receber o cashback e mensagens da Amorata no WhatsApp.')); c.append(cons);
  const ok = el('button', 'btn pri big', 'Salvar cliente e continuar'); c.append(ok);
  ok.addEventListener('click', () => { const d = iCpf.value.replace(/\D/g, ''), f = iFone.value.replace(/\D/g, '');
    if (!cpfOkCli(d)) { toast('CPF inválido: confira os números.'); iCpf.focus(); return; } if (iNome.value.trim().split(/\s+/).length < 2) { toast('Coloque o nome completo.'); iNome.focus(); return; } if (f.length < 10) { toast('Coloque o celular com DDD.'); iFone.focus(); return; }
    PVD.cliente = { cpf: d, nome: iNome.value.trim(), fone: f, nasc: iNasc.value, email: iMail.value.trim(), consente: ck.checked, nova: true }; pvPecasUI(b); });
  return c;
}
function cpfOkCli(d) { if (d.length !== 11 || /^(\d)\1+$/.test(d)) return false; let s = 0; for (let i = 0; i < 9; i++) s += +d[i] * (10 - i); if ((s * 10) % 11 % 10 !== +d[9]) return false; s = 0; for (let i = 0; i < 10; i++) s += +d[i] * (11 - i); return (s * 10) % 11 % 10 === +d[10]; }
// passo 2: peças (busca pelo nome, referência ou câmera) e gerar
function pvEditarUI(b, p, bt) {
  const abre = (cash) => { PVD.editId = p.id; PVD.editP = p; PVD.loja = p.loja; PVD.itens = p.itens.map((i) => ({ ref: i.ref, nome: i.nome, cor: i.cor, tam: i.tam, preco: i.preco, qt: i.qt }));
    PVD.cliente = p.cpf || p.cliente || p.fone ? { cpf: p.cpf || '', nome: p.cliente || '', fone: p.fone || '', nova: false, cash: cash } : null; PVD.entrega = p.entrega || 0; PVD.canal = p.canal || 'loja'; PVD.modo = p.modo || 'caixa'; PVD.usarCash = !!p.cashback; pvPecasUI(b); };
  // abre na hora; o cashback da cliente chega por trás e a tela se atualiza sozinha
  const cash0 = p.cashback ? { agora: p.cashback, itens: [{ valor: p.cashback, minimo: 0 }] } : null; abre(cash0);
  const termo = p.cpf || p.fone; if (!termo) return;
  google.script.run.withSuccessHandler((r) => { if (PVD.editId !== p.id || !PVD.cliente || !b.isConnected) return; PVD.cliente.cash = (r && r.cash) || cash0; pvPecasUI(b); }).withFailureHandler(() => {}).pvCliente(S.token, p.loja, termo);
}
function pvPecasUI(b) {
  b.replaceChildren(); b.append(el('div', 'pv-pass', 'Passo 2 de 2 · Peças' + (PVD.cliente ? ' · ' + primeiroNome(PVD.cliente.nome) + (PVD.cliente.nova ? ' (nova)' : '') : ' · sem cliente')));
  if (PVD.cliente && PVD.cliente.cash && PVD.cliente.cash.agora > 0) b.append(el('div', 'pv-cash', '💜 ' + primeiroNome(PVD.cliente.nome) + ' tem ' + rs(PVD.cliente.cash.agora) + ' de cashback' + (PVD.cliente.cash.minimo ? ' (resgate a partir de ' + rs(PVD.cliente.cash.minimo) + ')' : '')));
  const lerBig = el('button', 'btn pri big pv-ler', 'Ler etiqueta com a câmera'); lerBig.type = 'button'; b.append(lerBig);
  const f = el('div', 'pv-busca'), inp = el('input'), cam = el('button', 'btn', '📷'); inp.type = 'search'; inp.placeholder = 'Buscar peça pelo nome ou referência'; inp.enterKeyHint = 'search'; f.append(inp, cam); const res = el('div'), car = el('div'); b.append(f, res, car);
  const desCar = () => { car.replaceChildren(); if (!PVD.itens.length) return; const c = el('div', 'card'); c.append(el('div', 'pv-lb2', 'Peças da cliente'));
    PVD.itens.forEach((it, i) => { const r = el('div', 'pv-row'), t = el('div'); t.append(el('b', '', it.nome), el('div', 'sub', it.cor + ' · ' + it.tam + ' · ref ' + it.ref + (it.qt > 1 ? ' · ' + it.qt + ' un' : ''))); const x = el('button', 'btn sm', '✕'); x.addEventListener('click', (e) => { e.stopPropagation(); PVD.itens.splice(i, 1); desCar(); }); const dir = el('div'); dir.style.cssText = 'display:flex;gap:8px;align-items:center'; dir.append(el('b', '', rs(it.preco * it.qt)), x); r.append(t, dir); c.append(r); });
    c.append(el('div', 'pv-lb2', 'Venda')); const cn = el('div', 'pv-chips'); const desCn = () => { cn.replaceChildren(); [['loja', '🏬 Loja física'], ['online', '📱 Online']].forEach(([k, t]) => { const bt = el('button', 'chip' + (PVD.canal === k ? ' on' : ''), t); bt.addEventListener('click', () => { PVD.canal = k; desCar(); }); cn.append(bt); }); }; desCn(); c.append(cn);
    const enL = el('label', 'pv-lb', '🛵 Taxa de entrega (opcional)'), en = el('input'); en.type = 'number'; en.inputMode = 'decimal'; en.step = '0.01'; en.min = '0'; en.placeholder = 'R$ 0,00'; if (PVD.entrega) en.value = PVD.entrega; en.addEventListener('change', () => { PVD.entrega = Math.max(0, Number(String(en.value).replace(',', '.')) || 0); desCar(); }); enL.append(en); c.append(enL);
    const pecas = PVD.itens.reduce((a, i) => a + i.preco * i.qt, 0), n = PVD.itens.reduce((a, i) => a + i.qt, 0);
    // 💜 cashback: soma os liberados hoje cuja compra mínima cabe no valor das peças (sem a entrega); nunca passa do valor das peças
    const cash = PVD.cliente && PVD.cliente.cash, cis = cash && cash.itens ? cash.itens : [], usaveis = cis.filter((i) => (i.minimo || 0) <= pecas), podeCash = Math.min(pecas, Math.round(usaveis.reduce((a, i) => a + i.valor, 0) * 100) / 100);
    if (!podeCash) PVD.usarCash = false; else if (PVD.usarCash == null) PVD.usarCash = true; // já vem marcado para usar
    if (cash && cash.agora > 0) { c.append(el('div', 'pv-lb2', '💜 Cashback')); if (podeCash) { const cc = el('div', 'pv-chips'); [[true, 'Usar ' + rs(podeCash)], [false, 'Não usar']].forEach(([k, t]) => { const bt = el('button', 'chip' + (!!PVD.usarCash === k ? ' on' : ''), t); bt.addEventListener('click', () => { PVD.usarCash = k; desCar(); }); cc.append(bt); }); c.append(cc); }
      const falta = cis.filter((i) => (i.minimo || 0) > pecas); if (falta.length) { const m = Math.min(...falta.map((i) => i.minimo)); c.append(el('div', 'sub', '💡 Faltam ' + rs(m - pecas) + ' em peças para liberar mais ' + rs(falta.filter((i) => i.minimo === m).reduce((a, i) => a + i.valor, 0)) + ' de cashback (compra mínima ' + rs(m) + ').')); } }
    const desc = PVD.usarCash ? podeCash : 0, tot = pecas - desc + (PVD.entrega || 0); const tt = el('div', 'pv-tot'); tt.append(el('span', '', n + (n > 1 ? ' peças' : ' peça') + (PVD.entrega ? ' + entrega' : '') + (desc ? ' − cashback' : '')), el('span', '', rs(tot))); c.append(tt);
    c.append(el('div', 'pv-lb2', 'Pagamento')); const pg = el('div', 'pv-chips'), dica = el('div', 'sub'); let modo = PVD.modo || (() => { try { return localStorage.getItem('amorata_pv_modo') || 'caixa'; } catch (e) { return 'caixa'; } })(); const opPg = [['caixa', '💵 Vai pagar no caixa'], ['comigo', '📲 Vai pagar comigo']];
    const rv = el('label', 'pv-chk'), ck = el('input'); ck.type = 'checkbox'; rv.append(ck, document.createTextNode(' Reservar as peças por 2 h (a cliente volta depois)'));
    const g = el('button', 'btn pri big', ''), ed = !!PVD.editId;
    const desPg = () => { pg.replaceChildren(); opPg.forEach(([k, t]) => { const bt = el('button', 'chip' + (k === modo ? ' on' : ''), t); bt.addEventListener('click', () => { modo = PVD.modo = k; try { localStorage.setItem('amorata_pv_modo', k); } catch (e) {} desPg(); }); pg.append(bt); });
      dica.textContent = modo === 'comigo' ? 'Depois de gerar, você cobra no seu celular: cartão por aproximação, link de pagamento (Pix ou cartão) ou confirma o Pix recebido.' : 'No caixa: dinheiro, cartão ou Pix.'; rv.classList.toggle('hide', modo === 'comigo'); g.textContent = ed ? '✓ Salvar alterações da ' + PVD.editP.num : modo === 'comigo' ? 'Gerar pré-venda e cobrar' : 'Gerar pré-venda e levar ao caixa'; };
    desPg(); c.append(pg, dica, rv); g.addEventListener('click', () => { g.disabled = true; g.textContent = 'Gerando…';
      const pvArgs_ = [PVD.loja, { itens: PVD.itens.map((i) => ({ ref: i.ref, cor: i.cor, tam: i.tam, qt: i.qt })), cliente: PVD.cliente, reservar: modo === 'caixa' && ck.checked, modo: modo, canal: PVD.canal, entrega: PVD.entrega || 0, usarCash: !!PVD.usarCash, editId: PVD.editId || '' }]; rodar('pvSalvar', [S.token].concat(pvArgs_), (p) => { if (PVD.editId) toast('Pré-venda alterada ✓' + (p.modo === 'comigo' ? ' · gere o link de novo se for usar' : '')); PVD.itens = []; PVD.cliente = null; PVD.usarCash = null; PVD.editId = ''; PVD.editP = null; PVD.modo = 'caixa'; PVD.canal = 'loja'; PVD.entrega = 0; pvCaixaUI(b, p); }, (er) => { g.disabled = false; desPg(); if (semRede_(er) && !PVD.editId) { filaOff_('pvSalvar', pvArgs_, 'Pré-venda de ' + (PVD.cliente ? primeiroNome(PVD.cliente.nome) : 'cliente sem cadastro')); PVD.itens = []; PVD.cliente = null; PVD.usarCash = null; pvListaUI(b); } }); });
    c.append(g); if (ed) { const cx = el('button', 'btn big', 'Cancelar alteração'); cx.addEventListener('click', () => { const p0 = PVD.editP; PVD.itens = []; PVD.cliente = null; PVD.usarCash = null; PVD.editId = ''; PVD.editP = null; pvCaixaUI(b, p0); }); c.append(cx); } car.append(c); try { pvCombina(car, PVD.loja, PVD.itens); } catch (e) {} };
  const escolherTam = (m) => { const cores = Object.keys(m.cores); let cor = cores[0]; const c = el('div', 'card'), ch = el('div', 'pv-chips'), tz = el('div', 'pv-chips'); c.append(el('b', '', m.nome), el('div', 'sub', 'ref ' + m.ref + ' · ' + rs(m.preco)), el('div', 'pv-lb2', 'Cor'), ch, el('div', 'pv-lb2', 'Tamanho'), tz);
    const des = () => { ch.replaceChildren(); cores.forEach((k) => { const bt = el('button', 'chip' + (k === cor ? ' on' : ''), k); bt.addEventListener('click', () => { cor = k; des(); }); ch.append(bt); });
      tz.replaceChildren(); Object.keys(m.cores[cor]).forEach((t) => { const q = m.cores[cor][t], bt = el('button', 'chip' + (q > 0 ? '' : ' off'), t + ' · ' + q); bt.addEventListener('click', async () => { if (q <= 0 && !await confirma_('Sem saldo no sistema. Colocar mesmo assim?')) return;
        const ex = PVD.itens.find((i) => i.ref === m.ref && i.cor === cor && i.tam === t); if (ex) ex.qt++; else PVD.itens.push({ ref: m.ref, nome: m.nome, cor: cor, tam: t, preco: m.preco, qt: 1 }); toast('✓ ' + m.nome + ' · ' + cor + ' · ' + t); res.replaceChildren(); inp.value = ''; desCar(); }); tz.append(bt); }); };
    des(); res.replaceChildren(c); };
  let ultB = ['', 0]; const buscar = () => { const t = inp.value.trim(); if (!t) return; if (ultB[0] === t && Date.now() - ultB[1] < 1200) return; ultB = [t, Date.now()]; res.replaceChildren(el('div', 'sub', 'Buscando…')); // Enter e o evento de busca chegavam juntos: a peça entrava 2 vezes
    rodar('estoqueBuscar', [S.token, t, PVD.loja, false, 0], (r) => { res.replaceChildren(); if (r.msg) { res.append(el('div', 'card', r.msg)); return; } if (!r.itens.length) { res.append(el('div', 'card', 'Nenhuma peça com saldo para "' + t + '".')); return; }
      // leu o código da etiqueta: já sabe a cor e o tamanho, entra direto
      if (r.skus && r.skus.length === 1) { const k = r.skus[0], ex = PVD.itens.find((i) => i.ref === k.ref && i.cor === k.cor && i.tam === k.tam); if (ex) ex.qt++; else PVD.itens.push({ ref: k.ref, nome: k.nome, cor: k.cor, tam: k.tam, preco: k.preco, qt: 1 }); toast('✓ ' + k.nome + ' · ' + k.cor + ' · ' + k.tam + (k.qt > 0 ? '' : ' (sem saldo no sistema)')); try { navigator.vibrate && navigator.vibrate(60); } catch (e) {} inp.value = ''; desCar(); if (seguido) setTimeout(lerSeguido, 650); return; }
      seguido = false;
      if (r.itens.length === 1) { escolherTam(r.itens[0]); return; } const c = el('div', 'card'); r.itens.slice(0, 15).forEach((m) => { const row = el('div', 'pv-row'), tx = el('div'); tx.append(el('b', '', m.nome), el('div', 'sub', 'ref ' + m.ref + ' · ' + m.total + ' na loja')); row.append(tx, el('b', '', rs(m.preco))); row.addEventListener('click', () => escolherTam(m)); c.append(row); }); res.append(c); }); };
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') buscar(); }); inp.addEventListener('search', buscar);
  let seguido = false; const lerSeguido = () => { seguido = true; lerCodigoCamera((cod) => { inp.value = cod; buscar(); }); }; // lê uma etiqueta atrás da outra até fechar a câmera
  cam.addEventListener('click', lerSeguido); lerBig.addEventListener('click', lerSeguido);
  desCar(); setTimeout(() => inp.focus(), 200);
}
// 💳 cobrança por aproximação no celular (InfiniteTap da InfinitePay): abre o app da InfinitePay com o valor e o código da pré-venda;
// ao terminar, a InfinitePay abre a página de volta do app, que marca a pré-venda como paga (NSU e autorização)
function pvCobrarTap(b, p) {
  const v = Math.round(p.total * 100), ops = [['Débito', 'pri', () => ir('debit', 1, v)], ['Crédito à vista', '', () => ir('credit', 1, v)]], A = p.acr;
  // 💳 Black: de A.min a A.max vezes a cliente paga +A.pct% (o valor cobrado já vai com o acréscimo)
  if (A) { const tA = pvTotAcr_(p), vA = Math.round(tA * 100); for (let n = A.min; n <= A.max; n++) if (vA / n >= 100) ops.push(['Crédito ' + n + 'x de ' + rs(tA / n) + ' (total ' + rs(tA) + ' · +' + A.pct + '%)', '', () => ir('credit', n, vA)]); }
  else [2, 3, 4, 5, 6].forEach((n) => { if (v / n >= 100) ops.push(['Crédito ' + n + 'x de ' + rs(p.total / n), '', () => ir('credit', n, v)]); });
  if (S.cargo === 'ADMIN') ops.push(['🧪 Teste: R$ 1,00 no crédito', '', () => ir('credit', 1, 100)], ['🧪 Teste: R$ 1,00 no débito', '', () => ir('debit', 1, 100)]);
  function ir(met, n, cent) {
    const q = { amount: cent, payment_method: met, order_id: p.tk, result_url: n > 1 ? String(p.tapVolta).replace(/tap=1$/, 'tap=p' + n) : p.tapVolta, app_client_referrer: 'amorata-equipe' }; if (met === 'credit') q.installments = n; if (/iPhone|iPad|iPod/.test(navigator.userAgent)) q.af_force_deeplink = 'true';
    const url = 'infinitepaydash://infinitetap-app?' + Object.keys(q).map((k) => k + '=' + encodeURIComponent(q[k])).join('&');
    toast('Abrindo a InfinitePay…'); pvCobrarTap.esperando = { id: p.id, b: b, t: Date.now() }; window.location.href = url;
    setTimeout(() => { if (!document.hidden && pvCobrarTap.esperando && Date.now() - pvCobrarTap.esperando.t < 4000) toast('Não abriu? Confira se o app da InfinitePay está instalado e logado na conta da loja.'); }, 2500);
  }
  escolher('Cobrar ' + rs(p.total) + ' · ' + p.num, 'A cliente aproxima o cartão no seu celular. Ao terminar, a pré-venda fica paga sozinha.' + (A ? ' Black: parcelado de ' + A.min + 'x a ' + A.max + 'x tem acréscimo de ' + A.pct + '%.' : ''), ops);
}
function pvTotAcr_(p) { return p.acr ? Math.round(p.total * (100 + p.acr.pct)) / 100 : p.total;
}
// voltou da InfinitePay: confere se a pré-venda já ficou paga
// abre o WhatsApp direto no app (no app instalado no iPhone, o wa.me abria uma tela em branco do navegador)
function abrirWhats(fone, tx) {
  const n = '55' + String(fone || '').replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, ''), t0 = Date.now();
  window.location.href = 'whatsapp://send?phone=' + n + '&text=' + encodeURIComponent(tx);
  setTimeout(() => { if (!document.hidden && Date.now() - t0 < 3000) window.open('https://wa.me/' + n + '?text=' + encodeURIComponent(tx), '_blank'); }, 1500);
}
// 🔔 enquanto espera a cliente pagar o link: confere a cada 10 s e avisa na tela quando cair
function pvVigiar(b, p) {
  clearInterval(pvVigiar.t); const ini = Date.now();
  pvVigiar.t = setInterval(() => { if (Date.now() - ini > 30 * 60000) { clearInterval(pvVigiar.t); return; } if (document.hidden) return;
    google.script.run.withSuccessHandler((np) => { if (!np || np.status !== 'paga') return; clearInterval(pvVigiar.t); pvCobrarTap.esperando = null; pvPagou(np); if (b && b.isConnected) pvCaixaUI(b, np); }).withFailureHandler(() => {}).pvVer(S.token, p.id);
  }, 10000);
}
function pvPagou(p) {
  try { navigator.vibrate && navigator.vibrate([200, 100, 200, 100, 400]); } catch (e) {}
  try { const ac = new (window.AudioContext || window.webkitAudioContext)(); [0, 0.18, 0.36].forEach((t, i) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = [660, 880, 1320][i]; g.gain.setValueAtTime(0.2, ac.currentTime + t); g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + t + 0.35); o.connect(g); g.connect(ac.destination); o.start(ac.currentTime + t); o.stop(ac.currentTime + t + 0.4); }); } catch (e) {}
  const ant = $('festa'); if (ant) ant.remove(); const f = el('div'); f.id = 'festa'; const fc = el('div', 'fc');
  fc.append(el('div', '', '💰'), el('h2', '', 'Pagamento aprovado!'), el('div', 'sub', (p.cliente ? primeiroNome(p.cliente) + ' pagou a ' : 'A cliente pagou a ') + p.num + ' · ' + rs(p.total) + (p.pagamento ? ' · ' + String(p.pagamento).replace(/ · NSU.*$/, '') : '') + '. Pode separar as peças!'));
  fc.firstChild.style.cssText = 'font-size:64px'; const ok = el('button', 'btn pri big', 'Oba! 💜'); ok.addEventListener('click', () => f.remove()); fc.append(ok); f.append(fc); f.addEventListener('click', (ev) => { if (ev.target === f) f.remove(); }); document.body.append(f);
}
document.addEventListener('visibilitychange', () => { const w = pvCobrarTap.esperando; if (document.hidden || !w || Date.now() - w.t > 15 * 60000) return;
  const conf = (n) => rodar('pvLista', [S.token, PVD.loja, ''], (r) => { const p = r.lista.find((x) => x.id === w.id); if (!p) return; if (p.status === 'paga') { pvCobrarTap.esperando = null; toast('✅ Pagamento aprovado!'); if (w.b && w.b.isConnected) pvCaixaUI(w.b, p); } else if (n < 4) setTimeout(() => conf(n + 1), 4000); });
  setTimeout(() => conf(0), 1500); });
// link curto do pagamento (…/amorata-equipe/?pg=código): a cliente abre e vai direto para o checkout da InfinitePay
(function () { const pg = new URLSearchParams(location.search).get('pg'); if (!pg) return;
  const tela = (ic, t, s2) => { let o = document.getElementById('pg-tela'); if (!o) { o = document.createElement('div'); o.id = 'pg-tela'; o.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#f7f4f1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:24px;font-family:system-ui,-apple-system,sans-serif;color:#1f1e1d'; (document.body || document.documentElement).append(o); } o.innerHTML = '<div style="font-family:Georgia,serif;letter-spacing:6px;color:#6e2349;margin-bottom:18px">AMORATA</div><div style="font-size:54px">' + ic + '</div><h2 style="margin:10px 0 6px">' + t + '</h2><p style="color:#6b6862;max-width:340px">' + (s2 || '') + '</p>'; };
  const ir = () => { tela('💳', 'Abrindo o pagamento…', 'Você vai pagar com segurança pela InfinitePay (Pix ou cartão).');
    google.script.run.withSuccessHandler((r) => { if (r && r.url) location.replace(r.url); else tela('💜', 'Este pedido já está pago', 'Obrigada pela compra!'); }).withFailureHandler((e) => tela('⚠️', 'Não foi possível abrir o pagamento', String((e && e.message) || e).replace(/^Error:\s*/, ''))).pvAbrirPagamento(pg); };
  if (document.body) ir(); else document.addEventListener('DOMContentLoaded', ir); })();
// 💠 Pix copia e cola com o valor (padrão do Banco Central, gerado aqui mesmo: sem taxa e sem serviço de fora); confirmação manual ("O Pix caiu na conta da loja")
function pixCodigo(chave, nome, cidade, valor, txid) {
  const lim = (t, n) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9 ]/g, '').slice(0, n);
  const f = (id, v) => id + String(v.length).padStart(2, '0') + v;
  const mai = f('00', 'br.gov.bcb.pix') + f('01', String(chave).trim());
  let s = f('00', '01') + f('26', mai) + f('52', '0000') + f('53', '986') + f('54', Number(valor).toFixed(2)) + f('58', 'BR') + f('59', lim(nome, 25)) + f('60', lim(cidade, 15)) + f('62', f('05', String(txid).replace(/[^A-Za-z0-9]/g, '').slice(0, 25) || '***')) + '6304';
  let crc = 0xFFFF; for (let i = 0; i < s.length; i++) { crc ^= s.charCodeAt(i) << 8; for (let j = 0; j < 8; j++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xFFFF : (crc << 1) & 0xFFFF; }
  return s + crc.toString(16).toUpperCase().padStart(4, '0');
}
function carregarQR() { if (window.qrcode) return Promise.resolve(); return new Promise((ok, err) => { const sc = document.createElement('script'); sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js'; sc.onload = ok; sc.onerror = err; document.head.append(sc); }); }
function pvPixUI(p, b) {
  const cod = pixCodigo(p.pix.chave, p.pix.nome, p.pix.cidade, p.total, p.num), ant = $('festa'); if (ant) ant.remove();
  const f = el('div'); f.id = 'festa'; const fc = el('div', 'fc'), qr = el('div'); qr.style.cssText = 'width:220px;height:220px;margin:6px auto 10px;background:#fff;display:flex;align-items:center;justify-content:center;border-radius:12px'; qr.textContent = 'Gerando o QR Code…';
  const ta = el('textarea'); ta.readOnly = true; ta.rows = 3; ta.value = cod; ta.style.cssText = 'width:100%;box-sizing:border-box;font:12px monospace;border:1px solid var(--line);border-radius:10px;padding:8px;resize:none';
  const cp = el('button', 'btn pri big', '📋 Copiar o código Pix'), wa = el('button', 'btn big', '📲 Enviar o código no WhatsApp da cliente'), x = el('button', 'btn sm', 'Fechar'); x.style.cssText = 'margin:4px auto 0;border:0;background:none;color:var(--muted)';
  cp.addEventListener('click', () => { try { navigator.clipboard.writeText(cod).then(() => toast('Código copiado ✓')); } catch (e) { ta.select(); document.execCommand('copy'); toast('Código copiado ✓'); } });
  wa.addEventListener('click', async () => { let fone = String(p.fone || '').replace(/\D/g, ''); if (fone.length < 10) { const n = await pergunta_('Celular da cliente com DDD:', ''); if (n == null) return; fone = String(n).replace(/\D/g, ''); if (fone.length < 10) { toast('Celular inválido.'); return; } p.fone = fone; }
    // só o código na mensagem: a cliente copia a mensagem inteira e cola no banco
    abrirWhats(fone, cod); });
  x.addEventListener('click', () => f.remove()); f.addEventListener('click', (ev) => { if (ev.target === f) f.remove(); });
  const ok = el('button', 'btn big', '✅ O Pix caiu na conta da loja'); ok.addEventListener('click', () => escolher('Confirmar o Pix de ' + rs(p.total) + '?', 'Confira na conta da loja se o Pix caiu antes de confirmar.', [['Sim, o Pix caiu', 'pri', () => rodar('pvPagoManual', [S.token, p.id, 'Pix'], (np) => { f.remove(); toast('Paga ✓'); if (b) pvCaixaUI(b, np); })]]));
  const bts = el('div', 'pv-bts'); bts.append(cp, wa, ok, x);
  fc.append(el('div', 'mini', '💠 Pix ' + rs(p.total) + ' · ' + p.num), qr, ta, el('div', 'sub', 'Chave: ' + p.pix.chave + '. Depois que o Pix cair na conta da loja, toque em "O Pix caiu na conta da loja".'), bts); f.append(fc); document.body.append(f);
  carregarQR().then(() => { const q = qrcode(0, 'M'); q.addData(cod); q.make(); qr.innerHTML = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); const sv = qr.querySelector('svg'); if (sv) { sv.style.width = '100%'; sv.style.height = '100%'; } }).catch(() => { qr.textContent = 'Sem internet para o QR: use o código copia e cola.'; });
}
// 🔗 link de pagamento da InfinitePay (cai na conta da loja da pré-venda); a pré-venda fica paga sozinha quando a cliente pagar
function pvEnviarLink(b, p, bt) {
  let fone = String(p.fone || '').replace(/\D/g, '');
  // sem celular na pré-venda: com CPF, o servidor puxa do cadastro do USE; só pergunta se o cadastro também não tiver
  const pedir = async () => { const f = await pergunta_('Celular da cliente com DDD (o link vai direto para o WhatsApp dela):', '', 'tel'); if (f == null) return false; const n = String(f).replace(/\D/g, ''); if (n.length < 10 || n.length > 13) { toast('Celular inválido: coloque o DDD e o número.'); return false; } p.fone = fone = n; return true; };
  if (fone.length < 10 && !p.cpf) { pedir().then((ok) => { if (ok) pvEnviarLink(b, p, bt); }); return; }
  if (p.acr) { escolher('Link de pagamento · ' + p.num, 'Black: no parcelado (' + p.acr.min + 'x a ' + (p.acr.maxLink || p.acr.max) + 'x) a cliente paga +' + p.acr.pct + '%. Combine com ela antes de mandar.', [['À vista · ' + rs(p.total) + ' (Pix, débito ou crédito 1x)', 'pri', () => { fechar(); pvGerarLink_(b, p, bt, fone, false); }], ['Parcelado até ' + (p.acr.maxLink || p.acr.max) + 'x · ' + rs(pvTotAcr_(p)) + ' (+' + p.acr.pct + '%)', '', () => { fechar(); pvGerarLink_(b, p, bt, fone, true); }]]); return; }
  pvGerarLink_(b, p, bt, fone, false);
}
function pvGerarLink_(b, p, bt, fone, parcelado) {
  const t0 = bt.textContent; bt.disabled = true; bt.textContent = 'Gerando o link…';
  rodar('pvLinkPagamento', [S.token, p.id, fone, !!parcelado], (r) => { p.acrescimo = r.acrescimo || 0; bt.disabled = false; bt.textContent = '🔗 Reenviar link de pagamento'; p.linkPag = r.url; pvCobrarTap.esperando = { id: p.id, b: b, t: Date.now() };
    const tot = Number(String(r.total).replace(',', '.')) + (Number(r.acrescimo) || 0);
    const tx = 'Oi, ' + (r.cliente ? primeiroNome(r.cliente) : 'tudo bem') + '! Segue o link para pagamento da sua compra na Amorata (' + r.num + ' · ' + rs(tot) + (r.acrescimo ? ', já com o acréscimo do parcelamento' : '') + '): ' + r.url + (r.acrescimo ? '\nPode parcelar no cartão' + (r.semJuros > 0 ? ' em até ' + r.semJuros + 'x' : '') : (r.semJuros === 1 ? '\nPode pagar no Pix ou no cartão à vista' : '\nPode pagar no Pix ou no cartão' + (r.semJuros > 1 ? ' em até ' + r.semJuros + 'x sem juros' : ''))) + ' 💜';
    fone = String(r.fone || fone).replace(/\D/g, '');
    pvVigiar(b, p);
    if (fone.length >= 10) { abrirWhats(fone, tx); return; }
    if (navigator.share) { navigator.share({ text: tx }).catch(() => {}); return; }
    try { navigator.clipboard.writeText(tx); toast('Link copiado: cole no WhatsApp da cliente.'); } catch (e) { escolher('Link de pagamento', r.url, []); }
  }, (m) => { bt.disabled = false; bt.textContent = t0; if (/SEM_CELULAR/.test(String(m))) pedir().then((ok) => { if (ok) pvEnviarLink(b, p, bt); }); });
}
function pvTagsUI(b) {
  rodar('pvTagsCfg', [S.token, null], (r) => { b.replaceChildren(); const c = el('div', 'card'); c.append(el('b', '', '⚙️ InfiniteTag de cada loja'), el('div', 'sub', 'O @ da conta InfinitePay de cada CNPJ (sem o $). O link de pagamento cai na conta da loja da pré-venda.')); const ins = {};
    c.append(el('div', 'sub', 'Chave do Checkout Integrado (começa com inchk_): com ela, a loja assume a taxa em até ' + r.parcelasSemJuros + 'x (a cliente paga sem juros). Crie no app ou na Conta Web da InfinitePay › Configurações do Checkout › Checkout Integrado. Deixe em branco para manter; digite - para apagar.')); const ks = {}, pxs = {};
    r.lojas.forEach((l) => { const w = el('label', 'pv-lb', l), i = el('input'), k = el('input'); i.value = r.tags[l] || ''; i.placeholder = 'InfiniteTag, ex.: amorata-' + l.toLowerCase().split(' ')[0]; k.type = 'password'; k.autocomplete = 'off'; k.placeholder = r.temChave[l] ? '✓ chave cadastrada' : 'chave inchk_… (sem ela, a taxa vai para a cliente)'; k.style.marginTop = '4px'; const pxi = el('input'); pxi.value = (r.pix || {})[l] || ''; pxi.placeholder = 'chave Pix da loja (para o Pix copia e cola)'; pxi.style.marginTop = '4px'; w.append(i, k, pxi); c.append(w); ins[l] = i; ks[l] = k; pxs[l] = pxi; });
    const sv = el('button', 'btn pri big', 'Salvar'); sv.addEventListener('click', () => { const o = { chaves: {}, pix: {} }; Object.keys(ins).forEach((l) => { o[l] = ins[l].value; o.chaves[l] = ks[l].value.trim(); o.pix[l] = pxs[l].value.trim(); }); rodar('pvTagsCfg', [S.token, o], () => { toast('Salvo ✓'); pvListaUI(b); }); });
    const vt = el('button', 'btn big', '← Voltar'); vt.addEventListener('click', () => pvListaUI(b)); c.append(sv, vt); b.append(c); });
}
// tela para mostrar no caixa: número, CPF, vendedora e o código de barras de cada peça
function pvCaixaUI(b, p) {
  const cobrar = p.modo === 'comigo' && (p.status === 'aberta' || p.status === 'reservada');
  b.replaceChildren(); const h = el('div', 'pv-hero'); h.append(el('div', 'k', p.status === 'paga' ? 'Paga · o caixa lança no USE' : cobrar ? 'Cobrar da cliente' : 'Mostre esta tela no caixa'), el('div', 'n', p.num), el('div', 's', primeiroNome(p.vendedora) + (p.canal === 'online' ? ' · 📱 online' : '') + ' · ' + p.itens.reduce((a, i) => a + i.qt, 0) + ' peça(s)' + (p.entrega ? ' + entrega' : '') + ' · ' + rs(p.total) + (p.reservaAte ? ' · reservada até ' + p.reservaAte.slice(11, 16) : ''))); b.append(h);
  // na ordem em que o USE pede: 1 vendedora, 2 cliente, 3 produtos — um código por vez, bem separados (o leitor não pega o vizinho)
  const etapa = (n, tit) => { const c = el('div', 'card pv-et'); c.append(el('div', 'pv-etn', n + ' · ' + tit)); return c; };
  const top = [];
  // no USE, o cliente tem 2 campos (nº da loja e o código): o código de barras leva a loja + TAB + o CPF; o vendedor já vem com a loja, vai só o código
  const lj = { 'Cerâmica': 1, 'Via Verde': 2, 'Cruzeiro do Sul': 3, 'Via Norte': 4, 'Sumaúma': 5 }[p.loja] || '', comLoja = (x) => (lj ? lj + '\t' : '') + x;
  if (p.cod) { const c = etapa(1, p.canal === 'online' ? 'Vendedora · online' : 'Vendedora'); c.append(codBarras(p.cod, 2, 90), el('div', 'pv-cod', p.cod + ' · ' + primeiroNome(p.vendedora) + (p.canal === 'online' ? ' ON-LINE' : ''))); top.push(c); }
  // 🆕 cliente nova: no lugar do código de barras (ela ainda não existe no USE), os dados para o caixa cadastrar, cada um com botão de copiar
  if (p.cpf && p.nova) { const c = etapa(p.cod ? 2 : 1, 'Cliente nova · cadastrar no USE'); c.style.textAlign = 'left';
    c.append(el('div', 'sub', 'Ela ainda não tem cadastro. Cadastre no USE com estes dados e depois informe o CPF na venda.'));
    const fmtCpf = (x) => String(x).replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4'), fmtFone = (x) => String(x || '').replace(/\D/g, '').replace(/(\d{2})(\d{4,5})(\d{4})$/, '($1) $2-$3');
    const fmtNasc = (x) => /^\d{4}-\d{2}-\d{2}/.test(String(x)) ? String(x).slice(8, 10) + '/' + String(x).slice(5, 7) + '/' + String(x).slice(0, 4) : String(x || '');
    [['Nome', p.cliente, p.cliente], ['CPF', fmtCpf(p.cpf), p.cpf], ['Celular', fmtFone(p.fone), String(p.fone || '').replace(/\D/g, '')], ['Nascimento', fmtNasc(p.novaNasc), fmtNasc(p.novaNasc)], ['E-mail', p.novaEmail, p.novaEmail], ['Loja', lj ? lj + ' · ' + p.loja : p.loja, String(lj || '')]].forEach(([k, v, cp]) => {
      if (!v) return; const ln = el('div', 'pv-cn'), tx = el('div'); tx.append(el('div', 'pv-cnk', k), el('div', 'pv-cnv', v)); ln.append(tx);
      if (cp) { const b2 = el('button', 'btn sm', '📋'); b2.title = 'Copiar ' + k; b2.addEventListener('click', () => { try { navigator.clipboard.writeText(cp).then(() => toast(k + ' copiado'), () => toast('Não consegui copiar.')); } catch (e) { toast('Não consegui copiar.'); } }); ln.append(b2); }
      c.append(ln); });
    top.push(c); }
  else if (p.cpf) { const c = etapa(p.cod ? 2 : 1, 'Cliente · CPF'); c.append(codBarras(comLoja(p.cpf), 2, 90), el('div', 'pv-cod', (lj ? lj + ' ⇥ ' : '') + (p.cliente ? primeiroNome(p.cliente) + ' · ' : '') + p.cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4') + (p.nova ? ' · NOVA' : ''))); top.push(c); }
  if (cobrar && p.linkPag) pvVigiar(b, p); else if (!cobrar) clearInterval(pvVigiar.t);
  // ✏️ a cliente mudou de ideia: volta para as peças (incluir ou tirar) enquanto ainda não pagou
  if (p.status === 'aberta' || p.status === 'reservada') { const ed = el('button', 'btn big', '✏️ Incluir ou tirar peças'); ed.addEventListener('click', () => pvEditarUI(b, p, ed)); b.append(ed); }
  if (cobrar && p.tk) { const cb = el('div', 'card pv-cobrar'), bw = el('div', 'pv-bts'); cb.append(el('b', '', '📲 Como a cliente vai pagar?'), el('div', 'sub', rs(p.total) + ' · cartão e link confirmam sozinhos')); if (p.acr) cb.append(el('div', 'card pv-nova', '🖤 Black: parcelado de ' + p.acr.min + 'x a ' + p.acr.max + 'x tem acréscimo de ' + p.acr.pct + '% → ' + rs(pvTotAcr_(p)) + '. À vista continua ' + rs(p.total) + '.'));
    const tap = el('button', 'btn pri big', '💳 Cartão por aproximação'); tap.addEventListener('click', () => pvCobrarTap(b, p));
    const lk = el('button', 'btn big', p.linkPag ? '🔗 Reenviar link' : '🔗 Link de pagamento'); lk.addEventListener('click', () => pvEnviarLink(b, p, lk));
    if (p.pix) { const pc = el('button', 'btn big', '💠 Pix / QR Code'); pc.addEventListener('click', () => pvPixUI(p, b)); bw.append(pc); }
    const maq = (n) => fechar() || rodar('pvPagoManual', [S.token, p.id, 'Maquininha', n], (np) => { toast('Paga ✓'); pvCaixaUI(b, np); });
    const px = el('button', 'btn big', p.acr ? '💳 Cobrar na maquininha da loja' : '✅ Recebi na maquininha da loja'); px.addEventListener('click', () => {
      if (!p.acr) { escolher('Confirmar ' + rs(p.total) + ' na maquininha?', 'Confira se o pagamento foi aprovado na maquininha da loja antes de confirmar.', [['Sim, foi aprovado', 'pri', () => maq(1)]]); return; }
      // 💳 Black: parcelado na maquininha também tem acréscimo; a vendedora escolhe como passou e o app mostra o valor certo
      // 1) como a cliente vai pagar → 2) "Cobre R$ X" (o valor certo para digitar na maquininha) → 3) aprovado
      const tA = pvTotAcr_(p), ops = [['À vista (débito, crédito 1x ou Pix) · ' + rs(p.total), 'pri', () => { fechar(); escolher('Cobre ' + rs(p.total), 'Digite ' + rs(p.total) + ' na maquininha (débito, crédito à vista ou Pix).\nQuando aprovar, toque abaixo.', [['✅ Aprovado na maquininha', 'pri', () => maq(1)]]); }]];
      for (let n = p.acr.min; n <= p.acr.max; n++) ops.push([n + 'x de ' + rs(tA / n) + ' · total ' + rs(tA), '', () => { fechar(); escolher('Cobre ' + rs(tA) + ' em ' + n + 'x', 'Digite ' + rs(tA) + ' na maquininha, crédito parcelado em ' + n + 'x (' + n + 'x de ' + rs(tA / n) + ').\nJá inclui ' + rs(tA - p.total) + ' de acréscimo (' + p.acr.pct + '%). Quando aprovar, toque abaixo.', [['✅ Aprovado na maquininha', 'pri', () => maq(n)]]); }]);
      escolher('Como a cliente vai pagar?', 'Black: parcelado de ' + p.acr.min + 'x a ' + p.acr.max + 'x tem acréscimo de ' + p.acr.pct + '%. À vista: ' + rs(p.total) + '.', ops); });
    bw.prepend(tap); bw.append(lk, px);
    if (p.linkPag) { const lp = el('button', 'btn big', '✅ A cliente pagou o link'); lp.addEventListener('click', () => escolher('Confirmar ' + rs(p.total) + ' pago pelo link?', 'Confira no app da InfinitePay da loja se o pagamento aparece aprovado antes de confirmar.', [['Sim, está aprovado', 'pri', () => rodar('pvPagoManual', [S.token, p.id, 'Link InfinitePay'], (np) => { toast('Paga ✓'); pvCaixaUI(b, np); })]])); bw.append(lp); }
    cb.append(bw); b.append(cb); }
  if (!cobrar && p.acr && !(p.acrescimo > 0) && (p.status === 'aberta' || p.status === 'reservada')) b.append(el('div', 'card pv-nova', '🖤 Black · caixa: se a cliente parcelar de ' + p.acr.min + 'x a ' + p.acr.max + 'x, passe ' + rs(pvTotAcr_(p)) + ' (+' + p.acr.pct + '%: ' + rs(pvTotAcr_(p) - p.total) + '). À vista: ' + rs(p.total) + '.'));
  if (p.acrescimo > 0 && p.status !== 'desistiu' && p.status !== 'cancelada') b.append(el('div', 'card pv-nova', '💳 Parcelado com acréscimo: a cliente pagou ' + rs(p.total + p.acrescimo) + ' (' + rs(p.total) + ' + ' + rs(p.acrescimo) + '). Caixa: lance o acréscimo de ' + rs(p.acrescimo) + ' na venda do USE.'));
  if (p.cashback) b.append(el('div', 'card pv-cash', '💜 Cashback de ' + rs(p.cashback) + ' já descontado do total. Caixa: resgate o cashback da cliente no USE ao lançar a venda.'));
  if (p.pagamento && p.status === 'paga') b.append(el('div', 'card pv-pago', '✅ A cliente já pagou (' + p.pagamento + '). Caixa: lance a venda no USE bipando os códigos abaixo e marque "Lançada no USE".'));
  if (p.link && p.status !== 'desistiu' && p.status !== 'cancelada') { const cp = el('div', 'card pv-comp'); cp.append(el('b', '', '🧾 Comprovante de troca digital'), el('div', 'sub', 'Peças e prazo de troca (' + (p.prazo || 7) + ' dias, só nesta loja) no celular da cliente.'));
    const bw = el('div', 'pv-bts'); if (p.fone) { const wa = el('button', 'btn pri big', '📲 Enviar pelo WhatsApp'); wa.addEventListener('click', () => { const tx = 'Oi, ' + (p.cliente ? primeiroNome(p.cliente) : 'tudo bem') + '! Obrigada pela compra na Amorata 💜\nAqui está o seu comprovante de troca (' + p.num + '): ' + p.link; abrirWhats(p.fone, tx); }); bw.append(wa); }
    const ver = el('button', 'btn big', 'Ver o comprovante'); ver.addEventListener('click', () => window.open(p.link, '_blank')); bw.append(ver); cp.append(bw); b.append(cp); }
  if (cobrar) { const ds = el('button', 'btn big', chefe() ? 'Cliente desistiu' : 'Pedir cancelamento à gerente'); ds.addEventListener('click', () => !chefe() ? pvPedirCanc_(p) : escolher('Por que não fechou?', p.num, ['Achou caro', 'Não tinha o tamanho/cor', 'Vai pensar', 'Desistiu do pagamento', 'Outro'].map((m) => [m, '', () => rodar('pvStatus', [S.token, p.id, 'desistiu', m], () => { toast('Registrado.'); pvListaUI(b); })]))); const vt0 = el('button', 'btn big', '← Pré-vendas de hoje'); vt0.addEventListener('click', () => pvListaUI(b)); b.append(ds, vt0); return; }
  top.forEach((c) => b.append(c));
  const c = etapa(top.length + 1, 'Produtos'); p.itens.forEach((it) => { const d = el('div', 'pv-it'); const cod = it.cb || it.prod; for (let q = 0; q < it.qt; q++) { if (cod) { if (q) d.append(el('div', 'pv-sep')); d.append(codBarras(cod, 2, 64)); } }
    d.append(el('div', 'pv-nm', it.nome + ' · ' + it.cor + ' · ' + it.tam + (it.qt > 1 ? ' · ' + it.qt + ' un' : '')), el('div', 'pv-cod', cod ? cod + ' · ref ' + it.ref : 'ref ' + it.ref + ' (sem código de barras: digite a referência)')); c.append(d); });
  if (p.entrega) c.append(el('div', 'pv-it', '🛵 Taxa de entrega: ' + rs(p.entrega) + ' (lançar no USE como frete/entrega)'));
  b.append(c, el('div', 'sub', 'Aumente o brilho da tela. Se o leitor não pegar, o caixa digita os números embaixo das barras.'));
  if (p.status === 'aberta' || p.status === 'reservada' || p.status === 'paga') { const bts = el('div', 'pv-bts'), ok = el('button', 'btn pri big', p.status === 'paga' ? '✓ Lançada no USE' : '✓ Venda concluída'), ds = el('button', 'btn big', !chefe() ? 'Pedir cancelamento à gerente' : p.status === 'paga' ? 'Cancelar (devolveu o dinheiro)' : 'Cliente desistiu');
    ok.addEventListener('click', () => rodar('pvStatus', [S.token, p.id, 'vendida', ''], () => { toast('Pré-venda concluída ✓'); pvListaUI(b); }));
    ds.addEventListener('click', () => !chefe() ? pvPedirCanc_(p) : p.status === 'paga' ? escolher('Cancelar ' + p.num + '?', 'Use só se a cliente desistiu e recebeu o dinheiro de volta.', [['Cancelar a pré-venda', 'pri', () => rodar('pvStatus', [S.token, p.id, 'cancelada', 'devolveu o dinheiro'], () => { toast('Cancelada.'); pvListaUI(b); })]]) : escolher('Por que não fechou?', p.num, ['Achou caro', 'Não tinha o tamanho/cor', 'Vai pensar', 'Desistiu no caixa', 'Outro'].map((m) => [m, '', () => rodar('pvStatus', [S.token, p.id, 'desistiu', m], () => { toast('Registrado.'); pvListaUI(b); })])));
    bts.append(ok, ds); b.append(bts); }
  const vt = el('button', 'btn big', '← Pré-vendas de hoje'); vt.addEventListener('click', () => pvListaUI(b)); b.append(vt);
}
// consultora não cancela pré-venda: pede à gerente (Jonatan, 19/11)
function pvPedirCanc_(p) { escolher('Pedir cancelamento de ' + p.num, 'A gerente recebe o pedido e decide se cancela.', ['Cliente desistiu', 'Achou caro', 'Não tinha o tamanho/cor', 'Desistiu do pagamento', 'Pré-venda errada / duplicada', 'Outro'].map((m) => [m, '', () => { fechar(); rodar('pvPedirCancelar', [S.token, p.id, m], (n) => toast(n ? 'Pedido enviado à gerente ✓' : 'Pedido registrado.')); }])); }
// 📣 compartilhar uma conquista (foguete, meta do dia, medalha) no mural ou no status, com uma imagem pronta
function imgConquista(c) {
  const W = 1080, H = 1500, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#6e2349'); gr.addColorStop(1, '#a3588a'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 70; i++) { g.beginPath(); g.arc(Math.random() * W, Math.random() * H, Math.random() * 3 + 1, 0, 7); g.fill(); }
  const F = '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif', T = (t, y, sz, cor, peso, fam) => { g.font = (peso || 400) + ' ' + sz + 'px ' + (fam || F); g.fillStyle = cor; g.textAlign = 'center'; g.fillText(t, W / 2, y); };
  const quebra = (t, sz, peso, max) => { g.font = (peso || 400) + ' ' + sz + 'px ' + F; const out = []; let l = ''; String(t).split(' ').forEach((w) => { const tt = l ? l + ' ' + w : w; if (g.measureText(tt).width > max && l) { out.push(l); l = w; } else l = tt; }); if (l) out.push(l); return out; };
  T('A M O R A T A', 140, 34, 'rgba(255,255,255,.85)', 400, 'Georgia,serif');
  T(c.emoji, 520, 260, '#fff'); T(String(c.mini || '').toUpperCase(), 660, 34, '#ffd77a', 700);
  let y = 760; quebra(c.titulo, 72, 700, 940).forEach((l) => { T(l, y, 72, '#fff', 700); y += 86; });
  y += 10; quebra(c.sub || '', 38, 400, 900).slice(0, 4).forEach((l) => { T(l, y, 38, 'rgba(255,255,255,.9)'); y += 52; });
  g.fillStyle = 'rgba(255,255,255,.16)'; const bw = 640; g.beginPath(); g.roundRect ? g.roundRect((W - bw) / 2, H - 260, bw, 110, 55) : g.rect((W - bw) / 2, H - 260, bw, 110); g.fill();
  T('💜 ' + primeiroNome(S.nome) + (S.loja && S.loja !== 'TODAS' ? ' · ' + S.loja : ''), H - 190, 44, '#fff', 600);
  return cv.toDataURL('image/jpeg', 0.85);
}
function abrirCompartilhar(c) {
  const ant = $('festa'); if (ant) ant.remove(); const f = el('div'); f.id = 'festa'; const fc = el('div', 'fc'), img = el('img'); let du = ''; try { du = imgConquista(c); } catch (e) {}
  img.src = du; img.style.cssText = 'width:62%;border-radius:14px;display:block;margin:0 auto 12px;box-shadow:0 6px 18px rgba(0,0,0,.18)';
  const tx = el('textarea'); tx.rows = 2; tx.maxLength = 280; tx.placeholder = 'Quer escrever algo? (opcional)'; tx.style.cssText = 'width:100%;box-sizing:border-box;border:1px solid var(--line);border-radius:12px;padding:10px;font:inherit;resize:none;margin-bottom:8px';
  const mu = el('button', 'btn pri big', '📣 Publicar no mural'), st = el('button', 'btn big', '✨ Postar no status (24 h)'), x = el('button', 'btn sm', 'Cancelar'); x.style.cssText = 'margin:2px auto 0;border:0;background:none;color:var(--muted)';
  const sai = () => f.remove(), bts = el('div'); bts.style.cssText = 'display:flex;flex-direction:column;gap:8px'; x.addEventListener('click', sai); f.addEventListener('click', (ev) => { if (ev.target === f) sai(); });
  mu.addEventListener('click', () => { const t = tx.value.trim(); sai(); toast('Publicando no mural…');
    const ok = () => { toast('Publicado no mural 🎉'); if (aba === 'mural') { try { carregarMural(); } catch (e) {} } };
    if (c.medalhas) rodar('compartilharConquista', [S.token, c.medalhas, t], ok); else rodar('postarConquista', [S.token, c.tipo || 'outro', c.texto + (t ? '\n' + t : ''), du || null], ok); });
  st.addEventListener('click', () => { if (!du) { toast('Não deu para montar a imagem.'); return; } const t = tx.value.trim(); sai(); toast('Postando no status…');
    rodar('statusPostar', [S.token, 'foto', du, (t || c.texto).slice(0, 140), 0], (r) => { ST = r; try { desenharStatus(); } catch (e) {} toast('Status publicado! Some em 24 h ✨'); }); });
  bts.append(tx, mu, st, x); fc.append(el('div', 'mini', 'Compartilhar conquista'), img, bts); f.append(fc); document.body.append(f);
}
// 🚀 foguete decolando a cada nível da meta do dia batido (1× · 1,5× · 2× · 3×) — mostra uma vez por nível, por dia
const FOG_TXT = ['', 'Meta do dia batida!', '1,5× a meta do dia!', '2× a meta do dia!', '3× a meta do dia! Foguete máximo!'];
function checarFoguetes() {
  if (!S || telaLoja() || !S.cargo || S.cargo !== 'VENDEDORA') return; if (checarFoguetes.em) return; checarFoguetes.em = 1;
  google.script.run.withSuccessHandler((r) => { checarFoguetes.em = 0; if (!r || !r.nivel) return; let vis = 0; const k = 'fog_' + r.d; try { vis = +(localStorage.getItem(k) || 0); } catch (e) { return; }
    if (r.nivel <= vis) return; if ($('festa') || $('fog') || $('caminho')) { setTimeout(checarFoguetes, 5000); return; } try { localStorage.setItem(k, String(r.nivel)); } catch (e) {} decolarFoguete(r, vis); })
    .withFailureHandler(() => { checarFoguetes.em = 0; }).foguetesHoje(S.token);
}
function decolarFoguete(r, de) {
  const f = el('div'); f.id = 'fog'; for (let i = 0; i < 46; i++) { const e = el('i', 'estr'); e.style.left = Math.random() * 100 + '%'; e.style.top = Math.random() * 78 + '%'; e.style.animationDelay = Math.random() * 1.6 + 's'; e.style.opacity = .3 + Math.random() * .7; f.append(e); }
  f.append(el('div', 'chao')); const n = Math.max(1, r.nivel - (de || 0));
  for (let i = 0; i < n; i++) { const g = el('div', 'fg'), sp = el('span', '', '🚀'); g.append(el('i', 'chama'), sp); g.style.left = 'calc(' + (50 + (i - (n - 1) / 2) * 22) + '% - 42px)'; g.style.animationDelay = '0s, ' + (1.1 + i * 0.35) + 's'; f.append(g);
    for (let j = 0; j < 7; j++) { const m = el('i', 'fumo'); m.style.left = 'calc(' + (50 + (i - (n - 1) / 2) * 22) + '% - 23px)'; m.style.setProperty('--dx', (Math.random() * 160 - 80) + 'px'); m.style.animationDelay = (1 + i * 0.35 + j * 0.08) + 's'; f.append(m); } }
  try { navigator.vibrate && navigator.vibrate([60, 40, 60, 40, 60, 40, 500]); } catch (x) {}
  const sai = () => f.remove(); document.body.append(f);
  setTimeout(() => { if (!f.isConnected) return; const c = el('div', 'fc2'); c.append(el('div', 'qt', '🚀'.repeat(r.nivel)), el('div', 'mini', r.nivel + 'º foguete do dia'), el('h3', '', FOG_TXT[r.nivel] || 'Foguete!'),
      el('p', '', 'Você já vendeu ' + rs(r.venda) + ' hoje (meta do dia ' + rs(r.metaDia) + ').' + (r.prox ? ' Próximo foguete em ' + rs(r.prox) + ': faltam ' + rs(Math.max(0, r.prox - r.venda)) + ' 💜' : ' Você chegou ao topo de hoje! 💜')));
    const ok = el('button', 'btn pri big', 'Bora! 🚀'), sh = el('button', 'btn big', '📣 Compartilhar'); ok.addEventListener('click', sai);
    sh.addEventListener('click', () => { sai(); abrirCompartilhar({ emoji: '🚀'.repeat(Math.min(r.nivel, 4)), mini: r.nivel + 'º foguete do dia', titulo: FOG_TXT[r.nivel] || 'Foguete!', sub: 'Vendi ' + rs(r.venda) + ' hoje 💜', tipo: 'meta', texto: '🚀 ' + primeiroNome(S.nome) + ' conquistou o ' + r.nivel + 'º foguete do dia: ' + (FOG_TXT[r.nivel] || '') }); });
    const bx = el('div'); bx.style.cssText = 'display:flex;flex-direction:column;gap:8px'; bx.append(ok, sh); c.append(bx); f.append(c); }, 2600 + (n - 1) * 350);
  f.addEventListener('click', (ev) => { if (ev.target === f && f.querySelector('.fc2')) sai(); });
}
setInterval(() => { if (!document.hidden) checarFoguetes(); }, 10 * 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) checarFoguetes(); });
// campeãs do dia: fotos flutuando na tela de todas (some ao fechar, volta no dia seguinte)
let CAMP = null;
function carregarCampeas() { if (!S || telaLoja()) return; checarFoguetes(); carregarPdeVenc(); setTimeout(carregarBoneco, 2500); google.script.run.withSuccessHandler((r) => { CAMP = r; bolhaCampeas(); cardMetaBatida(); }).withFailureHandler(() => {}).campeasDia(S.token); }
// card de comemoração (igual ao da medalha) para quem bateu a meta do dia — uma vez por dia
function cardMetaBatida() {
  if (!CAMP || !CAMP.lista) return; if ($('festa') || $('caminho')) { clearTimeout(cardMetaBatida.t); cardMetaBatida.t = setTimeout(cardMetaBatida, 4000); return; } const eu = CAMP.lista.find((p) => p.eu); if (!eu) return;
  const k = 'metaBatida_' + CAMP.d + '|' + (CAMP.id || ''); try { if (localStorage.getItem(k)) return; localStorage.setItem(k, '1'); } catch (e) { return; }
  try { navigator.vibrate && navigator.vibrate([100, 60, 100, 60, 400]); } catch (x) {}
  const f = el('div'); f.id = 'festa'; const cores = ['#6e2349', '#f2b01e', '#e8738a', '#1e7a46', '#7fb3e6', '#ff9f43'];
  for (let i = 0; i < 40; i++) { const c = el('i', 'cf'); c.style.left = Math.random() * 100 + '%'; c.style.background = cores[i % cores.length]; c.style.animationDuration = 2 + Math.random() * 2.5 + 's'; c.style.animationDelay = Math.random() * 0.8 + 's'; f.append(c); }
  const fc = el('div', 'fc'), DS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'], wd = DS[new Date(CAMP.d + 'T12:00:00').getDay()];
  fc.append(el('div', 'em', '🏆'), el('div', 'mini', 'Meta do dia batida!'), el('h3', '', 'Parabéns, ' + primeiroNome(S.nome) + '!'),
    el('p', '', 'Você bateu a meta de ' + wd + ', ' + isoBR(CAMP.d).slice(0, 5) + (eu.venda && eu.meta ? ': vendeu ' + rs(eu.venda) + ' para uma meta de ' + rs(eu.meta) + (eu.pct ? ' (' + Math.round(eu.pct * 100) + '%)' : '') : '') + '. Sua foto está em destaque para toda a equipe 💜'));
  const sai = () => f.remove(); f.addEventListener('click', (ev) => { if (ev.target === f) sai(); });
  const bts = el('div'); bts.style.cssText = 'display:flex;flex-direction:column;gap:8px';
  const ok = el('button', 'btn pri big', 'Obrigada! 💜'), ver = el('button', 'btn sm', 'Ver quem também bateu'); ver.style.cssText = 'margin:2px auto 0;border:0;background:none;color:var(--muted)';
  const sh = el('button', 'btn big', '📣 Compartilhar'); sh.addEventListener('click', () => { sai(); abrirCompartilhar({ emoji: '🏆', mini: 'Meta do dia batida', titulo: 'Bati a meta de ' + wd + '!', sub: eu.venda && eu.meta ? 'Vendi ' + rs(eu.venda) + ' para uma meta de ' + rs(eu.meta) : '', tipo: 'meta', texto: '🏆 ' + primeiroNome(S.nome) + ' bateu a meta do dia ' + isoBR(CAMP.d).slice(0, 5) + '!' }); });
  ok.addEventListener('click', sai); ver.addEventListener('click', () => { sai(); listaCampeas(); }); bts.append(ok, sh, ver); fc.append(bts); f.append(fc); document.body.append(f);
}
function bolhaCampeas() {
  const ant = $('camp-bolha'); if (ant) ant.remove(); if (!S || !CAMP || !CAMP.lista || !CAMP.lista.length || telaLoja()) return;
  let oc = ''; try { oc = localStorage.getItem('campOculto') || ''; } catch (e) {} if (oc === CAMP.d + '|' + (CAMP.id || '')) return;
  const b = el('div'); b.id = 'camp-bolha'; const avs = el('div', 'avs'); CAMP.lista.slice(0, 5).forEach((p, i) => { const a = avatar(p.foto, p.nome); a.style.animationDelay = (i * 0.35) + 's'; avs.append(a); });
  const x = el('button', 'xb', '×'); x.title = 'Esconder';
  b.append(el('div', 'cr', '👑'), avs, el('span', '', (CAMP.lista.length === 1 ? CAMP.lista[0].nome + ' bateu' : CAMP.lista.length + ' bateram') + ' a meta!'), x);
  x.addEventListener('click', (ev) => { ev.stopPropagation(); try { localStorage.setItem('campOculto', CAMP.d + '|' + (CAMP.id || '')); } catch (e) {} b.remove(); });
  b.addEventListener('click', listaCampeas);
  document.body.append(b);
}
function listaCampeas() {
  if (!CAMP) return; const pb = (p) => p.parabens ? ' · 👏 ' + p.parabens : '';
  escolher('🏆 Bateram a meta do dia ' + isoBR(CAMP.d), 'Toque para parabenizar a colega 👏 (ela recebe um aviso)', CAMP.lista.map((p) => [
    p.eu ? '🏆 Você! ' + (p.parabens ? p.parabens + ' colega(s) te parabenizaram 💜' : 'Parabéns!') : p.jaDei ? '✅ Você parabenizou ' + p.nome + ' · ' + p.loja + pb(p) : !p.usuario ? '💜 ' + p.nome + ' · ' + p.loja : '👏 Parabenizar ' + p.nome + ' · ' + p.loja + pb(p),
    p.eu || p.jaDei || !p.usuario ? '' : 'pri',
    () => { if (p.eu || p.jaDei || !p.usuario) { fechar(); return; } fechar(); google.script.run.withSuccessHandler((r) => { p.jaDei = true; p.parabens = (r && r.parabens) || p.parabens + 1; toast('👏 ' + p.nome + ' vai saber que você parabenizou!'); listaCampeas(); }).withFailureHandler((e) => toast((e && e.message) || 'Não deu agora.')).parabenizarCampea(S.token, p.usuario, CAMP.d); }]));
}
// ---------- 🎨 Aparência: tema (claro/escuro/automático) e tamanho da letra — vale só para este aparelho ----------
const APAR = (() => { let t = 'claro', f = 'n'; try { t = localStorage.getItem('apTema') || 'claro'; f = localStorage.getItem('apFonte') || 'n'; } catch (e) {} return { tema: t, fonte: f }; })();
function aplicarAparencia() {
  let dk = APAR.tema === 'escuro'; try { if (APAR.tema === 'auto') dk = window.matchMedia('(prefers-color-scheme: dark)').matches; } catch (e) {}
  document.documentElement.classList.toggle('dark', dk);
  document.body.style.zoom = { n: '', g: '1.12', m: '1.25' }[APAR.fonte] || '';
  try { const m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', dk ? '#141317' : '#f7f6f3'); } catch (e) {}
}
try { window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (APAR.tema === 'auto') aplicarAparencia(); }); } catch (e) {}
aplicarAparencia();
function abrirAparencia() {
  abrirDet('🎨 Aparência', (b) => {
    const desenha = () => {
      b.replaceChildren(); const c = el('div', 'card'); c.append(el('div', 'sub', 'Vale só para este celular.'), el('div', 'ap-lb', 'Tema'));
      const g1 = el('div', 'ap-g'); [['claro', '☀️ Claro'], ['escuro', '🌙 Escuro'], ['auto', '📱 Automático']].forEach(([k, t]) => { const x = el('button', 'btn' + (APAR.tema === k ? ' pri' : ''), t); x.type = 'button'; x.addEventListener('click', () => { APAR.tema = k; try { localStorage.setItem('apTema', k); } catch (e) {} aplicarAparencia(); desenha(); }); g1.append(x); });
      const g2 = el('div', 'ap-g'); [['n', 'A Normal', '14px'], ['g', 'A Grande', '17px'], ['m', 'A Maior', '20px']].forEach(([k, t, fs]) => { const x = el('button', 'btn' + (APAR.fonte === k ? ' pri' : ''), t); x.type = 'button'; x.style.fontSize = fs; x.addEventListener('click', () => { APAR.fonte = k; try { localStorage.setItem('apFonte', k); } catch (e) {} aplicarAparencia(); desenha(); }); g2.append(x); });
      c.append(g1, el('div', 'ap-lb', 'Tamanho da letra'), g2, el('div', 'sub', 'Prévia: "Hoje você vendeu R$ 1.240 · faltam R$ 380 para a meta do dia 🚀"')); b.append(c);
    }; desenha();
  });
}
// ---------- 🧑‍💼 boneco (avatar) do chefe e das gerentes ----------
function avatarSVG(o) {
  o = o || {}; const P = { clara: ['#f6d2b5', '#ecbd9c'], media: ['#e2ae86', '#d39a71'], morena: ['#b97c55', '#a66b46'], negra: ['#7b4a2e', '#6a3e26'] }[o.pele] || ['#f6d2b5', '#ecbd9c'];
  const hx = (c, d) => /^#[0-9a-f]{6}$/i.test(String(c || '')) ? c : d, hc = hx(o.cabeloCor, '#5a3f2b'), bc = hx(o.barbaCor, hc), roupa = hx(o.roupa, '#6e2349');
  const cab = ({
    topete: '<path d="M29 52 C25 30 36 14 58 12 C70 9 86 13 92 24 C96 32 94 44 91 52 C89 42 84 36 78 34 C70 26 52 30 40 34 C35 38 31 45 29 52 Z" fill="' + hc + '"/><path d="M44 22 C56 8 82 10 90 22 C80 16 64 16 52 26 Z" fill="' + hc + '" opacity=".85"/>',
    curto: '<path d="M30 50 C28 26 44 16 62 17 C80 17 93 28 90 50 C86 38 78 33 70 33 C60 37 46 36 38 32 C34 38 32 44 30 50 Z" fill="' + hc + '"/>',
    longo: '<path d="M26 92 C18 60 24 22 60 16 C96 22 102 60 94 92 C90 72 90 52 86 42 C76 32 50 30 34 42 C30 52 30 72 26 92 Z" fill="' + hc + '"/>',
    coque: '<circle cx="60" cy="12" r="11" fill="' + hc + '"/><path d="M30 50 C28 26 44 18 60 18 C78 18 92 28 90 50 C84 36 72 30 60 30 C48 30 36 36 30 50 Z" fill="' + hc + '"/>',
    careca: '<path d="M34 40 C40 26 80 26 86 40" stroke="' + hc + '" stroke-width="2" fill="none" opacity=".3"/>',
    cacheado: '<g fill="' + hc + '"><circle cx="34" cy="40" r="10"/><circle cx="44" cy="26" r="11"/><circle cx="60" cy="20" r="12"/><circle cx="76" cy="26" r="11"/><circle cx="86" cy="40" r="10"/><circle cx="30" cy="56" r="8"/><circle cx="90" cy="56" r="8"/></g>',
  })[o.cabelo] || '';
  const barba = o.barba === 'cheia' ? '<path d="M31 58 C32 86 46 94 60 94 C74 94 88 86 89 58 C86 70 80 76 72 74 C66 70 54 70 48 74 C40 76 34 70 31 58 Z" fill="' + bc + '"/>' : o.barba === 'cavanhaque' ? '<path d="M50 74 C54 70 66 70 70 74 C68 86 52 86 50 74 Z" fill="' + bc + '"/>' : '';
  const oc = o.oculos ? '<g fill="none" stroke="#4b4b50"><path d="M35 50 H56 M64 50 H85" stroke-width="3.4"/><path d="M35 50 V57 Q35 63 41 63 H51 Q56 63 56 57 V50" stroke-width="1.2" opacity=".55"/><path d="M64 50 V57 Q64 63 70 63 H80 Q85 63 85 57 V50" stroke-width="1.2" opacity=".55"/><path d="M56 51 Q60 48 64 51" stroke-width="2"/><path d="M35 50 L30 49 M85 50 L90 49" stroke-width="2.2"/></g>' : '';
  const boca = '<path d="' + (o.barba === 'cheia' ? 'M51 77 Q60 84 69 77' : 'M49 72 Q60 81 71 72') + '" stroke="' + (o.batom ? '#c2415b' : '#7a3b3b') + '" stroke-width="' + (o.batom ? 4 : 3) + '" fill="#fff" stroke-linecap="round"/>';
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 140" class="bnc-svg"><ellipse cx="60" cy="135" rx="34" ry="5" fill="rgba(0,0,0,.12)"/>'
    + '<path d="M20 134 C20 106 38 96 60 96 C82 96 100 106 100 134 Z" fill="' + roupa + '"/><path d="M48 96 Q60 106 72 96" stroke="rgba(0,0,0,.25)" stroke-width="4" fill="none"/>'
    + '<g class="bnc-mao"><path d="M94 112 C104 102 108 90 106 78" stroke="' + roupa + '" stroke-width="12" stroke-linecap="round" fill="none"/><circle cx="106" cy="73" r="8.5" fill="' + P[0] + '"/></g>'
    + '<rect x="51" y="80" width="18" height="18" rx="6" fill="' + P[1] + '"/>' + (o.cabelo === 'longo' ? cab : '')
    + '<ellipse cx="60" cy="56" rx="30" ry="33" fill="' + P[0] + '"/><ellipse cx="30" cy="60" rx="5" ry="7" fill="' + P[1] + '"/><ellipse cx="90" cy="60" rx="5" ry="7" fill="' + P[1] + '"/>'
    + (o.cabelo !== 'longo' ? cab : '') + barba
    + '<g class="bnc-olhos"><ellipse cx="46" cy="56" rx="3.6" ry="4.4" fill="#2a2420"/><ellipse cx="74" cy="56" rx="3.6" ry="4.4" fill="#2a2420"/><circle cx="47.3" cy="54.4" r="1.3" fill="#fff"/><circle cx="75.3" cy="54.4" r="1.3" fill="#fff"/></g>'
    + '<path d="M39 45 Q46 41 53 44" stroke="' + hc + '" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M67 44 Q74 41 81 45" stroke="' + hc + '" stroke-width="3" fill="none" stroke-linecap="round"/>'
    + '<path d="M58 60 Q60 67 63 66" stroke="' + P[1] + '" stroke-width="2.4" fill="none" stroke-linecap="round"/>' + boca
    + (o.barba ? '' : '<ellipse cx="38" cy="68" rx="5" ry="3" fill="#f29a9a" opacity=".5"/><ellipse cx="82" cy="68" rx="5" ry="3" fill="#f29a9a" opacity=".5"/>') + oc + '</svg>';
}
function avatarEl(av, cls) {
  const d = el('div', 'bnc-av ' + (cls || ''));
  if (av && av.tipo === 'foto' && av.foto) { d.classList.add('foto'); const im = el('img'); im.src = av.foto; im.alt = ''; d.append(im); }
  else d.innerHTML = avatarSVG(av || {});
  return d;
}
const negrito = (box, t) => { String(t || '').split('**').forEach((p, i) => { if (!p) return; box.append(i % 2 ? el('b', '', p) : document.createTextNode(p)); }); return box; };
// fila de falas do boneco (recados + bom dia/foguete): no máximo 3 por dia por aparelho
let BNC = null, BNC_Q = [];
function carregarBoneco() { if (!S || telaLoja() || S.cargo === 'ESTOQUISTA') return; google.script.run.withSuccessHandler((r) => { BNC = r; if (!r || !r.itens) return; let vis = {}; try { vis = JSON.parse(localStorage.getItem('bncVistos') || '{}'); } catch (e) {} BNC_Q = r.itens.filter((x) => !vis[x.id]); falarBoneco(); }).withFailureHandler(() => {}).bonecoFila(S.token); }
function falarBoneco() {
  if (!BNC_Q.length || $('bnc')) return; if ($('festa') || $('caminho') || $('cli-ov') || !$('det') === false) { clearTimeout(falarBoneco.t); falarBoneco.t = setTimeout(falarBoneco, 5000); return; }
  let cnt = { d: '', n: 0 }; try { cnt = JSON.parse(localStorage.getItem('bncDia') || '{}'); } catch (e) {} if (cnt.d !== BNC.hoje) cnt = { d: BNC.hoje, n: 0 };
  const it = BNC_Q.shift(); if (cnt.n >= 3 && it.tipo !== 'recado') { BNC_Q = BNC_Q.filter((x) => x.tipo === 'recado'); if (!BNC_Q.length) return; return falarBoneco(); }
  cnt.n++; try { localStorage.setItem('bncDia', JSON.stringify(cnt)); const vis = JSON.parse(localStorage.getItem('bncVistos') || '{}'); vis[it.id] = BNC.hoje; Object.keys(vis).forEach((k) => { if (vis[k] < BNC.hoje && Object.keys(vis).length > 60) delete vis[k]; }); localStorage.setItem('bncVistos', JSON.stringify(vis)); } catch (e) {}
  const w = el('div', 'bnc-w ' + (it.cor || 'roxo')); w.id = 'bnc'; const av = avatarEl(it.av); const bal = el('div', 'bnc-bal'), x = el('button', 'bnc-x', '×'); x.type = 'button';
  const q = el('div', 'bnc-q', it.titulo || (it.de ? it.de + ' diz' : '')), tx = el('div', 'bnc-tx'); bal.append(x, q, tx); w.append(av, bal); document.body.append(w);
  try { navigator.vibrate && navigator.vibrate(30); } catch (e) {}
  const sai = () => { w.classList.add('sai'); setTimeout(() => { w.remove(); setTimeout(falarBoneco, 800); }, 350); }; x.addEventListener('click', sai);
  // efeito de digitação
  const alvo = el('div'); negrito(alvo, it.texto); const txt = alvo.textContent; let k = 0; tx.textContent = '';
  const fim = () => { tx.replaceChildren(); negrito(tx, it.texto); if (it.bt && it.bt.length) { const bt = el('div', 'bnc-bt'); it.bt.forEach(([t, acao]) => { const b2 = el('button', '', t); b2.type = 'button'; b2.addEventListener('click', () => { sai(); if (acao === 'pde') abrirPde(); }); bt.append(b2); }); bal.append(bt); } };
  const tic = setInterval(() => { k += 2; tx.textContent = txt.slice(0, k); if (k >= txt.length) { clearInterval(tic); fim(); } }, 22);
  w.addEventListener('click', (ev) => { if (ev.target === w || ev.target === av || av.contains(ev.target)) { clearInterval(tic); fim(); } });
  setTimeout(() => { if (document.body.contains(w) && !w.matches(':hover')) sai(); }, 16000);
}
// 🧑‍💼 Meu avatar (gerente/ADMIN) + mandar recado pelo boneco
function abrirMeuAvatar() {
  abrirDet('🧑‍💼 Meu avatar', (b) => {
    b.append(el('div', 'sub', 'Carregando…'));
    rodar('meuAvatar', [S.token], (r) => {
      const A = Object.assign({ tipo: 'boneco', pele: 'clara', cabelo: 'curto', cabeloCor: '#5a3f2b', barba: '', oculos: false, batom: false, roupa: '#6e2349' }, r.avatar || {}); b.replaceChildren();
      const pv = el('div', 'card'); pv.style.textAlign = 'center'; const pvb = el('div'); pv.append(pvb, el('div', 'sub', 'É assim que você aparece nos avisos para a equipe. Ele acena e pisca.'));
      const ed = el('div', 'card'); const atual = () => { pvb.replaceChildren(avatarEl(A.tipo === 'foto' ? { tipo: 'foto', foto: (S.foto || '') } : A, 'grande')); };
      const linha = (t, ops, k, rot) => { ed.append(el('div', 'ap-lb', t)); const g = el('div', 'ap-g'); ops.forEach((v) => { const x = el('button', 'btn' + (A[k] === v ? ' pri' : ''), rot ? rot(v) : v); x.type = 'button'; x.addEventListener('click', () => { A[k] = v; monta(); }); g.append(x); }); ed.append(g); };
      const cores = (t, lista, k) => { ed.append(el('div', 'ap-lb', t)); const g = el('div', 'ap-cores'); lista.forEach((c) => { const x = el('button', 'ap-cor' + (A[k] === c ? ' on' : '')); x.type = 'button'; x.style.background = c; x.addEventListener('click', () => { A[k] = c; monta(); }); g.append(x); }); ed.append(g); };
      const monta = () => { ed.replaceChildren(); atual();
        linha('Tipo', ['boneco', 'foto'], 'tipo', (v) => v === 'boneco' ? '🎨 Boneco' : '📷 Minha foto');
        if (A.tipo === 'foto') { ed.append(el('div', 'sub', r.temFoto ? 'Usa a foto do seu perfil, com moldura e animação.' : 'Coloque uma foto no seu perfil primeiro (toque na sua foto no topo).')); }
        else { linha('Cabelo', ['curto', 'longo', 'coque', 'cacheado', 'topete', 'careca'], 'cabelo', (v) => v.charAt(0).toUpperCase() + v.slice(1));
          cores('Cor do cabelo', ['#1d1512', '#3b2a20', '#5a3f2b', '#6b4a2f', '#c79a5b', '#e8c27a', '#9b2f2f', '#9e9e9e'], 'cabeloCor');
          linha('Pele', ['clara', 'media', 'morena', 'negra'], 'pele', (v) => ({ clara: 'Clara', media: 'Média', morena: 'Morena', negra: 'Negra' })[v]);
          linha('Rosto', ['', 'cheia', 'cavanhaque'], 'barba', (v) => ({ '': 'Sem barba', cheia: '🧔 Barba', cavanhaque: 'Cavanhaque' })[v]);
          ed.append(el('div', 'ap-lb', 'Detalhes')); const g = el('div', 'ap-g'); [['oculos', '👓 Óculos'], ['batom', '💋 Batom']].forEach(([k, t]) => { const x = el('button', 'btn' + (A[k] ? ' pri' : ''), t); x.type = 'button'; x.addEventListener('click', () => { A[k] = !A[k]; monta(); }); g.append(x); }); ed.append(g);
          cores('Roupa', ['#6e2349', '#1e7a46', '#e8738a', '#1f1e1d', '#4a3f3a', '#f2b01e', '#7fb3e6', '#ffffff'], 'roupa'); }
        const sv = el('button', 'btn pri big', 'Salvar meu avatar'); sv.type = 'button'; sv.style.marginTop = '12px'; sv.addEventListener('click', () => rodar('salvarAvatar', [S.token, A], () => toast('Avatar salvo 💜'))); ed.append(sv); };
      monta(); b.append(pv, ed);
      // recado pelo boneco
      const rc = el('div', 'card'); rc.append(el('h3', '', '💬 Mandar recado pelo boneco'), el('div', 'sub', 'Aparece com o seu avatar na tela das vendedoras (por 2 dias).'));
      const ta = el('textarea'); ta.rows = 3; ta.maxLength = 240; ta.placeholder = 'Ex.: Hoje tem Black, bora! 🔥'; ta.className = 'ap-ta';
      const sel = el('select'); sel.className = 'ap-sel'; (S.cargo === 'ADMIN' ? [['todas', '', 'Todas as lojas']] : []).concat((S.lojas || []).map((l) => ['loja', l, l])).forEach(([t, v, n]) => { const o = el('option', '', n); o.value = t + '|' + v; sel.append(o); });
      const env = el('button', 'btn pri big', 'Enviar recado'); env.type = 'button'; env.addEventListener('click', () => { const [t, v] = sel.value.split('|'); if (ta.value.trim().length < 2) { toast('Escreva o recado.'); return; } rodar('bonecoRecado', [S.token, t, v, ta.value.trim()], () => { ta.value = ''; toast('Recado enviado 💬'); }); });
      rc.append(ta, sel, env); b.append(rc);
    }, (e) => { b.replaceChildren(el('div', 'aviso-meta', '⚠️ ' + ((e && e.message) || e))); });
  });
}
// ---------- 💜 Vamos conhecer essa cliente? (ao tocar em Atender) ----------
const tcN = (t) => String(t || '').toLowerCase().replace(/(^|[\s(-])\S/g, (m) => m.toUpperCase()).replace(/\b(De|Da|Do|Das|Dos|E)\b/g, (m) => m.toLowerCase());
const lojaCliAt = () => (typeof loja !== 'undefined' && loja && loja !== 'TODAS' ? loja : (S.lojas || [])[0] || '');
function conhecerCliente(teste, pre) {
  const ant = $('cli-ov'); if (ant) ant.remove(); const ov = el('div'); ov.id = 'cli-ov'; const sh = el('div', 'cli-sh'); ov.append(sh); document.body.append(ov);
  const sai = () => ov.remove();
  const inicio = () => {
    sh.replaceChildren(); sh.classList.remove('ficha');
    const inp = el('input'); inp.placeholder = 'Nome, celular ou CPF'; inp.autocomplete = 'off'; inp.className = 'cli-inp';
    const res = el('div', 'cli-res'), bus = el('button', 'btn pri big', '🔍 Buscar'), nova = el('button', 'btn big', '✨ Cliente nova'), nao = el('button', 'btn sm cli-nao', 'Agora não');
    [bus, nova, nao].forEach((x) => { x.type = 'button'; });
    sh.append(el('div', 'cli-em', '💜'), el('h3', '', 'Vamos conhecer melhor essa cliente?'), el('div', 'sub', teste ? '🧪 Modo teste: nada é registrado na fila.' : 'Com o histórico dela você acerta na oferta e vende mais.'), inp, res, bus, nova, nao);
    const buscar = () => { const t = inp.value.trim(); if (t.replace(/\D/g, '').length < 8 && t.replace(/[^a-zA-ZÀ-ú]/g, '').length < 3) { toast('Digite pelo menos 3 letras do nome, o celular ou o CPF.'); return; } bus.disabled = true; res.replaceChildren(el('div', 'sub', 'Buscando…'));
      google.script.run.withSuccessHandler((r) => { bus.disabled = false; res.replaceChildren(); if (!r.clientes.length) { res.append(el('div', 'sub', 'Nenhuma cliente encontrada. Confira ou cadastre como cliente nova.')); return; }
        r.clientes.forEach((c) => { const row = el('button', 'cli-row'); row.type = 'button'; const ini = (c.nome.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join('') || '?').toUpperCase(); const tx = el('div'); tx.append(el('b', '', tcN(c.nome)), el('div', 'sub', [c.lojaNome, c.fone].filter(Boolean).join(' · ')));
          row.append(el('span', 'cli-ini', ini), tx); if (c.vip) row.append(el('span', 'cli-vip', '⭐ VIP')); row.addEventListener('click', () => ficha(c)); res.append(row); });
        if (r.total > r.clientes.length) res.append(el('div', 'sub', 'Mostrando ' + r.clientes.length + ' de ' + r.total + ': digite mais do nome para filtrar.'));
      }).withFailureHandler((e) => { bus.disabled = false; res.replaceChildren(el('div', 'aviso-meta', '⚠️ ' + ((e && e.message) || e))); }).clienteBuscar(S.token, lojaCliAt(), t); };
    bus.addEventListener('click', buscar); inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') buscar(); });
    nova.addEventListener('click', () => { sai(); toast('✨ Cliente nova: faça o cadastro no USE (ou na pré-venda) para o histórico dela começar.'); try { google.script.run.withFailureHandler(() => {}).clientePulou(S.token, lojaCliAt()); } catch (e) {} });
    nao.addEventListener('click', () => { sai(); try { google.script.run.withFailureHandler(() => {}).clientePulou(S.token, lojaCliAt()); } catch (e) {} });
    if (pre) { inp.value = pre; pre = ''; setTimeout(buscar, 50); } else setTimeout(() => inp.focus(), 80);
  };
  const ficha = (c) => {
    sh.replaceChildren(el('div', 'cli-em', '💜'), el('div', 'sub', 'Abrindo o histórico de ' + tcN(c.nome) + '…'));
    google.script.run.withSuccessHandler((f) => { sh.classList.add('ficha'); sh.replaceChildren();
      const rs2 = (v) => 'R$ ' + (v >= 1000 ? (v / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mil' : Math.round(v).toLocaleString('pt-BR'));
      const top = el('div', 'cli-card' + (f.vip ? ' vip' : '')); const ini = (f.nome.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join('') || '?').toUpperCase();
      const hd = el('div', 'cli-hd'), ht = el('div'); ht.append(el('div', 'sub', (f.vip ? '⭐ Cliente VIP · ' : '') + (f.lojaCad ? 'cadastro ' + f.lojaCad : '')), el('h2', 'cli-nome', tcN(f.nome)), el('div', 'sub', (f.desde ? 'Cliente desde ' + isoBR(f.desde).slice(3) : 'Sem compras nos últimos 12 meses') + (f.vendedoras[0] ? ' · atendida por ' + f.vendedoras[0].n + ' (' + f.vendedoras[0].q + '×)' : '')));
      hd.append(el('span', 'cli-ini g', ini), ht); top.append(hd);
      const kp = el('div', 'cli-kp'); [[String(f.compras), 'compras'], [rs2(f.total), '12 meses'], [f.ticket ? rs2(f.ticket) : '—', 'ticket']].forEach(([v, t]) => { const d = el('div'); d.append(el('b', '', v), el('span', '', t)); kp.append(d); }); top.append(kp);
      if (f.freq) top.append(el('div', 'sub', '🗓️ Compra a cada ~' + f.freq + ' dias' + (f.diasSem != null ? ' · última há ' + f.diasSem + ' dia(s)' + (f.diasSem > f.freq * 1.5 ? ' · ⏰ está sumida!' : '') : '')));
      else if (f.ultima) top.append(el('div', 'sub', '🗓️ Última compra ' + isoBR(f.ultima)));
      sh.append(top);
      if (f.sugestoes.length) { const s = el('div', 'cli-card'); s.append(el('div', 'cli-lb', '💡 Para oferecer hoje')); f.sugestoes.forEach((x) => { const r2 = el('div', 'cli-it'), t2 = el('div'); t2.append(el('b', '', tcN(x.nome)), el('div', 'sub', x.det)); r2.append(t2, el('span', 'cli-tag' + (x.tipo === 'novidade' ? ' ok' : ''), x.tipo)); s.append(r2); }); sh.append(s); }
      { const s = el('div', 'cli-card'); s.append(el('div', 'cli-lb', '💰 Cashback'));
        if (f.cash && (f.cash.agora > 0 || f.cash.depois > 0)) { const l = el('div'); l.append(el('b', 'cli-cash', rs(f.cash.agora) + (f.cash.agora > 0 ? ' para usar hoje' : ''))); const v1 = (f.cash.itens || []).find((i) => !i.liberaEm); if (v1 && v1.valeAte) l.append(el('span', 'cli-tag wn', 'vence ' + isoBR(v1.valeAte).slice(0, 5))); s.append(l);
          if (v1 && v1.minimo) s.append(el('div', 'sub', 'Usa numa compra a partir de ' + rs(v1.minimo)));
          if (f.cash.depois > 0) { const v2 = f.cash.itens.find((i) => i.liberaEm); s.append(el('div', 'sub', '⏳ + ' + rs(f.cash.depois) + ' liberando' + (v2 ? ' em ' + isoBR(v2.liberaEm).slice(0, 5) : ''))); }
          if (f.cash.agora > 0) s.append(el('div', 'sub', '💡 Lembre a cliente: ela tem cashback para usar nesta compra!')); }
        else s.append(el('div', 'sub', 'Sem cashback disponível agora.'));
        sh.append(s); }
      if (f.categorias.length || f.tamanhos.length) { const s = el('div', 'cli-card'); s.append(el('div', 'cli-lb', '👗 O que ela gosta')); const tg = el('div'); f.categorias.forEach((x) => tg.append(el('span', 'cli-tag', x.n + ' (' + x.q + ')'))); f.tamanhos.forEach((x) => tg.append(el('span', 'cli-tag ok', 'Tam ' + x.n))); f.cores.forEach((x) => tg.append(el('span', 'cli-tag', x.n.charAt(0) + x.n.slice(1).toLowerCase()))); s.append(tg); if (f.trocas) s.append(el('div', 'sub', '🔄 ' + f.trocas + ' troca(s) nos últimos 12 meses')); sh.append(s); }
      if (f.ultimas.length) { const s = el('div', 'cli-card'); s.append(el('div', 'cli-lb', '🧾 Últimas compras')); f.ultimas.slice(0, 5).forEach((c2) => { const r2 = el('div', 'cli-it'), t2 = el('div'); t2.append(el('div', '', isoBR(c2.d).slice(0, 5) + ' · ' + (c2.itens.map(tcN).join(' + ') || 'troca')), el('div', 'sub', [c2.vend, c2.loja, rs(c2.total), c2.troca ? '🔄 troca' : ''].filter(Boolean).join(' · '))); r2.append(t2); s.append(r2); }); sh.append(s); }
      if (!f.indice) sh.append(el('div', 'aviso-meta', '⏳ O histórico de compras ainda está sendo montado (12 meses). Em algumas horas fica completo.'));
      const ok = el('button', 'btn pri big', teste ? 'Fechar teste' : 'Começar atendimento 💜'), out = el('button', 'btn sm cli-nao', '‹ Buscar outra cliente'); ok.type = out.type = 'button'; ok.addEventListener('click', sai); out.addEventListener('click', inicio); sh.append(ok, out); sh.scrollTop = 0;
    }).withFailureHandler((e) => { sh.replaceChildren(el('div', 'aviso-meta', '⚠️ ' + ((e && e.message) || e))); const v = el('button', 'btn big', '‹ Voltar'); v.addEventListener('click', inicio); sh.append(v); }).clienteFicha(S.token, lojaCliAt(), { loja: c.loja, codigo: c.codigo, cpf: c.cpf, fone: c.fone, nome: c.nome });
  };
  if (teste && !pre) simFila(); else inicio();
  // 🧪 simulação da fila (só ADMIN): mostra como fica para a vendedora quando ela toca em Atender
  function simFila() {
    sh.replaceChildren(); sh.classList.remove('ficha'); const nm = primeiroNome(S.nome);
    sh.append(el('div', 'cli-em', '🧪'), el('h3', '', 'Simulação da fila'), el('div', 'sub', 'É assim que a vendedora vê. Toque em Atender, como se fosse a sua vez. Nada é registrado.'));
    const fl = el('div', 'cli-fila'); [[nm + ' (você)', '1ª da vez', true], ['Marcela', '2ª da vez', false], ['Vitória', '3ª da vez', false]].forEach(([n, p, eu]) => { const r = el('div', 'cli-frow' + (eu ? ' eu' : '')); r.append(el('span', 'cli-ini', n.charAt(0)), (() => { const d = el('div'); d.append(el('b', '', n), el('div', 'sub', p)); return d; })());
      if (eu) { const b2 = el('button', 'btn pri', 'Atender'); b2.type = 'button'; b2.addEventListener('click', () => { try { navigator.vibrate && navigator.vibrate(40); } catch (e) {} regAviso_('✅ Pronto!', true); toast('Bom atendimento! Sorriso e o nome da cliente 😊'); setTimeout(inicio, 700); }); r.append(b2); } fl.append(r); });
    const x = el('button', 'btn sm cli-nao', 'Fechar'); x.type = 'button'; x.addEventListener('click', sai); sh.append(fl, x);
  }
}
// ---------- 🚨 Alertas (ADMIN): furo de ontem + peças com muita troca ----------
function abrirAlertas() {
  let dia = '';
  abrirDet('🚨 Alertas', (b) => { const carrega = () => { b.replaceChildren(el('div', 'sub', 'Carregando…'));
    rodar('alertasVer', [S.token, dia], (r) => { dia = r.dia; b.replaceChildren();
      const nav = el('div', 'chips'); [[-1, '‹ Dia anterior'], [1, 'Próximo dia ›']].forEach(([k, t]) => { const x = el('button', '', t); x.type = 'button'; const nd = (() => { const d = new Date(dia + 'T12:00:00'); d.setDate(d.getDate() + k); return d.toISOString().slice(0, 10); })(); if (k > 0 && nd >= r.hoje) x.disabled = true; x.addEventListener('click', () => { dia = nd; carrega(); }); nav.append(x); }); b.append(nav);
      const c1 = el('div', 'card'); c1.append(el('h3', '', '🚨 Fora do padrão em ' + isoBR(dia)), el('div', 'sub', 'Desconto acima do normal da loja (sempre comparado com os últimos 30 dias), vendas canceladas e trocas grandes numa venda só.'));
      if (!r.furo || !r.furo.length) c1.append(el('div', 'vazio', '✅ Nada fora do padrão.'));
      else r.furo.forEach((x) => { const d = el('button', 'al-row al-bt'), t = el('div'); d.type = 'button'; t.append(el('b', '', (AUDT[x.tipo] || x.tipo) + ' · ' + x.loja + ' · ' + tcN(x.quem)), el('div', 'sub', x.txt + (/^\d+$/.test(String(x.venda)) ? ' · venda ' + x.venda + ' · ' + rs(x.valor) : ''))); d.append(t, el('span', 'al-ver', /^\d+$/.test(String(x.venda)) ? 'Ver ›' : '')); d.addEventListener('click', () => { if (/^\d+$/.test(String(x.venda))) furoDetalheUI(x, dia); }); c1.append(d); });
      b.append(c1);
      const c2 = el('div', 'card'); c2.append(el('h3', '', '🔄 Peças com mais troca · 60 dias'), el('div', 'sub', 'Devoluções nas vendas do USE. Taxa = trocas ÷ peças vendidas da mesma referência. ⚠️ a partir de 3 trocas e 15%.'));
      const tb = el('table', 'pde-t'), hd = el('tr'); ['Peça', 'Vend.', 'Trocas', 'Taxa'].forEach((h, i) => hd.append(el('th', i ? 'r' : '', h))); tb.append(hd);
      (r.trocas || []).slice(0, 25).forEach((o) => { const tr = el('tr'), td = el('td'); td.append(el('b', '', (o.trocas >= 3 && o.taxa >= 0.15 ? '⚠️ ' : '') + tcN(o.nome)), el('div', 'sub', 'ref ' + o.ref + ' · ' + o.lojas.join(', ') + (Object.keys(o.tams || {}).length ? ' · tam ' + Object.keys(o.tams).map((t) => t + '×' + o.tams[t]).join(' ') : ''))); tr.append(td, el('td', 'r', String(o.vend)), el('td', 'r', String(o.trocas)), el('td', 'r', Math.round(o.taxa * 100) + '%')); tb.append(tr); });
      c2.append(tb); b.append(c2);
    }, (e) => b.replaceChildren(el('div', 'aviso-meta', '⚠️ ' + ((e && e.message) || e)))); }; carrega(); });
}

// 🔎 detalhe do alerta: a venda inteira + como a vendedora costuma dar desconto
const nrmF = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
function furoDetalheUI(x, dia) {
  const ant = $('cli-ov'); if (ant) ant.remove(); const ov = el('div'); ov.id = 'cli-ov'; const sh = el('div', 'cli-sh ficha'); ov.append(sh); document.body.append(ov); const sai = () => ov.remove(); ov.addEventListener('click', (e) => { if (e.target === ov) sai(); });
  sh.append(el('div', 'cli-em', '🔎'), el('div', 'sub', 'Buscando a venda ' + x.venda + ' no USE…'));
  google.script.run.withSuccessHandler((v) => { sh.replaceChildren();
    const top = el('div', 'cli-card' + (v.cancelada ? '' : ' vip')); top.append(el('div', 'sub', AUDT[x.tipo] || 'Alerta'), el('h2', 'cli-nome', v.loja + ' · venda ' + v.venda), el('div', 'sub', isoBR(v.dia) + (v.hora ? ' às ' + v.hora : '') + ' · ' + tcN(v.vendedor || '—') + (v.usuario && nrmF(v.usuario) !== nrmF(v.vendedor) ? ' · lançada por ' + tcN(v.usuario) : '') + (v.tipo ? ' · ' + v.tipo.toLowerCase() : '')));
    const kp = el('div', 'cli-kp'); [[rs(v.total), 'total pago'], [rs(v.desconto), 'desconto'], [String(v.pctDesc).replace('.', ',') + '%', 'do valor cheio']].forEach(([a, b2]) => { const d = el('div'); d.append(el('b', '', a), el('span', '', b2)); kp.append(d); }); top.append(kp);
    if (v.cliente) top.append(el('div', 'sub', '👤 Cliente: ' + tcN(v.cliente)));
    const extras = [v.voucher ? 'cashback usado ' + rs(v.voucher) : '', v.bonus ? 'bônus ' + rs(v.bonus) : '', v.creditoLoja ? 'crédito da loja ' + rs(v.creditoLoja) : '', v.troca.dif ? 'diferença de troca ' + rs(v.troca.dif) : '', v.troca.credito ? 'crédito de troca ' + rs(v.troca.credito) : '', v.acrescimo ? 'acréscimo ' + rs(v.acrescimo) : ''].filter(Boolean);
    if (extras.length) top.append(el('div', 'sub', '➕ ' + extras.join(' · ')));
    { const cred = Math.max(v.troca.credito || 0, v.bonus || 0) + (v.creditoLoja || 0); if (cred > 0) top.append(el('div', 'sub', '🔄 Com a troca/crédito, a venda vale ' + rs(v.total + cred) + ' (a peça devolvida voltou pro estoque).')); }
    if (v.exc) top.append(el('div', 'aviso-meta', '❌ Cancelada por ' + tcN(v.exc.quem || '—') + (v.exc.quando.trim() ? ' em ' + v.exc.quando : '') + (v.exc.obs ? ' · motivo: ' + v.exc.obs : '')));
    sh.append(top);
    const pc = el('div', 'cli-card'); pc.append(el('div', 'cli-lb', '🧾 Peças da venda'));
    v.itens.forEach((i) => { const r2 = el('div', 'cli-it'), t2 = el('div'); t2.append(el('b', '', tcN(i.desc) + (i.tam ? ' · ' + i.tam : '')), el('div', 'sub', [i.cor ? tcN(i.cor) : '', 'ref ' + i.ref, i.qt + ' un', i.vendedor && nrmF(i.vendedor) !== nrmF(v.vendedor) ? tcN(i.vendedor) : ''].filter(Boolean).join(' · ')));
      const vv = el('div'); vv.style.textAlign = 'right'; if (i.bruto && Math.abs(i.bruto - i.liquido) > 0.01) vv.append(el('s', 'sub al-de', rs(i.bruto))); vv.append(el('b', '', rs(i.liquido))); if (i.bruto > 0 && i.bruto > i.liquido + 0.01) vv.append(el('div', 'sub', '−' + Math.round((1 - i.liquido / i.bruto) * 100) + '%')); r2.append(t2, vv); pc.append(r2); });
    sh.append(pc);
    if (v.parcelas.length) { const pg = el('div', 'cli-card'); pg.append(el('div', 'cli-lb', '💳 Pagamento')); v.parcelas.forEach((p) => { const k = Object.keys(p), val = k.find((z) => /^valor$/i.test(z)) || k.find((z) => /^valor/i.test(z)), fm = k.find((z) => /^descri/i.test(z)) || k.find((z) => /bandeira|forma|tipo/i.test(z) && isNaN(Number(p[z]))), vc = k.find((z) => /venc/i.test(z)); pg.append(el('div', 'sub', (fm ? tcN(String(p[fm])) : 'Pagamento') + (val ? ' · ' + rs(Number(p[val]) || 0) : '') + (vc && p[vc] && String(p[vc]).slice(0, 10) !== v.dia ? ' · vence ' + isoBR(String(p[vc]).slice(0, 10)) : ''))); }); sh.append(pg); }
    const h = v.hist, hc = el('div', 'cli-card'); hc.append(el('div', 'cli-lb', '📊 Desconto nos últimos 30 dias'));
    const tb = el('table', 'pde-t'), hd = el('tr'); ['', 'Vendas', 'Com 10%+', 'Média'].forEach((t, i) => hd.append(el('th', i ? 'r' : '', t))); tb.append(hd);
    [[tcN(primeiroNome(v.vendedor || '—')), h.ela], ['Loja toda', h.loja]].forEach(([n, o]) => { const tr = el('tr'); tr.append(el('td', '', n), el('td', 'r', String(o.vendas)), el('td', 'r', o.comDesconto + (o.vendas ? ' (' + Math.round(o.comDesconto / o.vendas * 100) + '%)' : '')), el('td', 'r', String(o.mediaPct).replace('.', ',') + '%')); tb.append(tr); });
    hc.append(tb); if (h.ela.cancel) hc.append(el('div', 'sub', '❌ ' + h.ela.cancel + ' venda(s) cancelada(s) dela no período'));
    const alto = h.loja.mediaPct > 0 && h.ela.mediaPct >= h.loja.mediaPct * 1.5 && h.ela.vendas >= 10; hc.append(el('div', alto ? 'aviso-meta' : 'sub', alto ? '⚠️ Ela dá bem mais desconto que a média da loja. Vale uma conversa.' : 'O desconto dela está dentro do que a loja costuma dar.'));
    sh.append(hc);
    const ok = el('button', 'btn pri big', 'Fechar'); ok.type = 'button'; ok.addEventListener('click', sai); sh.append(ok);
  }).withFailureHandler((e) => { sh.replaceChildren(el('div', 'aviso-meta', '⚠️ ' + ((e && e.message) || e))); const b2 = el('button', 'btn big', 'Fechar'); b2.addEventListener('click', sai); sh.append(b2); }).furoDetalhe(S.token, x.loja, x.venda, dia);
}
// ---------- 🕵️ Auditoria: casos dos alertas (a gerente explica, o ADMIN decide) ----------
const AUDT = { desconto: '💸 Desconto fora do padrão', cancelada: '❌ Venda cancelada', troca: '🔄 Troca grande', cativa: '👯 Desconto repetido p/ mesma cliente', funcionaria: '🪪 Compra de funcionária', cancel_dinheiro: '💵 Cancelou venda em dinheiro', credito: '🎟️ Crédito da loja alto', abaixo_custo: '📉 Abaixo do custo', horario: '🌙 Fora do horário', cashback: '💜 Cashback acima do normal', dinheiro: '💵 Muito pagamento em dinheiro' };
const AUDS = { aberto: ['🔴 Aberto', 'a-ab'], aguardando: ['🟡 Aguardando a gerente', 'a-ag'], analise: ['🔵 Em análise', 'a-an'], justificado: ['✅ Justificado', 'a-ok'], procedente: ['⚠️ Procedente', 'a-pr'] };
const AUD = { mes: '', filtro: 'pend', r: null, dia: '' };
function abrirAuditoria(abrirId) {
  const d0 = new Date(); AUD.mes = AUD.mes || d0.getFullYear() + '-' + String(d0.getMonth() + 1).padStart(2, '0');
  abrirDet('🕵️ Auditoria', (b) => { const carrega = () => { b.replaceChildren(el('div', 'sub', 'Carregando…'));
    rodar('auditoria', [S.token, AUD.mes], (r) => { AUD.r = r; desenha(); if (abrirId) { const c = r.casos.find((x) => x.id === abrirId); abrirId = ''; if (c) caso(c); } }, (e) => b.replaceChildren(el('div', 'aviso-meta', '⚠️ ' + ((e && e.message) || e)))); };
    const desenha = () => { const r = AUD.r; b.replaceChildren();
      const ml = (m) => ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'][+m.slice(5, 7) - 1] + '/' + m.slice(2, 4), mv = (k) => { const dd = new Date(+AUD.mes.slice(0, 4), +AUD.mes.slice(5, 7) - 1 + k, 1); return dd.getFullYear() + '-' + String(dd.getMonth() + 1).padStart(2, '0'); };
      const ch = el('div', 'chips'); [[mv(-1), '‹ ' + ml(mv(-1))], [AUD.mes, ml(AUD.mes)], [mv(1), ml(mv(1)) + ' ›']].forEach(([m, t], i) => { const x = el('button', i === 1 ? 'on' : '', t); x.type = 'button'; if (i === 2 && m > r.hoje.slice(0, 7)) x.disabled = true; x.addEventListener('click', () => { if (m === AUD.mes) return; AUD.mes = m; carrega(); }); ch.append(x); }); b.append(ch);
      // 📅 consultar um dia
      const dd = el('div', 'aud-dia'), hojeIso = r.hoje, ont = (() => { const t = new Date(hojeIso + 'T12:00:00'); t.setDate(t.getDate() - 1); return t.toISOString().slice(0, 10); })();
      const mvD = (k) => { const t = new Date((AUD.dia || ont) + 'T12:00:00'); t.setDate(t.getDate() + k); const nd = t.toISOString().slice(0, 10); if (nd > hojeIso) return; AUD.dia = nd; AUD.filtro = 'todos'; if (nd.slice(0, 7) !== AUD.mes) { AUD.mes = nd.slice(0, 7); carrega(); } else desenha(); };
      const bA = el('button', 'btn sm', '‹'), bP = el('button', 'btn sm', '›'), inp = el('input'); [bA, bP].forEach((x) => { x.type = 'button'; }); inp.type = 'date'; inp.max = hojeIso; inp.value = AUD.dia || ''; inp.setAttribute('aria-label', 'Escolher o dia');
      bA.addEventListener('click', () => mvD(-1)); bP.addEventListener('click', () => mvD(1)); if (AUD.dia && AUD.dia >= hojeIso) bP.disabled = true;
      inp.addEventListener('change', () => { if (!inp.value) return; AUD.dia = inp.value; AUD.filtro = 'todos'; if (inp.value.slice(0, 7) !== AUD.mes) { AUD.mes = inp.value.slice(0, 7); carrega(); } else desenha(); });
      const tudo = el('button', 'btn sm' + (AUD.dia ? '' : ' pri'), 'Mês todo'); tudo.type = 'button'; tudo.addEventListener('click', () => { AUD.dia = ''; desenha(); });
      dd.append(el('span', 'sub', '📅 Dia:'), bA, inp, bP, tudo); b.append(dd);
      if (r.admin && AUD.dia) { const an = el('button', 'btn', '🔄 Analisar as vendas de ' + isoBR(AUD.dia).slice(0, 5)); an.type = 'button'; an.style.cssText = 'width:100%;margin:0 0 10px'; an.title = 'Busca os alertas deste dia no USE e abre os casos que faltarem';
        an.addEventListener('click', () => { an.disabled = true; an.textContent = 'Analisando o dia no USE…'; rodar('alertasVer', [S.token, AUD.dia], () => { toast('Dia analisado ✓'); carrega(); }, () => { an.disabled = false; }); }); b.append(an); }
      if (r.admin) { const P = r.painel, c = el('div', 'card'), kp = el('div', 'cli-kp'); [[String(P.casos), 'casos no mês'], [String(P.abertos), 'em aberto'], [P.horasResposta != null ? P.horasResposta + ' h' : '—', 'p/ a gerente responder']].forEach(([v, t]) => { const d = el('div'); d.append(el('b', '', v), el('span', '', t)); kp.append(d); }); c.append(kp);
        if (P.somaDesc) c.append(el('div', 'sub', '💸 Desconto fora do padrão no mês: ' + rs(P.somaDesc)));
        if (P.pessoas.length) { c.append(el('div', 'cli-lb', '🎯 Placar de risco (padrão que se repete)')); P.pessoas.forEach((p) => { const r2 = el('div', 'cli-it'), t2 = el('div'); t2.append(el('b', '', tcN(p.nome)), el('div', 'sub', p.loja + ' · ' + p.casos + ' caso(s)' + (p.procedentes ? ' · ' + p.procedentes + ' procedente(s)' : ''))); r2.append(t2, el('span', 'cli-tag' + (p.risco >= 8 ? ' a-pr' : p.risco >= 4 ? ' wn' : ''), 'risco ' + p.risco)); c.append(r2); }); }
        const pdf = el('button', 'btn', '📄 Relatório do mês (PDF)'); pdf.style.cssText = 'width:100%;margin-top:10px'; pdf.type = 'button'; pdf.addEventListener('click', () => audPDF(r)); c.append(pdf); b.append(c); }
      const fl = el('div', 'chips'); [['pend', 'Pendentes'], ['aguardando', '🟡 Gerente'], ['analise', '🔵 Analisar'], ['dec', 'Decididos'], ['todos', 'Todos']].forEach(([k, t]) => { const x = el('button', AUD.filtro === k ? 'on' : '', t); x.type = 'button'; x.addEventListener('click', () => { AUD.filtro = k; desenha(); }); fl.append(x); }); b.append(fl);
      const ls = r.casos.filter((c) => !AUD.dia || c.dia === AUD.dia).filter((c) => AUD.filtro === 'todos' || (AUD.filtro === 'pend' ? ['aberto', 'aguardando', 'analise'].indexOf(c.status) >= 0 : AUD.filtro === 'dec' ? ['justificado', 'procedente'].indexOf(c.status) >= 0 : c.status === AUD.filtro));
      const lc = el('div', 'card'); if (AUD.dia) lc.append(el('div', 'cli-lb', 'Casos de ' + isoBR(AUD.dia))); if (!ls.length) lc.append(el('div', 'vazio', AUD.dia ? (r.admin ? 'Nenhum caso neste dia. Toque em 🔄 Analisar para conferir as vendas dele.' : 'Nenhuma explicação pedida neste dia.') : r.admin ? '✅ Nenhum caso aqui.' : '✅ Nenhuma explicação pendente.'));
      ls.forEach((c) => { const row = el('button', 'al-row al-bt'), t = el('div'); row.type = 'button'; t.append(el('b', '', (AUDT[c.tipo] || c.tipo) + ' · ' + c.loja), el('div', 'sub', tcN(c.quem) + ' · ' + isoBR(c.dia).slice(0, 5) + ' · ' + c.txt)); row.append(t, el('span', 'a-pill ' + (AUDS[c.status] || ['', ''])[1], (AUDS[c.status] || [c.status])[0])); row.addEventListener('click', () => caso(c)); lc.append(row); });
      b.append(lc, el('div', 'sub', r.admin ? 'Os casos são criados sozinhos todo dia de manhã, a partir dos alertas. Um caso isolado quase sempre tem explicação; o que importa é o padrão que se repete.' : 'A administração pediu sua explicação sobre estes casos. Toque para responder.'));
    };
    const caso = (c) => { b.replaceChildren(); const v = el('button', 'btn sm', '‹ Voltar'); v.type = 'button'; v.addEventListener('click', desenha); b.append(v);
      const k = el('div', 'cli-card'); k.append(el('div', 'sub', (AUDS[c.status] || [c.status])[0]), el('h2', 'cli-nome', AUDT[c.tipo] || c.tipo), el('div', 'sub', c.loja + ' · ' + tcN(c.quem) + ' · ' + isoBR(c.dia) + (/^\d+$/.test(c.venda) ? ' · venda ' + c.venda : '')), el('p', '', c.txt));
      if (/^\d+$/.test(c.venda) && S.cargo === 'ADMIN') { const vv = el('button', 'btn', '🔎 Ver a venda completa'); vv.type = 'button'; vv.addEventListener('click', () => furoDetalheUI({ tipo: c.tipo, loja: c.loja, venda: c.venda }, c.dia)); k.append(vv); }
      b.append(k);
      const tl = el('div', 'card'); tl.append(el('div', 'cli-lb', '🧾 Histórico do caso')); tl.append(el('div', 'sub', '• ' + c.criado + ' · caso aberto pelo alerta'));
      if (c.pedido_em) tl.append(el('div', 'sub', '• ' + c.pedido_em + ' · explicação pedida à gerente' + (c.pedido_msg ? ': "' + c.pedido_msg + '"' : '')));
      if (c.resp_em) { const rr = el('div', 'a-resp'); rr.append(el('div', 'sub', '• ' + c.resp_em + ' · resposta da gerente:'), el('p', '', c.resposta)); if (c.foto) { const a = el('a', '', '📎 Ver anexo'); a.href = 'https://drive.google.com/file/d/' + c.foto + '/view'; a.target = '_blank'; a.rel = 'noopener'; rr.append(a); } tl.append(rr); }
      if (c.decidido_em) tl.append(el('div', 'sub', '• ' + c.decidido_em + ' · ' + (c.decisao === 'procedente' ? '⚠️ procedente' : '✅ justificado') + (c.obs ? ': ' + c.obs : '')));
      b.append(tl);
      const ac = el('div', 'card'), ta = el('textarea'); ta.rows = 3; ta.className = 'ap-ta';
      const btn = (t, cls, fn) => { const x = el('button', 'btn' + (cls ? ' ' + cls : ''), t); x.type = 'button'; x.style.cssText = 'width:100%;margin-top:8px'; x.addEventListener('click', fn); ac.append(x); return x; };
      if (AUD.r.admin) {
        if (c.status === 'aberto' || c.status === 'aguardando') { ac.append(el('div', 'cli-lb', c.status === 'aberto' ? 'Pedir explicação à gerente' : 'Cobrar a gerente de novo')); ta.placeholder = 'Mensagem para a gerente (opcional)'; ac.append(ta); btn('🟡 Pedir explicação à gerente da ' + c.loja, 'pri', () => rodar('audPedir', [S.token, c.id, ta.value.trim()], () => { toast('Pedido enviado à gerente 🕵️'); carrega(); })); }
        if (c.status !== 'justificado' && c.status !== 'procedente') { ac.append(el('div', 'cli-lb', 'Sua decisão')); const ob = el('textarea'); ob.rows = 2; ob.className = 'ap-ta'; ob.placeholder = 'Observação (opcional)'; ac.append(ob);
          btn('✅ Justificado (fechar)', '', () => rodar('audDecidir', [S.token, c.id, 'justificado', ob.value.trim()], () => { toast('Caso fechado ✅'); carrega(); }));
          btn('⚠️ Procedente', '', () => rodar('audDecidir', [S.token, c.id, 'procedente', ob.value.trim()], () => { toast('Marcado como procedente. Se quiser advertência no PDE, marque em 🏆 PDE.'); carrega(); })); }
        else btn('↩️ Reabrir caso', '', () => rodar('audDecidir', [S.token, c.id, 'aberto', ''], () => { toast('Caso reaberto'); carrega(); }));
      } else if (c.status === 'aguardando') {
        ac.append(el('div', 'cli-lb', 'Sua explicação'), el('div', 'sub', c.pedido_msg ? 'A administração pergunta: "' + c.pedido_msg + '"' : 'Explique o que aconteceu nesta venda.')); ta.placeholder = 'Ex.: cliente VIP, desconto autorizado por mim; peça com defeito…'; ac.append(ta);
        let foto = null; const fi = el('input'); fi.type = 'file'; fi.accept = 'image/*'; fi.className = 'hide'; const fb = el('button', 'btn', '📎 Anexar foto (opcional)'); fb.type = 'button'; fb.addEventListener('click', () => fi.click()); fi.addEventListener('change', async () => { const f = fi.files[0]; if (!f) return; try { foto = await comprimir(f, 1400, 0.8, false); fb.textContent = '📎 Foto anexada ✓'; } catch (e) { toast('Não deu para ler a foto.'); } }); ac.append(fb, fi);
        btn('Enviar explicação', 'pri', () => { if (ta.value.trim().length < 5) { toast('Escreva a explicação.'); return; } rodar('audResponder', [S.token, c.id, ta.value.trim(), foto], () => { toast('Explicação enviada ✓'); carrega(); try { carregarPendencias(); } catch (e) {} }); });
      } else ac.append(el('div', 'sub', c.status === 'analise' ? 'Sua explicação foi enviada. A administração vai analisar.' : 'Caso encerrado.'));
      b.append(ac); };
    carrega(); });
}
async function audPDF(r) {
  toast('Montando o PDF…'); const wrap = el('div'); wrap.style.cssText = 'position:fixed;left:-9999px;top:0;width:794px'; const pg = el('div'); wrap.append(pg); document.body.append(wrap);
  const ml = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'][+r.mes.slice(5, 7) - 1] + ' de ' + r.mes.slice(0, 4);
  const casos = r.casos.filter((c) => c.dia.slice(0, 7) === r.mes), porPag = 14;
  for (let i = 0; i === 0 || i < casos.length; i += porPag) { const p = el('div', 'rr-pg'); p.style.cssText = 'width:794px;padding:40px;box-sizing:border-box;background:#fff;color:#1f1e1d;font-family:Inter,system-ui,sans-serif;font-size:12px';
    if (!i) { p.append(el('h1', '', 'Auditoria · ' + ml), el('div', '', 'Lojas Amorata · ' + r.painel.casos + ' casos · ' + r.painel.abertos + ' em aberto' + (r.painel.somaDesc ? ' · desconto fora do padrão ' + rs(r.painel.somaDesc) : '')));
      if (r.painel.pessoas.length) { const t = el('table'); t.style.cssText = 'width:100%;border-collapse:collapse;margin:14px 0'; const hd = el('tr'); ['Pessoa', 'Loja', 'Casos', 'Procedentes', 'Risco'].forEach((h) => { const th = el('th', '', h); th.style.cssText = 'text-align:left;border-bottom:1px solid #999;padding:4px'; hd.append(th); }); t.append(hd); r.painel.pessoas.forEach((x) => { const tr = el('tr'); [tcN(x.nome), x.loja, x.casos, x.procedentes, x.risco].forEach((v) => { const td = el('td', '', String(v)); td.style.cssText = 'padding:4px;border-bottom:1px solid #eee'; tr.append(td); }); t.append(tr); }); p.append(el('h3', '', 'Placar de risco'), t); } }
    const t = el('table'); t.style.cssText = 'width:100%;border-collapse:collapse;margin-top:10px'; const hd = el('tr'); ['Dia', 'Loja', 'Pessoa', 'Ocorrência', 'Situação / explicação'].forEach((h) => { const th = el('th', '', h); th.style.cssText = 'text-align:left;border-bottom:1px solid #999;padding:4px'; hd.append(th); }); t.append(hd);
    casos.slice(i, i + porPag).forEach((c) => { const tr = el('tr'); [isoBR(c.dia).slice(0, 5), c.loja, tcN(c.quem), (AUDT[c.tipo] || c.tipo) + ' · ' + c.txt, (AUDS[c.status] || [c.status])[0] + (c.resposta ? ' · "' + c.resposta.slice(0, 120) + '"' : '') + (c.obs ? ' · ' + c.obs : '')].forEach((v) => { const td = el('td', '', v); td.style.cssText = 'padding:5px 4px;border-bottom:1px solid #eee;vertical-align:top'; tr.append(td); }); t.append(tr); });
    p.append(t); pg.append(p); if (!casos.length) break; }
  try { const pdf = await rrMontarPDF(pg); pdf.save('auditoria-' + r.mes + '.pdf'); toast('PDF pronto 📄'); } catch (e) { toast((e && e.message) || 'Não deu para gerar o PDF.'); } finally { wrap.remove(); }
}
// ---------- 🧭 nova organização: 5 casas por cargo, "Precisa de você" no Hoje, configurações na foto e busca ----------
const HUB = { k: '' };
const novoNav_ = () => !!S && ['VENDEDORA', 'GERENTE', 'ADMIN'].indexOf(S.cargo) >= 0;
const HUB_X = { looks: ['Looks prontos (teste)', 'monte e mande looks para a cliente', 'cb', () => abrirLooks()], chegou: ['Chegou mercadoria', 'novidades e as clientes para avisar', 'est', () => abrirChegou()], pdesc: ['Promoções e defeitos', 'peças liberadas para desconto', 'cb', () => abrirDescontos()], anotar: ['Anotar cliente', 'lista de desejos e retorno', 'mural', () => anotarCliente('', '', 3)], estq: ['Estoque', 'tem na loja? e nas outras?', 'est', () => abrirEstoqueFila()], filas: ['Filas ao vivo', 'todas as lojas', 'fila', () => irAba_('fila')],
  gesc: ['Escala e folgas', 'dias de trabalho, folgas e feriados', 'dia', () => gSub_('sg-esc')], gmet: ['Lançar metas', 'meta do mês de cada consultora', 'meta', () => gSub_('sg-met')], gck: ['Tarefas da loja', 'checklist do dia', 'gest', () => gSub_('sg-ck')], gimp: ['Vendas e fechamento', 'importar do USE e fechar o dia', 'rel', () => gSub_('sg-imp')],
  gpla: ['Planos de evolução', 'objetivos e conversas com cada uma', 'pde', () => gSub_('sg-pla')], geq: ['Cadastro da equipe', 'pessoas, banco de horas e treinos', 'avat', () => gSub_('sg-eq')], gtudo: ['Mais da gestão', 'comunicados, conquistas, prêmios', 'gest', () => irAba_('gest')],
  rgeral: ['Resultados da loja', 'visão geral e cada vendedora', 'rel', () => { RSV.sec = 'geral'; abrirHub('resultados'); }], rperdas: ['Perdas e horários de pico', 'motivos, horários, o que procuravam', 'res', () => { RSV.sec = 'perdas'; abrirHub('resultados'); }], rprod: ['Produtos', 'mais vendidos, acabando e parados', 'prod', () => { RSV.sec = 'prod'; abrirHub('resultados'); }], rpdf: ['Relatório em PDF', 'para a reunião', 'rel', () => { RSV.sec = 'pdf'; abrirHub('resultados'); }],
  transf: ['Transferências sugeridas', 'peça parada aqui e vendendo em outra loja', 'forn', () => abrirTransferencias()],
  mesc: ['Minha escala', 'meus dias de trabalho e folgas', 'dia', () => abrirNoDia_('me')], mpla: ['Meu plano de evolução', 'o que combinei com a gerente', 'pde', () => abrirNoDia_('plano-card')] };
function gSub_(id) { if (novoNav_() && S.cargo !== 'VENDEDORA') { EQS.sec = id.replace('sg-', ''); abrirHub('equipe'); return; } HUB.k = ''; mudarAba('gest'); document.body.classList.add('g-foco'); setTimeout(() => { const b = $(id); if (b) b.click(); const gl = $('g-loja'); if (gl && gl.parentElement) gl.parentElement.classList.toggle('g-um', gl.options.length <= 1); }, 60); }
let VOLTA = null;
function mostrarVolta_() { const o = $('volta'); if (o) o.remove(); if (!VOLTA || aba === 'hub') return; const H = hubsDoCargo_(), h = H && H.hubs[VOLTA.k]; if (!h) return;
  const b = el('div'); b.id = 'volta'; const v = el('button', 'vb', '‹ ' + h.t); v.type = 'button'; const k = VOLTA.k; v.addEventListener('click', () => abrirHub(k)); b.append(v, el('h2', '', VOLTA.t)); const ref = $('busca-g') || document.querySelector('#v-app > .top'); if (ref) ref.after(b); rolarTopo_(); }
function abrirNoDia_(id) { if (novoNav_() && S.cargo === 'VENDEDORA') { EUS.sec = id === 'me' ? 'esc' : 'plano'; abrirHub('eu'); return; } HUB.k = ''; irAba_('dia'); setTimeout(() => { const e = $(id); if (!e || e.classList.contains('hide')) { toast(id === 'plano-card' ? 'Ainda não tem plano combinado com a gerente neste mês.' : 'Ainda não tem escala cadastrada.'); return; } if (e.tagName === 'DETAILS') e.open = true; e.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 200); }
function hubsDoCargo_() {
  if (!S) return null;
  if (S.cargo === 'VENDEDORA') return { nav: [['casa', 'Hoje', 'ini'], ['fila', 'Fila', 'fila'], ['vender', 'Vender', 'pv'], ['resultados', 'Resultados', 'rel'], ['eu', 'Eu', 'eu']],
    hubs: { vender: { t: 'Vender', s: 'clientes, venda e peças', g: [['Clientes', ['cli', 'anotar', 'cb']], ['Venda', ['pv', 'pdesc']], ['Peças', ['estq', 'chegou']]] },
      resultados: { t: 'Resultados', s: 'meu mês', g: [['Meu mês', ['meta', 'pde']]] },
      eu: { t: 'Eu', s: 'minha rotina e meu crescimento', g: [['Minha rotina', ['mesc', 'mpla', 'mural']], ['Crescer', ['apr']], ['Meu RH', ['rh']]] } } };
  if (S.cargo === 'GERENTE') return { nav: [['casa', 'Hoje', 'ini'], ['fila', 'Fila', 'fila'], ['vender', 'Vender', 'pv'], ['resultados', 'Resultados', 'rel'], ['equipe', 'Equipe', 'gest']],
    hubs: { vender: { t: 'Vender', s: 'clientes, venda e peças', g: [['Clientes', ['cli', 'anotar', 'cb']], ['Venda', ['pv', 'pdesc']], ['Peças', ['estq', 'chegou', 'transf', 'looks']]] },
      resultados: { t: 'Resultados', s: 'todos os números da loja', g: [['Números', ['rgeral', 'rperdas', 'rprod', 'rpdf', 'meta']], ['Fechamento', ['gimp']]] },
      equipe: { t: 'Equipe', s: 'organizar e acompanhar', g: [['Organizar', ['gesc', 'gmet', 'gck', 'mural', 'avat']], ['Acompanhar', ['gpla', 'pde', 'aud', 'sac', 'rh']], ['Mais', ['geq', 'gtudo']]] } } };
  return { nav: [['casa', 'Hoje', 'ini'], ['vender', 'Vender', 'pv'], ['resultados', 'Resultados', 'rel'], ['equipe', 'Equipe', 'gest'], ['controle', 'Controle', 'ctl']],
    hubs: { vender: { t: 'Vender', s: 'clientes, venda e peças', g: [['Clientes', ['cli', 'cb']], ['Venda', ['pv']], ['Peças', ['estq']]] },
      resultados: { t: 'Resultados', s: 'rede e lojas', g: [['Números', ['rgeral', 'rperdas', 'rprod', 'rpdf', 'meta']], ['Ao vivo', ['filas']], ['Fechamento', ['gimp']]] },
      equipe: { t: 'Equipe', s: 'pessoas e comunicação', g: [['Organizar', ['gesc', 'gmet', 'mural', 'avat']], ['Acompanhar', ['gpla', 'pde']], ['Mais', ['geq', 'gtudo']]] },
      controle: { t: 'Controle', s: 'só a administração vê', g: [['Riscos', ['aud', 'pdesc', 'sac']], ['Dinheiro', ['fin', 'cv']], ['Compras', ['forn', 'transf']], ['Sistema', ['sd']]] } } };
}
function abrirHub(k) {
  const H = hubsDoCargo_(); if (!H) return;
  if (k === 'casa') { HUB.k = ''; irAba_(casaAba_()); return; } if (k === 'fila' || k === 'mural') { HUB.k = ''; irAba_(k); return; }
  const h = H.hubs[k]; if (!h) return; devolverRes_(); HUB.k = k; mudarAba('hub'); const v = $('v-hub'); v.replaceChildren();
  if (k === 'resultados') { telaResultados_(v); return; }
  if (k === 'equipe') { telaEquipe_(v); return; }
  if (k === 'eu') { telaEu_(v); return; }
  const hd = el('div', 'hub-hd'); hd.append(el('h2', '', h.t), el('span', 'sub', h.s)); v.append(hd);
  h.g.forEach(([rot, ks]) => { const it = ks.filter((x) => x === 'estq' ? !$('tab-est').classList.contains('hide') : HUB_X[x] ? true : abaVisivel_(x)); if (!it.length) return; v.append(el('div', 'hub-lb', rot)); const g = el('div', 'hub-g');
    it.forEach((x) => { const b = el('button', 'hub-c'); b.type = 'button'; const ic = el('span', 'mi'); let nome, sub, cls = '', n = 0, fn;
      if (HUB_X[x]) { [nome, sub] = HUB_X[x]; ic.append(icoSvg(HUB_X[x][2])); fn = HUB_X[x][3]; } else { nome = MENU_TXT[x] || x; const ms = menuSub_(x); sub = ms[0]; cls = ms[1] || ''; n = ms[2] || 0; ic.append(icoSvg(x)); fn = () => irAba_(x); }
      b.append(ic, el('b', '', nome), el('small', cls, sub || '')); if (n) b.append(el('span', 'mn', String(n))); b.addEventListener('click', () => { const de = k; fn(); VOLTA = { k: de, t: String(nome).replace(/\s*\(teste\)/, '') }; setTimeout(mostrarVolta_, 90); }); g.append(b); });
    v.append(g); });
}
function navNovo_() {
  const H = hubsDoCargo_(), casa = casaAba_();
  $('bnav').replaceChildren(...H.nav.map(([k, t, ic]) => { const on = k === 'casa' ? aba === casa && !document.body.classList.contains('ini-res') : k === 'fila' || k === 'mural' ? aba === k : aba === 'hub' && HUB.k === k;
    const b = el('button', on ? 'on' : ''); b.type = 'button'; b.append(icoSvg(ic), el('span', '', t));
    let n = 0; try { if (k === 'eu') n = (typeof RH !== 'undefined' && RH && RH.novos) || 0; } catch (e) {} if (n) b.append(el('span', 'mn', String(n)));
    b.addEventListener('click', () => abrirHub(k)); return b; }));
}
// 👤 tocar na foto: configurações num lugar só
function abrirPerfilConfig_() {
  const op = [['📷 Trocar minha foto', '', () => { fechar(); $('t-foto').click(); }], ['🎨 Aparência', '', () => { fechar(); abrirAparencia(); }]];
  if (S && (S.cargo === 'ADMIN' || S.cargo === 'GERENTE')) op.push(['🧑‍💼 Meu avatar e recados', '', () => { fechar(); abrirMeuAvatar(); }]);
  op.push(['🔑 Trocar minha senha', '', () => { fechar(); trocarSenhaUI('', false); }], ['😊 Entrar com ' + bioNome(), '', () => { fechar(); bioConfig(); }], ['🔔 Notificações', '', () => { fechar(); verNotificacoes(); }], ['❓ Ajuda, tour e guia', '', () => { fechar(); abrirAjudaConta_(); }], ['🚪 Sair', '', async () => { fechar(); if (await confirma_('Sair da sua conta neste aparelho?', 'Sair')) sair(''); }]);
  escolher(primeiroNome(S.nome), S.cargo === 'ADMIN' ? 'Administração · todas as lojas' : cargoTxt(S.cargo) + (S.lojas && S.lojas[0] ? ' · ' + S.lojas.join(', ') : ''), op);
}
// 🧭 aviso único: "o app mudou de lugar"
function avisoNovaOrg_(forcar) {
  if (!S || !novoNav_() || $('tour')) return; const k = 'amorata_org3_' + S.usuario; try { if (!forcar && localStorage.getItem(k) === '1') return; } catch (e) {}
  const v = S.cargo === 'VENDEDORA', a = S.cargo === 'ADMIN';
  const txt = 'Cada coisa agora fica em um lugar só. Em cada aba, os botões do topo mostram a parte que você quer:\n\n🏠 Hoje: o que pede ação hoje e os atalhos\n' + (a ? '' : '👥 Fila: igual a antes\n') + '🛍️ Vender: clientes, pré-venda, cashback e estoque\n📊 Resultados: ' + (v ? 'meu mês, a meta online e como estou' : 'visão geral, cada vendedora (toque no nome), perdas e horários, produtos e PDF') + '\n' + (v ? '👤 Eu: mural, minha escala, meu plano, aprender e RH' : '🎚️ Equipe: escala, metas, tarefas, planos, fechamento do dia, mural e pessoas') + (a ? '\n🛡️ Controle: auditoria, dinheiro, compras e check-up' : '') + '\n\n📷 Toque na sua foto para senha, notificações, aparência e ajuda.\n🔎 Não achou? Use a busca no topo.';
  const ok = () => { try { localStorage.setItem(k, '1'); } catch (e) {} fechar(); };
  escolher('✨ O app mudou de lugar', txt, [['Entendi 👍', 'pri', ok]]);
}
// 👩 resultado individual: toque no nome (gerente e administração) — números com filtro de datas, o que o app percebeu e plano de evolução
function abrirPessoa_(c0, per0) {
  const nm = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim(), pri = (t) => nm(t).split(/\s+/)[0];
  const mesmo = (a, b) => nm(a) === nm(b) || (pri(a) && pri(a) === pri(b));
  let per = ['hoje', '7d', 'mes'].indexOf(per0) >= 0 ? per0 : 'mes', de = '', ate = ''; const loja0 = c0.loja, mesAt = diaISO(0).slice(0, 7);
  abrirDet(primeiroNome(tcN(c0.nome)), (b) => {
    const topo = el('div', 'sub'); topo.style.margin = '-4px 2px 4px'; topo.textContent = tcN(c0.nome) + ', consultora da ' + loja0;
    const ch = el('div', 'chips'), corpo = el('div'), plano = el('div'); b.append(topo, ch, corpo, plano);
    const chips = () => { ch.replaceChildren(); [['hoje', 'Hoje'], ['7d', '7 dias'], ['mes', 'Mês'], ['custom', de && per === 'custom' ? isoBR(de).slice(0, 5) + '–' + isoBR(ate).slice(0, 5) : 'Escolher datas']].forEach(([k, t]) => { const x = el('button', per === k ? 'on' : '', t); x.type = 'button'; x.addEventListener('click', () => { if (k === 'custom') { escolherDatas_(); return; } per = k; numeros(); }); ch.append(x); }); };
    const escolherDatas_ = () => { $('sh-t').textContent = 'Escolher datas'; $('sh-s').textContent = 'De qual dia até qual dia?'; const o = $('sh-o'); o.replaceChildren(); const a = el('input'), z = el('input'); a.type = z.type = 'date'; a.value = de || mesAt + '-01'; z.value = ate || diaISO(0); a.style.cssText = z.style.cssText = 'width:100%;margin-bottom:8px';
      const ok = el('button', 'btn pri big', 'Ver'); ok.addEventListener('click', () => { if (!a.value || !z.value) return; de = a.value; ate = z.value; per = 'custom'; fechar(); numeros(); }); const cc = el('button', 'btn big', 'Cancelar'); cc.addEventListener('click', fechar); o.append(a, z, ok, cc); $('sheet').classList.remove('hide'); };
    const numeros = () => { chips(); corpo.replaceChildren(el('div', 'sub', 'Carregando os números…')); let M = null, R = null, n = 0; const fim = () => { if (++n < 2) return; desenhar(M, R); };
      google.script.run.withSuccessHandler((r) => { M = r; fim(); }).withFailureHandler((e) => { corpo.replaceChildren(el('div', 'aviso-meta', '⚠️ ' + ((e && e.message) || e))); n = -9; }).metas(S.token, loja0, per, de, ate);
      google.script.run.withSuccessHandler((r) => { R = r; fim(); }).withFailureHandler(() => { fim(); }).relatorio(S.token, per, loja0, de, ate); };
    const desenhar = (M, R) => { corpo.replaceChildren(); if (!M) return;
      const eq = (M.consultoras || []).filter((x) => x.loja === loja0 && (x.venda || (x.fila && x.fila.at))), c = eq.find((x) => mesmo(x.nome, c0.nome));
      const fv = ((R && R.vendedoras) || []).find((x) => mesmo(x.nome, c0.nome) && (!x.loja || x.loja === loja0)) || null;
      corpo.append(el('div', 'hub-lb', 'Números · ' + String(M.titulo || '').toLowerCase()));
      if (!c) { corpo.append(el('div', 'card sub', 'Sem vendas importadas para ela neste período.')); }
      const med = (f) => { const v = eq.map(f).filter((x) => x != null && isFinite(x)); return v.length ? v.reduce((a, x) => a + x, 0) / v.length : null; };
      const mTk = med((x) => x.tkm), mPa = med((x) => x.pa), mCv = med((x) => x.fila && x.fila.at >= 5 ? x.fila.conv : null), mOn = med((x) => x.pctOnline);
      const cor = (v, m, inv) => v == null || m == null ? '' : (inv ? m - v : v - m) >= 0 ? 'c-ok' : (Math.abs(v - m) / (m || 1) > 0.1 ? 'c-ba' : 'c-wa');
      const k = el('div', 'ps-k'), kp = (t, v, ex, cl, on) => { const d = el('div'); const sm = el('small', on ? 'onl-t' : '', t); d.append(sm, el('b', '', v)); if (ex) d.append(el('em', cl || '', ex)); k.append(d); };
      if (c) { kp('Meta loja', rs(c.venda).replace(/,\d\d$/, ''), c.meta ? pc(c.pct) + ' de ' + rs(c.meta).replace(/,\d\d$/, '') : 'sem meta', c.pct == null ? '' : c.pct >= 1 ? 'c-ok' : c.pct >= 0.85 ? 'c-wa' : 'c-ba');
        kp('Meta online', rs(c.online || 0).replace(/,\d\d$/, ''), c.metaOnline ? pc(c.pctOnline) + ' de ' + rs(c.metaOnline).replace(/,\d\d$/, '') : 'sem meta online', c.pctOnline == null ? '' : c.pctOnline >= 1 ? 'c-ok' : c.pctOnline >= 0.85 ? 'c-wa' : 'c-ba', true);
        kp('Ticket médio', c.tkm == null ? '—' : rs(c.tkm), mTk ? 'loja ' + rs(mTk) : '', cor(c.tkm, mTk)); kp('Peças por venda', c.pa == null ? '—' : DEC1.format(c.pa), mPa ? 'loja ' + DEC1.format(mPa) : '', cor(c.pa, mPa));
        kp('Conversão na fila', c.fila && c.fila.at ? pc(c.fila.conv) : '—', c.fila && c.fila.at ? c.fila.at + ' atendimentos' + (mCv != null ? ' · loja ' + pc(mCv) : '') : 'sem atendimentos', cor(c.fila && c.fila.at ? c.fila.conv : null, mCv));
        kp('Desafio', c.metaDesafio ? pc(c.pctDesafio) : '—', c.metaDesafio ? 'de ' + rs(c.metaDesafio).replace(/,\d\d$/, '') : 'sem meta desafio', c.pctDesafio >= 1 ? 'c-ok' : '');
        corpo.append(k); }
      // o que o app percebeu
      const L = []; if (c) {
        const pts = []; if (c.fila && c.fila.at >= 5 && mCv != null) pts.push(['conv', c.fila.conv - mCv, 'converte ' + pc(c.fila.conv) + ' de quem atende na fila (loja ' + pc(mCv) + ')', 'converte ' + pc(c.fila.conv) + ' na fila, abaixo da loja (' + pc(mCv) + ') — revisar abordagem e convite para provar']);
        if (c.tkm && mTk) pts.push(['tkm', (c.tkm - mTk) / mTk, 'ticket médio de ' + rs(c.tkm) + ', acima da loja', 'ticket médio de ' + rs(c.tkm) + ' (loja ' + rs(mTk) + ') — sugerir peças de maior valor e o look completo']);
        if (c.pa && mPa) pts.push(['pa', (c.pa - mPa) / mPa, DEC1.format(c.pa) + ' peças por venda, acima da loja', DEC1.format(c.pa) + ' peças por venda (loja ' + DEC1.format(mPa) + ') — oferecer a 2ª peça e um acessório no fechamento']);
        if (c.metaOnline) pts.push(['on', (c.pctOnline || 0) - (mOn != null ? mOn : 1), 'online em ' + pc(c.pctOnline) + ' da meta', 'online em ' + pc(c.pctOnline) + ' da meta — mais retornos e looks pelo WhatsApp']);
        const bons = pts.filter((x) => x[1] > 0.03).sort((a, b2) => b2[1] - a[1]), ruins = pts.filter((x) => x[1] < -0.03).sort((a, b2) => a[1] - b2[1]);
        if (c.pct >= 1) L.push(['bg-ok', 'Ponto forte', 'meta do período batida (' + pc(c.pct) + ')']); if (bons[0]) L.push(['bg-ok', c.pct >= 1 ? 'Também' : 'Ponto forte', bons[0][2]]);
        if (ruins[0]) L.push(['bg-ba', 'Dificuldade', ruins[0][3], ruins[0][0]]); if (ruins[1]) L.push(['bg-wa', 'Melhorar', ruins[1][3], ruins[1][0]]);
        if (c.meta && c.pct < 1 && c.fechaPct != null && !M.encerrado) L.push([c.fechaPct >= 1 ? 'bg-ok' : 'bg-wa', 'Ritmo', 'no ritmo atual fecha em ' + pc(c.fechaPct) + ' da meta' + (c.porDia ? ' · precisa de ' + rs(c.porDia) + ' por dia' : '')]); }
      if (fv && fv.perdas > 0) L.push(['bg-wa', 'Perdas', fv.perdas + ' atendimento(s) sem venda' + (fv.topPerda ? ' · motivo mais comum: "' + fv.topPerda + '"' : '')]);
      corpo.append(el('div', 'hub-lb', 'O que o app percebeu')); const pc0 = el('div', 'card'); if (!L.length) pc0.append(el('div', 'sub', 'Poucos dados neste período para comparar. Tente "Mês".'));
      L.forEach(([cl, t, x, tipo]) => { const li = el('div', 'ps-li'); const tx = el('span'); tx.append(el('b', '', t + ': '), x);
        if (tipo) { const bo = el('button', 'btn sm', '🌱 Virar objetivo do plano'); bo.type = 'button'; bo.style.cssText = 'display:block;margin-top:6px'; bo.addEventListener('click', () => { const pp = PLA && (PLA.equipe || []).find((q) => mesmo(q.nomeCompleto || q.nome, c0.nome)); if (!pp) { toast('Carregando o plano… tente de novo em instantes.'); return; } if (pp.objetivos.length >= 3) { toast('Ela já tem 3 objetivos no mês. Remova um para criar outro.'); return; } novoObjetivo(Object.assign({}, pp, { _tipo: tipo === 'on' ? 'livre' : tipo, _texto: tipo === 'on' ? 'Chegar à meta online: retornos e looks pelo WhatsApp' : '' }), desPlanoRef); }); tx.append(bo); }
        li.append(el('span', 'ps-dot ' + cl), tx); pc0.append(li); }); corpo.append(pc0);
      // sugestões práticas para a conversa
      const sug = []; if (c) { if (c.fila && c.fila.at >= 5 && mCv != null && c.fila.conv < mCv) sug.push('Acompanhar 2 atendimentos dela e dar retorno na hora: abordagem, convite para provar e fechamento.');
        if (c.pa && mPa && c.pa < mPa) sug.push('Combinar "sempre oferecer a 2ª peça": um acessório ou peça que combine antes de fechar.');
        if (c.tkm && mTk && c.tkm < mTk) sug.push('Mostrar primeiro as peças de maior valor e montar o look completo no provador.');
        if (c.metaOnline && (c.pctOnline || 0) < 1) sug.push('Separar 15 min por dia para retornos no WhatsApp: clientes da lista de desejos e looks novos.');
        if (fv && fv.topPerda) sug.push('Motivo de perda mais comum: "' + fv.topPerda + '". Ver com ela o que dá para fazer nesses casos (anotar a cliente, pedir em outra loja, sugerir outra peça).');
        if (!sug.length) sug.push('Está acima da média da loja: reconhecer na reunião e propor a meta desafio.'); }
      if (sug.length) { corpo.append(el('div', 'hub-lb', 'Sugestões para a conversa')); const sc = el('div', 'card'); sug.forEach((x) => { const li = el('div', 'ps-li'); li.append(el('span', '', '💡'), el('span', '', x)); sc.append(li); }); corpo.append(sc); } };
    let desPlanoRef = null;
    const planoDe = () => { plano.replaceChildren(el('div', 'hub-lb', 'Plano de evolução · ' + mesAt.slice(5, 7) + '/' + mesAt.slice(0, 4)), el('div', 'sub', 'Carregando o plano…'));
      rodar('planosLoja', [S.token, loja0, mesAt], (r) => { PLA = r; desPlano(r); }, () => { plano.replaceChildren(); }); };
    const desPlano = (r) => { plano.replaceChildren(el('div', 'hub-lb', 'Plano de evolução · ' + r.mes.slice(5, 7) + '/' + r.mes.slice(0, 4)));
      const p = (r.equipe || []).find((x) => mesmo(x.nomeCompleto || x.nome, c0.nome)); const cd = el('div', 'card'); plano.append(cd);
      if (!p) { cd.append(el('div', 'sub', 'Ela não aparece na equipe ativa desta loja para o plano.')); return; }
      cd.append(el('div', 'sub', 'Até 3 objetivos no mês. O app acompanha sozinho e ela vê no "Eu › Meu plano de evolução".'));
      if (!p.objetivos.length) cd.append(el('div', 'sub', '🌱 Nenhum objetivo combinado neste mês ainda.'));
      p.objetivos.forEach((o) => { const d = linhaObj(o, r.tipos); d.style.cursor = 'pointer'; d.addEventListener('click', () => escolher(primeiroNome(p.nome), 'Objetivo', [].concat(o.tipo === 'livre' && !o.ok ? [['✅ Marcar como atingido', 'ok', () => { fechar(); rodar('mudarObjetivo', [S.token, r.loja, o.id, 'ATINGIDO'], (x) => { PLA = x; desPlano(x); }); }]] : [], [['🗑️ Remover objetivo', '', () => { fechar(); rodar('mudarObjetivo', [S.token, r.loja, o.id, 'REMOVIDO'], (x) => { PLA = x; desPlano(x); }); }]]))); cd.append(d); });
      if (p.anteriores && p.anteriores.length) cd.append(el('div', 'sub', 'Mês passado: ' + p.anteriores.filter((o) => o.ok).length + ' de ' + p.anteriores.length + ' objetivos atingidos'));
      if (p.ultimaConversa) cd.append(el('div', 'sub', 'Última conversa (' + p.ultimaConversa.quando + ', ' + p.ultimaConversa.por + '): ' + p.ultimaConversa.texto + (p.ultimaConversa.proxima ? ' · próxima conversa em ' + isoBR(p.ultimaConversa.proxima).slice(0, 5) : '')));
      const a = el('div', 'acs'), nb = el('button', 'btn sm pri', '+ Objetivo'), cv = el('button', 'btn sm', '📝 Registrar conversa'); nb.type = cv.type = 'button';
      nb.addEventListener('click', () => novoObjetivo(p, desPlano)); cv.addEventListener('click', () => registrarConv({ loja: r.loja, nome: p.nomeCompleto }, planoDe));
      if (p.objetivos.length >= 3) nb.disabled = true; a.append(nb, cv); cd.append(a);
      // acompanhamento: conversas registradas
      plano.append(el('div', 'hub-lb', 'Conversas registradas')); const hc = el('div', 'card'); hc.append(el('div', 'sub', 'Carregando…')); plano.append(hc);
      google.script.run.withSuccessHandler((l) => { hc.replaceChildren(); if (!l || !l.length) { hc.append(el('div', 'sub', 'Nenhuma conversa registrada ainda. Use "📝 Registrar conversa" depois de cada acompanhamento.')); return; } l.slice(0, 6).forEach((x) => { const d = el('div', 'ps-li'); const t = el('span'); t.append(el('b', '', x.quando + ' · ' + x.por + ': '), x.texto); d.append(el('span', '', '📝'), t); hc.append(d); }); }).withFailureHandler(() => { hc.replaceChildren(el('div', 'sub', 'Não deu para carregar as conversas.')); }).conversasDe(S.token, r.loja, p.nomeCompleto); };
    desPlanoRef = desPlano;
    numeros(); planoDe();
  });
}
// 📊 aba Resultados: painel da prévia — Hoje/Mês/Período, loja com online, cada uma (toque no nome) e aprofundar; vendedora vê "Meu mês"
const RSV = { per: 'mes', de: '', ate: '', loja: '', sec: 'geral' }, RSM = [];
function devolverRes_() { RSM.splice(0).reverse().forEach(([n, p, nx]) => { try { if (nx && nx.parentNode === p) p.insertBefore(n, nx); else p.append(n); } catch (e) {} }); }
function emprestar_(box, nodes) { nodes.forEach((n) => { if (!n) return; RSM.push([n, n.parentNode, n.nextSibling]); box.append(n); }); }
function telaResultados_(v) {
  const vend = !chefe(), hd = el('div', 'hub-hd'); hd.append(el('h2', '', vend ? 'Meu mês' : 'Resultados'), el('span', 'sub', vend ? 'minhas metas e como estou' : 'todos os números da loja num lugar')); v.append(hd);
  const seg = el('div', 'rs-seg'); [['hoje', 'Hoje'], ['mes', 'Mês'], ['custom', 'Período']].forEach(([k, t]) => { const b = el('button', RSV.per === k ? 'on' : '', k === 'custom' && RSV.per === 'custom' && RSV.de ? isoBR(RSV.de).slice(0, 5) + '–' + isoBR(RSV.ate).slice(0, 5) : t); b.type = 'button';
    b.addEventListener('click', () => { if (k !== 'custom') { RSV.per = k; abrirHub('resultados'); return; } $('sh-t').textContent = 'Escolher período'; $('sh-s').textContent = 'De qual dia até qual dia?'; const o = $('sh-o'); o.replaceChildren(); const a = el('input'), z = el('input'); a.type = z.type = 'date'; a.value = RSV.de || diaISO(0).slice(0, 8) + '01'; z.value = RSV.ate || diaISO(0); a.style.cssText = z.style.cssText = 'width:100%;margin-bottom:8px';
      const ok = el('button', 'btn pri big', 'Ver'); ok.addEventListener('click', () => { if (!a.value || !z.value) return; RSV.per = 'custom'; RSV.de = a.value; RSV.ate = z.value; fechar(); abrirHub('resultados'); }); const cc = el('button', 'btn big', 'Cancelar'); cc.addEventListener('click', fechar); o.append(a, z, ok, cc); $('sheet').classList.remove('hide'); }); seg.append(b); }); v.append(seg);
  if (RSV.sec === 'liga') { seg.style.display = 'none'; hd.firstChild.textContent = 'Liga da semana'; hd.lastChild.textContent = 'quem mais pontuou de segunda a domingo'; }
  const lojas = (S.lojas && S.lojas.length ? S.lojas : []), multi = S.cargo === 'ADMIN' || lojas.length > 1;
  if (multi && !vend && RSV.sec !== 'liga') { const ch = el('div', 'rs-chips'); [['', 'Rede toda']].concat((S.cargo === 'ADMIN' ? LOJAS_TODAS : lojas).map((l) => [l, l])).forEach(([k, t]) => { const b = el('button', RSV.loja === k ? 'on' : '', t); b.type = 'button'; b.addEventListener('click', () => { RSV.loja = k; abrirHub('resultados'); }); ch.append(b); }); v.append(ch); }
  if (vend) { const sc = el('div', 'rs-chips'); [['geral', 'Meu mês'], ['liga', 'Liga da semana']].forEach(([k, t]) => { const b = el('button', RSV.sec === k ? 'on' : '', t); b.type = 'button'; b.addEventListener('click', () => { RSV.sec = k; abrirHub('resultados'); }); sc.append(b); }); v.append(sc); if (RSV.sec === 'liga') { const bx = el('div'); v.append(bx); secLiga_(bx); return; } }
  if (!vend) { const sc = el('div', 'rs-chips'); [['geral', 'Visão geral'], ['liga', 'Liga da semana'], ['perdas', 'Perdas e horários'], ['prod', 'Produtos'], ['pdf', 'Relatório PDF']].filter(([k]) => k !== 'prod' || abaVisivel_('prod')).forEach(([k, t]) => { const b = el('button', RSV.sec === k ? 'on' : '', t); b.type = 'button'; b.addEventListener('click', () => { RSV.sec = k; abrirHub('resultados'); }); sc.append(b); }); v.append(sc);
    if (RSV.sec === 'liga') { const bx = el('div'); v.append(bx); if (S.cargo === 'ADMIN') { const ch = el('div', 'rs-chips'); [['', 'Rede toda']].concat(LOJAS_TODAS.map((l) => [l, l])).forEach(([k, t]) => { const b = el('button', (JOGO.loja || '') === k ? 'on' : '', t); b.type = 'button'; b.addEventListener('click', () => { JOGO.loja = k; if (k) carregarJogo_(() => abrirHub('resultados'), true); else abrirHub('resultados'); }); ch.append(b); }); bx.append(ch); if (!JOGO.loja) { const r2 = el('div'); bx.append(r2); secLigaRede_(r2); return; } } const r3 = el('div'); bx.append(r3); secLiga_(r3); return; }
    if (RSV.sec !== 'geral') { secResultados_(v, RSV.sec, multi, lojas); return; } }
  const corpo = el('div'); corpo.append(el('div', 'hub-lb', 'Carregando…')); v.append(corpo);
  const per = RSV.per, de = per === 'custom' ? RSV.de : '', ate = per === 'custom' ? RSV.ate : '', lj = vend ? 'TODAS' : RSV.loja || (multi ? 'TODAS' : lojas[0] || 'TODAS');
  const rs0 = (x) => rs(x || 0).replace(/,\d\d$/, ''), cor = (p) => p == null ? 'var(--muted)' : p >= 1 ? 'var(--ok)' : p >= 0.85 ? 'var(--warn)' : 'var(--bad)';
  const barra = (p, on) => { const b = el('div', 'rs-bar' + (on ? ' on' : '')), i = el('i'); i.style.width = Math.min(100, Math.round((p || 0) * 100)) + '%'; if (!on) i.style.background = cor(p); b.append(i); return b; };
  google.script.run.withSuccessHandler((r) => { if (!corpo.isConnected || HUB.k !== 'resultados') return; corpo.replaceChildren(); const tit = String(r.titulo || '').replace(/^Mês atual \((.*)\)$/, '$1');
    if (vend) {
      const c = (r.consultoras || []).find((x) => x.eu);
      if (!c) { corpo.append(el('div', 'rs-card rs-sm', 'Ainda sem vendas importadas ou meta sua neste período. Os números aparecem assim que a gerente importar as vendas do USE.')); }
      else {
        corpo.append(el('div', 'hub-lb', 'Meta na loja em ' + tit.toLowerCase())); const k = el('div', 'rs-card'), t = el('div', 'rs-top'), p = el('span', '', c.meta ? pc(c.pct) : 'sem meta'); p.style.color = cor(c.pct); t.append(el('b', '', rs0(c.venda)), p); k.append(t, barra(c.pct));
        k.append(el('div', 'rs-sm', c.meta ? (c.pct >= 1 ? 'Meta ' + rs0(c.meta) + ' batida' + (c.metaDesafio ? ' · desafio ' + rs0(c.metaDesafio) + ' (' + pc(c.pctDesafio) + ')' : '') : 'faltam ' + rs0(c.falta) + ' de ' + rs0(c.meta) + (c.porDia && !r.encerrado ? ' · ' + rs0(c.porDia) + ' por dia' : '')) : 'A gerente ainda não lançou sua meta.')); corpo.append(k);
        if (c.metaOnline) { const lb = el('div', 'hub-lb', 'Meta online'); lb.style.color = 'var(--onl)'; corpo.append(lb); const o = el('div', 'rs-card'), t2 = el('div', 'rs-top'), p2 = el('span', '', pc(c.pctOnline)); p2.style.color = 'var(--onl)'; o.style.borderColor = 'var(--onl-line)'; t2.append(el('b', '', rs0(c.online)), p2); o.append(t2, barra(c.pctOnline, true), el('div', 'rs-sm', c.online >= c.metaOnline ? '✅ meta online batida' : 'faltam ' + rs0(c.metaOnline - c.online) + ' de ' + rs0(c.metaOnline) + (c.porDiaOnline > 0 && !r.encerrado ? ' · ' + rs0(c.porDiaOnline) + ' por dia' : ''))); corpo.append(o); }
        corpo.append(el('div', 'hub-lb', 'Como estou')); const kk = el('div', 'rs-k'); [['Ticket médio', c.tkm == null ? '—' : rs(c.tkm)], ['Peças por venda', c.pa == null ? '—' : DEC1.format(c.pa)], ['Conversão na fila', c.fila && c.fila.at ? pc(c.fila.conv) : '—'], ['Atendimentos na fila', String((c.fila && c.fila.at) || 0)]].forEach(([a, b]) => { const d = el('div'); d.append(el('small', '', a), el('b', '', b)); kk.append(d); }); corpo.append(kk);
      }
    } else {
      const ls = r.lojas || [], L = ls.reduce((a, l) => ({ v: a.v + (l.vendido || 0), m: a.m + (l.meta || 0), on: a.on + (l.online || 0), mo: a.mo + (l.metaOnline || 0), d: a.d + (l.metaDesafio || 0), f: a.f + (l.falta || 0), pd: a.pd + (l.porDia || 0) }), { v: 0, m: 0, on: 0, mo: 0, d: 0, f: 0, pd: 0 });
      corpo.append(el('div', 'hub-lb', (lj === 'TODAS' && multi ? 'Rede' : 'Loja') + ' em ' + tit.toLowerCase())); const k = el('div', 'rs-card'), t = el('div', 'rs-top'), pct = L.m ? L.v / L.m : null, p = el('span', '', L.m ? pc(pct) : 'sem meta'); p.style.color = cor(pct); t.append(el('b', '', rs0(L.v)), p); k.append(t, barra(pct));
      k.append(el('div', 'rs-sm', L.m ? (pct >= 1 ? 'Meta ' + rs0(L.m) + ' batida' + (L.d ? ' · desafio ' + rs0(L.d) + ' (' + pc(L.v / L.d) + ')' : '') : 'faltam ' + rs0(L.m - L.v) + ' de ' + rs0(L.m) + (L.pd && !r.encerrado ? ' · ' + rs0(L.pd) + ' por dia' : '')) : 'Metas do período ainda não lançadas.'));
      if (L.mo) { const o = el('div', 'rs-onl'), t2 = el('div', 'rs-top'), on = el('span', 'onl-t', 'Online'), vv = el('span'); vv.append(el('b', '', rs0(L.on)), el('span', 'rs-sm', ' de ' + rs0(L.mo) + ' · ' + pc(L.on / L.mo))); vv.firstChild.style.fontSize = '18px'; t2.append(on, vv); o.append(t2, barra(L.on / L.mo, true)); k.append(o); }
      corpo.append(k);
      if (lj === 'TODAS' && ls.length > 1) { corpo.append(el('div', 'hub-lb', 'Lojas')); const c = el('div', 'rs-card'), h = el('div', 'rs-p rs-ph'); h.append(el('span'), el('span', '', 'meta'), el('span', '', 'loja'), el('span', 'o', 'online')); c.append(h);
        ls.slice().sort((a, b) => (b.pct || 0) - (a.pct || 0)).forEach((l) => { const b = el('button', 'rs-p'); b.type = 'button'; const br = el('div', 'bar'), i = el('i'); i.style.width = Math.min(100, Math.round((l.pct || 0) * 100)) + '%'; i.style.background = cor(l.pct); br.append(i); b.append(el('span', 'nm', l.loja), br, el('b', '', l.meta ? pc(l.pct) : '—'), el('b', 'o', l.metaOnline ? pc(l.online / l.metaOnline) : '—')); b.addEventListener('click', () => { RSV.loja = l.loja; abrirHub('resultados'); }); c.append(b); }); corpo.append(c); }
      const eq = (r.consultoras || []).filter((x) => !x.folgaPer || x.venda).sort((a, b) => (b.pct || 0) - (a.pct || 0) || b.venda - a.venda);
      if (eq.length) { corpo.append(el('div', 'hub-lb', 'Cada vendedora')); const c = el('div', 'rs-card'), h = el('div', 'rs-p rs-ph'); h.append(el('span'), el('span', '', 'meta do período'), el('span', '', 'loja'), el('span', 'o', 'online')); c.append(h);
        eq.forEach((x) => { const b = el('button', 'rs-p'); b.type = 'button'; const br = el('div', 'bar'), i = el('i'); i.style.width = Math.min(100, Math.round((x.pct || 0) * 100)) + '%'; i.style.background = cor(x.pct); br.append(i); b.append(el('span', 'nm', primeiroNome(x.nome) + (lj === 'TODAS' && ls.length > 1 ? ' · ' + String(x.loja).slice(0, 3) : '')), br, el('b', '', x.meta ? pc(x.pct) : '—'), el('b', 'o', x.metaOnline ? pc(x.pctOnline) : '—')); b.addEventListener('click', () => abrirPessoa_(x, per === 'custom' ? 'mes' : per)); c.append(b); }); corpo.append(c); }
    }
    // aprofundar
    const it = vend ? [['meta', 'Desafios, medalhas e prêmios', 'o que dá prêmio e as suas medalhas'], ['pde', 'PDE · premiação', 'meus pontos e quanto falta para o prêmio']] : [['meta', 'Desafios, prêmios e medalhas', 'da loja e de cada uma']].concat(S.cargo === 'ADMIN' ? [['filas', 'Filas ao vivo', 'todas as lojas agora']] : []);
    const vis = it.filter(([x]) => HUB_X[x] || abaVisivel_(x)); if (vis.length) { corpo.append(el('div', 'hub-lb', 'Mais detalhes')); const g = el('div', 'hub-g');
      vis.forEach(([x, nm, sb]) => { const b = el('button', 'hub-c'); b.type = 'button'; const ic = el('span', 'mi'); ic.append(icoSvg(HUB_X[x] ? HUB_X[x][2] : x)); b.append(ic, el('b', '', nm), el('small', '', sb)); b.addEventListener('click', () => { if (HUB_X[x]) HUB_X[x][3](); else irAba_(x); VOLTA = { k: 'resultados', t: nm }; setTimeout(mostrarVolta_, 90); }); g.append(b); }); corpo.append(g); }
  }).withFailureHandler((e) => { if (corpo.isConnected) corpo.replaceChildren(el('div', 'aviso-meta', '⚠️ ' + amigavel(String((e && e.message) || e)))); }).metas(S.token, lj, per, de, ate);
}
// ✍️ rascunho: o que a pessoa digita numa janela (motivo, valor, observação, pré-venda) fica guardado no aparelho
// e volta preenchido se o celular fechar o app no meio; some quando a janela é fechada normalmente
(function () {
  const K = 'amorata_rasc', ler = () => { try { const o = JSON.parse(localStorage.getItem(K) || 'null'); return o && Date.now() - o.t < 30 * 60000 ? o : null; } catch (e) { return null; } };
  const titulo = () => { const t = $('sh-t'); return t ? t.textContent.trim() : ''; };
  const campos = () => [...document.querySelectorAll('#sh-o input:not([type=password]):not([type=file]):not([type=checkbox]):not([type=radio]), #sh-o textarea')];
  document.addEventListener('input', (e) => { const x = e.target; if (!x.closest || !x.closest('#sh-o') || x.type === 'password') return; try { const cs = campos(); localStorage.setItem(K, JSON.stringify({ t: Date.now(), tit: titulo(), v: cs.map((c) => c.value) })); } catch (er) {} }, true);
  const repor = () => { const o = ler(); if (!o || o.tit !== titulo() || $('sheet').classList.contains('hide')) return; const cs = campos(); if (!cs.length || cs.some((c) => c.value && c.value !== c.defaultValue)) return; let n = 0; cs.forEach((c, i) => { if (o.v[i] != null && o.v[i] !== '' && o.v[i] !== c.value) { c.value = o.v[i]; c.dispatchEvent(new Event('input', { bubbles: true })); n++; } }); if (n) toast('✍️ Voltamos com o que você estava digitando.'); };
  try { new MutationObserver(() => { clearTimeout(repor.t); repor.t = setTimeout(repor, 120); }).observe($('sh-o'), { childList: true }); } catch (e) {}
  const fe = window.fechar; window.fechar = fechar = function () { try { localStorage.removeItem(K); } catch (e) {} return fe.apply(this, arguments); };
})();
// 🔘 atalhos no Hoje: o que mais se usa, a um toque
function atalhosHoje_(box, tit) {
  if (!novoNav_()) return; const v = S.cargo === 'VENDEDORA', a = S.cargo === 'ADMIN';
  const L = v ? [['pv', 'Pré-venda', 'pv', () => irAba_('pv')], ['cli', 'Cliente', 'cli', () => irAba_('cli')], ['estq', 'Estoque', 'est', () => HUB_X.estq[3]()], ['cb', 'Cashback', 'cb', () => irAba_('cb')], ['res', 'Meu mês', 'rel', () => abrirHub('resultados')], ['mesc', 'Minha escala', 'dia', () => HUB_X.mesc[3]()]]
    : a ? [['res', 'Resultados', 'rel', () => abrirHub('resultados')], ['filas', 'Filas ao vivo', 'fila', () => HUB_X.filas[3]()], ['aud', 'Auditoria', 'aud', () => irAba_('aud')], ['fin', 'Financeiro', 'fin', () => irAba_('fin')], ['gmet', 'Metas', 'meta', () => HUB_X.gmet[3]()], ['mural', 'Mural', 'mural', () => { EQS.sec = 'mural'; abrirHub('equipe'); }]]
    : [['res', 'Cada uma', 'rel', () => abrirHub('resultados')], ['pv', 'Pré-venda', 'pv', () => irAba_('pv')], ['gesc', 'Escala', 'dia', () => HUB_X.gesc[3]()], ['gck', 'Tarefas', 'gest', () => HUB_X.gck[3]()], ['gpla', 'Planos', 'pde', () => HUB_X.gpla[3]()], ['mural', 'Mural', 'mural', () => { EQS.sec = 'mural'; abrirHub('equipe'); }]];
  const g = el('div', 'atalhos'); L.filter(([k]) => k === 'res' || HUB_X[k] || abaVisivel_(k)).slice(0, 6).forEach(([k, t, ic, fn]) => { const b = el('button'); b.type = 'button'; const m = el('span', 'mi'); m.append(icoSvg(ic)); b.append(m, el('span', '', t)); b.addEventListener('click', fn); g.append(b); });
  if (g.childElementCount) { box.append(tit('Atalhos'), g); }
}
// seções de Resultados: o conteúdo das telas antigas (Relatórios, Produtos) entra aqui, sem abrir outra tela por cima
function secResultados_(v, sec, multi, lojas) {
  const box = el('div'); v.append(box); const lj = RSV.loja || (multi ? 'TODAS' : lojas[0] || 'TODAS');
  if (sec === 'perdas') {
    const fp = $('f-per'), fl = $('f-loja'); if (fp) { fp.value = RSV.per === 'custom' ? 'custom' : RSV.per; if (RSV.per === 'custom') { $('f-de').value = RSV.de; $('f-ate').value = RSV.ate; } } if (fl && [...fl.options].some((o) => o.value === lj)) fl.value = lj;
    const vr = $('v-rel'), ini = $('r-tit'), ns = []; let ok = false; [...vr.children].forEach((n) => { if (n === ini) ok = true; if (ok) ns.push(n); }); emprestar_(box, ns);
    try { carregarRel(); } catch (e) {} ['r-res-box', 'r-mot-box'].forEach((id) => { const x = $(id); if (x) x.classList.remove('hide'); }); { const x = $('r-lojas-box'); if (x) x.classList.toggle('hide', !multi || lj !== 'TODAS'); }
  } else if (sec === 'prod') {
    const pl = $('p-loja'); if (pl && [...pl.options].some((o) => o.value === lj)) pl.value = lj;
    emprestar_(box, [...$('v-prod').children].filter((n) => n.id !== 'p-filtro-box')); try { carregarProdutos(); } catch (e) {}
  } else if (sec === 'pdf') { emprestar_(box, [$('rr-card')]); try { carregarRelPessoas(); } catch (e) {} }
}
// 🎚️ Equipe (gerente/admin) e 👤 Eu (vendedora): botões no topo, a parte escolhida aparece logo abaixo — sem telas por cima nem grade repetida
const EQS = { sec: 'esc' }, EUS = { sec: 'mural' };
function chipsSec_(v, lista, atual, ir) { const sc = el('div', 'rs-chips sec-chips'); lista.forEach(([k, t]) => { const b = el('button', atual === k ? 'on' : '', t); b.type = 'button'; b.addEventListener('click', () => ir(k)); sc.append(b); }); v.append(sc); setTimeout(() => { const on = sc.querySelector('.on'); if (on) try { on.scrollIntoView({ inline: 'center', block: 'nearest' }); } catch (e) {} }, 30); }
function listaBotoes_(box, it) { const g = el('div', 'hub-g'); it.forEach(([ic, nm, sb, fn]) => { const b = el('button', 'hub-c'); b.type = 'button'; const m = el('span', 'mi'); m.append(icoSvg(ic)); b.append(m, el('b', '', nm), el('small', '', sb)); b.addEventListener('click', fn); g.append(b); }); box.append(g); }
function emprestarGest_(box, q) { const vg = $('v-gest'); emprestar_(box, [...vg.children].filter((n) => !n.classList.contains('grade'))); try { abaGest(q); } catch (e) {} const gl = $('g-loja'); if (gl && gl.parentElement) gl.parentElement.classList.toggle('g-um', gl.options.length <= 1); document.body.classList.add('g-foco'); }
function emprestarMural_(box) { emprestar_(box, [...$('v-mural').children]); try { carregarMural(); carregarStatus(); } catch (e) {} }
function telaEquipe_(v) {
  const a = S.cargo === 'ADMIN', hd = el('div', 'hub-hd'); hd.append(el('h2', '', 'Equipe'), el('span', 'sub', 'organizar e acompanhar')); v.append(hd);
  const L = [['esc', 'Escala'], ['met', 'Metas'], ['ck', 'Tarefas'], ['pla', 'Planos'], ['imp', 'Fechamento do dia'], ['mural', 'Mural e recados'], ['eq', 'Pessoas'], ['bh', 'Banco de horas'], ['tre', 'Treinos']].concat(a ? [['pre', 'Prêmios'], ['rh', 'RH']] : []).concat([['mais', 'Mais']]);
  chipsSec_(v, L, EQS.sec, (k) => { EQS.sec = k; abrirHub('equipe'); });
  const box = el('div'); box.style.marginTop = '10px'; v.append(box);
  if (EQS.sec === 'mural') emprestarMural_(box);
  else if (EQS.sec === 'mais') listaBotoes_(box, [['pde', 'PDE · premiação', 'pontos e prêmios da equipe', () => irAba_('pde')]].concat(abaVisivel_('aud') ? [['aud', 'Auditoria', 'explicações e casos', () => irAba_('aud')]] : [], abaVisivel_('sac') ? [['sac', 'Sacolas', 'quantas faltam em cada loja', () => irAba_('sac')]] : [], abaVisivel_('avat') ? [['avat', 'Meu avatar e recados', 'seu boneco nos avisos', () => irAba_('avat')]] : [], [['gest', 'Comunicados e conquistas', 'avisos para a equipe', () => { EQS.sec = 'mural'; abrirHub('equipe'); setTimeout(() => { try { abaMural('cmn'); } catch (e) {} }, 80); }]]));
  else emprestarGest_(box, EQS.sec);
}
function telaEu_(v) {
  const hd = el('div', 'hub-hd'); hd.append(el('h2', '', 'Eu'), el('span', 'sub', primeiroNome(S.nome) + ' · minha rotina')); v.append(hd);
  const temRH = (() => { const b = $('b-rh'); return !!b && !b.classList.contains('hide'); })();
  chipsSec_(v, [['mural', 'Mural'], ['esc', 'Minha escala'], ['plano', 'Meu plano'], ['apr', 'Aprender']].concat(temRH ? [['rh', 'Meu RH']] : []), EUS.sec, (k) => { if (k === 'rh') { irAba_('rh'); return; } EUS.sec = k; abrirHub('eu'); });
  const box = el('div'); box.style.marginTop = '10px'; v.append(box);
  if (EUS.sec === 'mural') emprestarMural_(box);
  else if (EUS.sec === 'esc') { const me = $('me'); if (me) { emprestar_(box, [me]); me.open = true; me.classList.remove('hide'); } try { carregarMe(); } catch (e) {} const abre = () => { const m2 = $('me'); if (m2 && box.contains(m2)) { m2.open = true; m2.classList.remove('hide'); } }; setTimeout(abre, 300); setTimeout(abre, 1500); setTimeout(() => { if (box.isConnected && (!$('me-box') || !$('me-box').childElementCount)) box.append(el('div', 'sub', 'A escala aparece aqui quando a gerente cadastrar a sua.')); }, 2500); }
  else if (EUS.sec === 'plano') { const pc0 = $('plano-card'); if (pc0) emprestar_(box, [pc0]); try { carregarPlano(); } catch (e) {} const av = el('div', 'sub', 'Ainda não tem plano combinado com a gerente neste mês.'); av.id = 'eu-sem-plano'; box.append(av); setTimeout(() => { const x = $('eu-sem-plano'); if (x && pc0 && !pc0.classList.contains('hide')) x.remove(); }, 1500); }
  else if (EUS.sec === 'apr') { emprestar_(box, [...$('v-apr').children]); try { carregarAprender(); } catch (e) {} }
}
// ◀️ voltar do celular: fecha o que está por cima (janela, tela, seção) e só sai do app com dois toques no Hoje
(function () {
  if (!window.history || !history.pushState) return; let armado = false, sair = 0;
  const armar = () => { if (armado || !S) return; try { history.pushState({ amo: 1 }, ''); armado = true; } catch (e) {} };
  document.addEventListener('click', armar, { capture: true, once: false }); setTimeout(armar, 1500);
  window.addEventListener('popstate', () => { armado = false; if (!S) return;
    const sh = $('sheet'), ds = document.querySelectorAll('#det'), tour = $('tour');
    if (tour) { tour.remove(); armar(); return; }
    if (sh && !sh.classList.contains('hide')) { fechar(); armar(); return; }
    if (ds.length) { const w = ds[ds.length - 1], b = w.querySelector('.dhead button'); if (b) b.click(); else w.remove(); armar(); return; }
    if ($('volta') && VOLTA) { const k = VOLTA.k; abrirHub(k); armar(); return; }
    if (typeof casaAba_ === 'function' && (aba !== casaAba_() || document.body.classList.contains('ini-res'))) { try { if (novoNav_()) abrirHub('casa'); else mudarAba(casaAba_()); } catch (e) {} armar(); return; }
    if (Date.now() - sair < 2500) { history.back(); return; } sair = Date.now(); toast('Toque em voltar de novo para sair do app'); armar(); });
})();
// 💬 janelas do app no lugar das caixinhas do navegador (prompt/confirm): maiores, bonitas e não travam o iPhone
function dlg_(texto, padrao, campo, botao, tipo) {
  return new Promise((res) => { const bg = el('div', 'dlg-bg'), bx = el('div', 'dlg'); bx.setAttribute('role', 'dialog'); bx.setAttribute('aria-modal', 'true'); const p = el('p', '', texto); p.style.whiteSpace = 'pre-line'; bx.append(p);
    let inp = null; if (campo) { inp = el('input'); inp.value = padrao == null ? '' : String(padrao); if (tipo === 'tel') { inp.type = 'tel'; inp.inputMode = 'tel'; } else if (/quantas|horas|n[úu]mero/i.test(texto)) inp.inputMode = 'decimal'; bx.append(inp); }
    const ac = el('div', 'dlg-ac'), nao = el('button', 'btn big', 'Cancelar'), sim = el('button', 'btn pri big', botao || 'OK'); nao.type = sim.type = 'button'; ac.append(nao, sim); bx.append(ac); bg.append(bx); document.body.append(bg);
    const fim = (v) => { bg.remove(); res(v); }; nao.addEventListener('click', () => fim(campo ? null : false)); sim.addEventListener('click', () => fim(campo ? inp.value : true)); bg.addEventListener('click', (e) => { if (e.target === bg) fim(campo ? null : false); });
    if (inp) { inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); sim.click(); } }); setTimeout(() => { try { inp.focus(); inp.select(); } catch (e) {} }, 60); } });
}
const pergunta_ = (texto, padrao, tipo) => dlg_(texto, padrao, true, 'OK', tipo);
const confirma_ = (texto, botao) => dlg_(texto, '', false, botao || 'Confirmar');
// ✨ visual profissional: tira o emoji do começo de títulos, botões, rótulos e opções da interface (o conteúdo das pessoas — mural, recados, comunicados — fica como foi escrito)
(function () {
  const RE = /^\s*(?:[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{2190}-\u{21FF}\u{2300}-\u{23FF}\u{3030}\u{303D}\u{3297}\u{3299}\u{00A9}\u{00AE}\u{2122}\u{2139}\u{24C2}\u{2934}\u{2935}\u{25AA}-\u{25FE}](?:️|‍[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]|[\u{1F3FB}-\u{1F3FF}])*\s*)+/u;
  const SEL = 'h1, h2, h3, summary, summary span, button, .btn, .hub-lb, .ag-lb, .cli-lb, .ap-lb, .pv-lb2, .dt, .sub > b, .card > b:first-child, label, .tab, option, #sh-t, .dhead h1, .bnc-q, .att b, .rs-chips button, .seg button';
  const FORA = '#mu-lista, #cmn-lista, #rec-area, #con-area, .coment, .cmn p, #festa, #fog, #tour .tip p, .dlg p, .mural, .post, .pv-cod, .ff, .atalhos, #bnav, .ptr, .chip';
  const limpa = (e) => { if (!e || e.nodeType !== 1 || (e.closest && e.closest(FORA))) return; let t = e.firstChild; while (t && t.nodeType === 3 && !t.nodeValue.trim()) t = t.nextSibling; if (!t || t.nodeType !== 3) { if (t && t.nodeType === 1 && t.tagName === 'SPAN' && t.childNodes.length === 1 && t.firstChild.nodeType === 3 && e.matches && e.matches('summary, h2')) limpa(t); return; }
    const v = t.nodeValue, n = v.replace(RE, ''); if (n !== v && n.trim()) t.nodeValue = (v.match(/^\s*/)[0] ? '' : '') + n; };
  const varre = (r) => { if (!r || r.nodeType !== 1) return; if (r.matches && r.matches(SEL)) limpa(r); if (r.querySelectorAll) r.querySelectorAll(SEL).forEach(limpa); };
  const go = () => { varre(document.body); try { new MutationObserver((ms) => { for (const m of ms) { if (m.type === 'characterData') { const p = m.target.parentElement; if (p && p.matches && p.matches(SEL)) limpa(p); continue; } if (m.target && m.target.matches && m.target.matches(SEL)) limpa(m.target); m.addedNodes.forEach((x) => varre(x)); } }).observe(document.body, { childList: true, subtree: true, characterData: true }); } catch (e) {} };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
// 🎮 jogo da equipe: amoras (pontos) da semana, sequência de dias com venda e liga da loja (dados vêm todos do servidor: jogo())
const JOGO = { r: null, t: 0, ld: false, loja: '' };
function carregarJogo_(cb, forcar) { if (!S || !novoNav_()) return; if (!forcar && JOGO.r && Date.now() - JOGO.t < 120000) { cb && cb(JOGO.r); return; } JOGO.cbs = JOGO.cbs || []; if (cb) JOGO.cbs.push(cb); if (JOGO.ld) return; JOGO.ld = true;
  google.script.run.withSuccessHandler((r) => { JOGO.ld = false; JOGO.r = r; JOGO.t = Date.now(); JOGO.cbs.splice(0).forEach((f) => { try { f(r); } catch (e) {} }); }).withFailureHandler(() => { JOGO.ld = false; JOGO.cbs = []; }).jogo(S.token, JOGO.loja || ''); }
const xpFmt_ = (n) => new Intl.NumberFormat('pt-BR').format(Math.round(n || 0));
const amoras_ = (n) => (Math.round(n || 0) === 1 ? '1 amora' : xpFmt_(n) + ' amoras');
const amoraIc_ = () => { const s = el('span', 'amora-ic'); s.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6c.5-2 2-3 4-3-1 1.5-2 2.5-4 3z" fill="#2ca24f"/><g fill="currentColor"><circle cx="9" cy="10" r="2.6"/><circle cx="14.2" cy="10" r="2.6"/><circle cx="6.6" cy="14.4" r="2.6"/><circle cx="11.6" cy="14.4" r="2.6"/><circle cx="16.6" cy="14.4" r="2.6"/><circle cx="9" cy="18.6" r="2.6"/><circle cx="14.2" cy="18.6" r="2.6"/></g></svg>'; return s; };
const chama_ = (n) => { const s = el('span', 'chama' + (n ? '' : ' off')); s.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-6 1-9.5z"/></svg>'; return s; };
function jogoCard_(box) {
  const c = el('button', 'jg-card'); c.type = 'button'; c.append(el('div', 'sub', 'Carregando a sua semana…')); box.append(c);
  c.addEventListener('click', () => { RSV.sec = 'liga'; abrirHub('resultados'); });
  carregarJogo_((r) => { if (!c.isConnected) return; c.replaceChildren(); const e = r.eu;
    if (!e) { const t = (r.liga || []).slice(0, 3); c.append(el('div', 'jg-t', 'Liga da semana · ' + r.loja)); const l = el('div', 'jg-top'); t.forEach((p) => { const d = el('div'); d.append(el('b', 'jg-pos p' + p.pos, String(p.pos)), el('span', '', primeiroNome(p.nome)), el('small', '', amoras_(p.xp))); l.append(d); }); c.append(l); return; }
    const top = el('div', 'jg-row'), of = el('div', 'jg-of'); of.append(chama_(e.ofensiva), el('b', '', String(e.ofensiva)), el('small', '', e.ofensiva === 1 ? 'dia seguido' : 'dias seguidos'));
    const xp = el('div', 'jg-xp'); xp.append(amoraIc_(), el('b', '', xpFmt_(e.xp)), el('small', '', 'amoras na semana'));
    const pos = el('div', 'jg-lg'); pos.append(el('b', 'jg-pos p' + e.pos, e.pos + 'º'), el('small', '', 'na liga'));
    top.append(of, xp, pos); c.append(top);
    const meta = 100, pr = Math.min(1, (e.xpHoje || 0) / meta), bar = el('div', 'jg-bar'), i = el('i'); i.style.width = Math.round(pr * 100) + '%'; bar.append(i);
    const ms = e.missoes || []; if (ms.length) { const mb = el('div', 'jg-mis'); mb.append(el('div', 'jg-mt', 'Missões de hoje · ' + ms.filter((m) => m.ok).length + ' de 3'));
      ms.forEach((m) => { const d = el('div', 'jg-m' + (m.ok ? ' ok' : '')), pr = Math.min(1, (m.atual || 0) / (m.alvo || 1)), b2 = el('div', 'jg-mb'), i2 = el('i'); i2.style.width = Math.round(pr * 100) + '%'; b2.append(i2); const tx = el('div', 'jg-mtx'); tx.append(el('span', '', m.txt), el('small', '', m.ok ? 'feita · +20 amoras' : (m.alvo > 1 ? Math.min(m.atual, m.alvo) + ' de ' + m.alvo : 'ainda não'))); d.append(el('span', 'jg-ck', m.ok ? '✓' : ''), tx, b2); mb.append(d); });
      if (ms.every((m) => m.ok)) mb.append(el('div', 'jg-sub', 'As 3 missões feitas: +30 amoras de bônus!')); c.append(mb); }
    c.append(bar, el('div', 'jg-sub', e.hojeOk ? (pr >= 1 ? 'Meta de amoras de hoje batida! ' + amoras_(e.xpHoje) : xpFmt_(e.xpHoje) + ' de ' + meta + ' amoras hoje · a sequência de hoje está garantida') : 'Faça uma venda pela fila hoje para não perder a sequência'));
    try { const k = 'amorata_xp_' + S.usuario + '_' + r.semana.de, ant = +localStorage.getItem(k) || 0; if (e.xp > ant) { if (ant > 0) { const pop = el('div', 'jg-pop', '+' + amoras_(e.xp - ant)); c.append(pop); setTimeout(() => pop.remove(), 2200); } localStorage.setItem(k, String(e.xp)); } } catch (x) {} });
}
function secLiga_(box) {
  box.append(el('div', 'hub-lb', 'Carregando a liga…'));
  carregarJogo_((r) => { if (!box.isConnected) return; box.replaceChildren(); const de = isoBR(r.semana.de).slice(0, 5), ate = isoBR(r.semana.ate).slice(0, 5);
    if (false && S.cargo === 'ADMIN' && r.lojas) { const ch = el('div', 'rs-chips'); r.lojas.forEach((l) => { const b = el('button', l === r.loja ? 'on' : '', l); b.type = 'button'; b.addEventListener('click', () => { JOGO.loja = l; carregarJogo_(() => abrirHub('resultados'), true); }); ch.append(b); }); box.append(ch); }
    box.append(el('div', 'hub-lb', 'Liga da ' + r.loja + ', de ' + de + ' a ' + ate));
    const l = el('div', 'jg-liga'); (r.liga || []).forEach((p) => { const d = el('div', 'jg-li' + (r.eu && p.usuario === r.eu.usuario ? ' eu' : '')); const av = avatar(p.foto, p.nome); av.classList.add('jg-av');
      const nm = el('div', 'jg-nm'); nm.append(el('b', '', primeiroNome(p.nome) + (r.eu && p.usuario === r.eu.usuario ? ' (você)' : '')), el('small', '', (() => { const P = p.partes || {}, f = [['vendas', (P.vendas || 0) + (P.fila || 0)], ['online', P.online || 0], ['metas do dia', P.meta || 0], ['retornos', P.retornos || 0]].filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1]); return f.length ? 'mais amoras com ' + f.slice(0, 2).map((x) => x[0]).join(' e ') : 'ainda sem amoras nesta semana'; })()));
      const of = el('div', 'jg-of sm'); of.append(chama_(p.ofensiva), el('b', '', String(p.ofensiva)));
      d.append(el('b', 'jg-pos p' + p.pos, String(p.pos)), av, nm, of, el('b', 'jg-pts', amoras_(p.xp))); l.append(d); }); box.append(l);
    box.append(el('div', 'hub-lb', 'Como ganhar amoras')); const g = el('div', 'jg-regras'); (r.regras || []).forEach(([t, x]) => { const d = el('div'); d.append(el('span', '', t), el('b', '', '+' + amoras_(x))); g.append(d); }); box.append(g);
    box.append(el('div', 'jg-nota', 'A sequência conta os dias de trabalho seguidos com pelo menos uma venda pela fila. Dia de folga não quebra. A liga recomeça toda segunda-feira.')); });
}
// 🏆 administração: liga das lojas (média de amoras por pessoa) e destaques da rede
const JREDE = { r: null, t: 0, ld: false, cbs: [] };
function carregarJogoRede_(cb) { if (JREDE.r && Date.now() - JREDE.t < 120000) { cb(JREDE.r); return; } JREDE.cbs.push(cb); if (JREDE.ld) return; JREDE.ld = true;
  google.script.run.withSuccessHandler((r) => { JREDE.ld = false; JREDE.r = r; JREDE.t = Date.now(); JREDE.cbs.splice(0).forEach((f) => { try { f(r); } catch (e) {} }); }).withFailureHandler(() => { JREDE.ld = false; JREDE.cbs = []; }).jogoRede(S.token); }
function jogoCardRede_(box) {
  const c = el('button', 'jg-card'); c.type = 'button'; c.append(el('div', 'sub', 'Carregando a liga das lojas…')); box.append(c);
  c.addEventListener('click', () => { RSV.sec = 'liga'; JOGO.loja = ''; abrirHub('resultados'); });
  carregarJogoRede_((r) => { if (!c.isConnected) return; c.replaceChildren(); c.append(el('div', 'jg-t', 'Liga das lojas desta semana'));
    const l = el('div', 'jg-top'); (r.lojas || []).slice(0, 3).forEach((x) => { const d = el('div'); d.append(el('b', 'jg-pos p' + x.pos, String(x.pos)), el('span', 'jg-lj', x.loja), el('small', '', amoras_(x.media) + ' por pessoa')); l.append(d); }); c.append(l);
    const t = (r.destaques || [])[0]; if (t) { const dd = el('div', 'jg-dest'); dd.append(amoraIc_(), el('span', '', 'Destaque da rede: '), el('b', '', primeiroNome(tcN(t.nome)) + ' (' + t.loja + ')'), el('span', '', ' com ' + amoras_(t.xp))); c.append(dd); } });
}
function secLigaRede_(box) {
  box.append(el('div', 'hub-lb', 'Carregando…'));
  carregarJogoRede_((r) => { if (!box.isConnected) return; box.replaceChildren(); const de = r.semana ? isoBR(r.semana.de).slice(0, 5) : '', ate = r.semana ? isoBR(r.semana.ate).slice(0, 5) : '';
    box.append(el('div', 'hub-lb', 'Liga das lojas, de ' + de + ' a ' + ate)); const l = el('div', 'jg-liga');
    (r.lojas || []).forEach((x) => { const d = el('button', 'jg-li jg-btn'); d.type = 'button'; const nm = el('div', 'jg-nm'); nm.append(el('b', '', x.loja), el('small', '', x.pessoas + ' pessoas · líder ' + (x.lider ? primeiroNome(tcN(x.lider.nome)) : '—') + ' · sequência média ' + x.sequencia + ' dias'));
      const ic = el('span', 'jg-lj-ic'); ic.append(amoraIc_()); d.append(el('b', 'jg-pos p' + x.pos, String(x.pos)), ic, nm, el('span'), el('b', 'jg-pts', amoras_(x.media)));
      d.addEventListener('click', () => { JOGO.loja = x.loja; carregarJogo_(() => abrirHub('resultados'), true); RSV.sec = 'liga'; }); l.append(d); });
    const rsb = el('button', 'btn pri big', 'Resumo da semana para o grupo'); rsb.type = 'button'; rsb.style.cssText = 'width:100%;margin:12px 0 0'; rsb.addEventListener('click', () => { rsb.disabled = true; rsb.textContent = 'Montando o resumo…'; rodar('resumoSemana', [S.token], (txt) => { rsb.disabled = false; rsb.textContent = 'Resumo da semana para o grupo'; compartilharTexto_('Resumo da semana', txt); }, () => { rsb.disabled = false; rsb.textContent = 'Resumo da semana para o grupo'; }); });
    box.append(l, rsb, el('div', 'jg-nota', 'A posição das lojas usa a média de amoras por pessoa, para comparar equipes de tamanhos diferentes. Toque numa loja para ver a liga dela.'));
    box.append(el('div', 'hub-lb', 'Destaques da rede')); const t = el('div', 'jg-liga');
    (r.destaques || []).forEach((p, i) => { const d = el('div', 'jg-li'), av = avatar(p.foto, p.nome); av.classList.add('jg-av'); const nm = el('div', 'jg-nm'); nm.append(el('b', '', primeiroNome(tcN(p.nome))), el('small', '', p.loja));
      const of = el('div', 'jg-of sm'); of.append(chama_(p.ofensiva), el('b', '', String(p.ofensiva))); d.append(el('b', 'jg-pos p' + (i + 1), String(i + 1)), av, nm, of, el('b', 'jg-pts', amoras_(p.xp))); t.append(d); });
    box.append(t); });
}
// 📤 compartilhar texto pronto (WhatsApp, copiar)
function compartilharTexto_(titulo, txt) {
  escolher(titulo, txt, [['Abrir no WhatsApp', 'pri', () => { fechar(); window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank'); }], ['Copiar texto', '', async () => { try { await navigator.clipboard.writeText(txt); toast('Copiado'); } catch (e) { toast('Não deu para copiar neste aparelho.'); } fechar(); }]].concat(navigator.share ? [['Compartilhar…', '', () => { fechar(); navigator.share({ title: titulo, text: txt }).catch(() => {}); }]] : []));
}
// 🔁 transferências sugeridas: peça parada numa loja e vendendo em outra
function abrirTransferencias() {
  abrirDet('Transferências sugeridas', (b) => { b.replaceChildren(el('div', 'sub', 'Cruzando o estoque das lojas com as vendas dos últimos 30 dias…'));
    rodar('transferenciasSugeridas', [S.token], (l) => { b.replaceChildren(el('div', 'sub', 'Peças com 2 ou mais no estoque e nenhuma venda em 30 dias numa loja, que venderam 2 ou mais na outra loja e estão acabando lá.'));
      if (!l.length) { b.append(el('div', 'card', 'Nenhuma transferência sugerida agora.')); return; }
      const G = {}; l.forEach((x) => { (G[x.de + ' → ' + x.para] = G[x.de + ' → ' + x.para] || []).push(x); });
      Object.keys(G).sort((a, c) => G[c].length - G[a].length).forEach((k) => { b.append(el('div', 'hub-lb', 'De ' + k.replace(' → ', ' para ') + ' (' + G[k].length + ')')); const c = el('div', 'card');
        G[k].forEach((x) => { const r = el('div', 'tr-li'); const t = el('div'); t.append(el('b', '', tcN(x.nome)), el('small', '', 'ref ' + x.ref + ' · parada: ' + x.parado + ' na ' + x.de + ' · vendeu ' + x.vendeu + ' na ' + x.para + ' (tem ' + x.saldoDestino + ')')); r.append(t, el('b', 'tr-q', 'mandar ' + x.sugestao)); c.append(r); }); b.append(c); });
      const txt = Object.keys(G).map((k) => '🔁 ' + k + '\n' + G[k].map((x) => '• ' + tcN(x.nome) + ' (ref ' + x.ref + '): mandar ' + x.sugestao).join('\n')).join('\n\n');
      const sh = el('button', 'btn pri big', 'Mandar a lista para as lojas'); sh.type = 'button'; sh.style.cssText = 'width:100%;margin-top:12px'; sh.addEventListener('click', () => compartilharTexto_('Transferências sugeridas', txt)); b.append(sh);
    }, (e) => b.replaceChildren(el('div', 'aviso-meta', String((e && e.message) || e)))); });
}
// 📶 sem internet: ações da fila e pré-vendas ficam guardadas no aparelho e são enviadas sozinhas quando a conexão volta
const semRede_ = (m) => /Sem conex|Failed to fetch|Load failed|NetworkError|network/i.test(String((m && m.message) || m || '')) || (typeof navigator !== 'undefined' && navigator.onLine === false);
function offLer_() { try { return JSON.parse(localStorage.getItem('amorata_offq') || '[]'); } catch (e) { return []; } }
function offGravar_(q) { try { localStorage.setItem('amorata_offq', JSON.stringify(q)); } catch (e) {} offBarra_(); }
function filaOff_(fn, args, nome) { if (!S) return; const q = offLer_(); q.push({ fn: fn, args: args, nome: nome, u: S.usuario, t: Date.now() }); offGravar_(q); regAviso_('Sem internet: guardado. Envio sozinho quando voltar.', true); }
function offBarra_() { let b = $('off-bar'); const q = offLer_().filter((x) => S && x.u === S.usuario), off = navigator.onLine === false;
  if (!q.length && !off) { if (b) b.remove(); return; } if (!b) { b = el('div'); b.id = 'off-bar'; document.body.append(b); }
  b.textContent = off ? 'Sem internet · ' + (q.length ? q.length + (q.length === 1 ? ' ação guardada' : ' ações guardadas') + ' para enviar' : 'mostrando os últimos dados') : 'Enviando ' + q.length + (q.length === 1 ? ' ação guardada…' : ' ações guardadas…'); }
let OFF_ENV = false;
function offEnviar_() { if (OFF_ENV || !S || navigator.onLine === false) { offBarra_(); return; } const q = offLer_(), i = q.findIndex((x) => x.u === S.usuario); if (i < 0) { offBarra_(); return; } OFF_ENV = true; const x = q[i]; offBarra_();
  google.script.run.withSuccessHandler((r) => { OFF_ENV = false; const q2 = offLer_(); q2.splice(q2.findIndex((y) => y.t === x.t), 1); offGravar_(q2); toast('Enviado: ' + x.nome); if (x.fn === 'acao') { try { desenhar(r); } catch (e) {} } setTimeout(offEnviar_, 300); })
    .withFailureHandler((e) => { OFF_ENV = false; if (semRede_(e)) { offBarra_(); return; } const q2 = offLer_(); q2.splice(q2.findIndex((y) => y.t === x.t), 1); offGravar_(q2); toast('Não deu para enviar "' + x.nome + '": ' + amigavel(String((e && e.message) || e))); setTimeout(offEnviar_, 300); })[x.fn].apply(null, [S.token].concat(x.args)); }
window.addEventListener('online', () => { offBarra_(); setTimeout(offEnviar_, 800); }); window.addEventListener('offline', offBarra_);
setInterval(() => { if (offLer_().length) offEnviar_(); }, 20000); setTimeout(() => { offBarra_(); offEnviar_(); }, 4000);
// 🔎 busca: tela, cliente ou peça
function buscaGeral_(q) {
  q = String(q || '').trim(); if (!q) return; const H = hubsDoCargo_(), n = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(), nq = n(q);
  const telas = []; if (H) Object.keys(H.hubs).forEach((hk) => H.hubs[hk].g.forEach(([, ks]) => ks.forEach((x) => { const nm = HUB_X[x] ? HUB_X[x][0] : MENU_TXT[x]; if (nm && (HUB_X[x] || abaVisivel_(x)) && n(nm).indexOf(nq) >= 0 && !telas.some((t) => t[0] === nm)) telas.push([nm, x]); })));
  const op = telas.slice(0, 4).map(([nm, x]) => ['➡️ Abrir ' + nm, 'pri', () => { fechar(); if (HUB_X[x]) HUB_X[x][3](); else irAba_(x); }]);
  if (S.cargo !== 'ESTOQUISTA') op.push(['💜 Procurar a cliente "' + q + '"', telas.length ? '' : 'pri', () => { fechar(); conhecerCliente(S.cargo === 'ADMIN', q); }]);
  op.push(['👗 Procurar a peça "' + q + '"', '', () => { fechar(); abrirEstoqueFila(); setTimeout(() => { const i = $('es-q'); if (i) { i.value = q; i.dispatchEvent(new Event('search')); i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); } }, 250); }]);
  escolher('🔎 ' + q, 'O que você quer abrir?', op);
}
function montarBusca_() {
  if (!novoNav_()) { const o = $('busca-g'); if (o) o.remove(); return; } if ($('busca-g')) return;
  const f = el('form', ''); f.id = 'busca-g'; const i = el('input'); i.type = 'search'; i.placeholder = 'Buscar cliente, peça ou tela'; i.setAttribute('aria-label', 'Buscar'); i.enterKeyHint = 'search'; f.append(i);
  f.addEventListener('submit', (e) => { e.preventDefault(); buscaGeral_(i.value); i.blur(); });
  const top = document.querySelector('#v-app > .top'); if (top) top.after(f);
}
// ---------- 🏭 Ranking de fornecedores (ADMIN) ----------
function abrirFornecedores() {
  let dias = 120;
  abrirDet('🏭 Ranking de fornecedores', (b) => { const carrega = () => { b.replaceChildren(el('div', 'sub', 'Calculando (a primeira vez pode levar até 1 minuto)…'));
    rodar('rankingFornecedores', [S.token, dias], (r) => { b.replaceChildren(); const ch = el('div', 'chips'); [60, 90, 120, 180].forEach((d) => { const x = el('button', d === dias ? 'on' : '', d + ' dias'); x.type = 'button'; x.addEventListener('click', () => { dias = d; carrega(); }); ch.append(x); }); b.append(ch);
      const c = el('div', 'card'); c.append(el('div', 'sub', 'Peças que entraram de cada fornecedor de ' + isoBR(r.de) + ' a ' + isoBR(r.ate) + ': quanto já vendeu (giro), em quantos dias (mediana) e quanto voltou em troca.'));
      const tb = el('table', 'pde-t'), hd = el('tr'); ['Fornecedor', 'Entrou', 'Giro', 'Dias', 'Troca'].forEach((h, i) => hd.append(el('th', i ? 'r' : '', h))); tb.append(hd);
      r.lista.forEach((o, i) => { const tr = el('tr'), td = el('td'); td.append(el('b', '', (i < 3 ? ['🥇 ', '🥈 ', '🥉 '][i] : '') + tcN(o.fornecedor)), el('div', 'sub', o.modelos + ' modelo(s) · vendeu ' + o.vendeu + ' · ' + rs(o.valor)));
        const g = el('td', 'r'); g.append(el('span', 'tag ' + (o.giro >= 0.6 ? 't4' : o.giro >= 0.35 ? 't2' : 't0'), Math.round(o.giro * 100) + '%')); tr.append(td, el('td', 'r', String(o.entrou)), g, el('td', 'r', o.diasMed != null ? String(o.diasMed) : '—'), el('td', 'r', Math.round(o.taxaTroca * 100) + '%')); tb.append(tr); });
      c.append(tb, el('div', 'sub', '🟢 giro 60%+ · 🟡 35–59% · 🔴 abaixo de 35%. ' + r.obs)); b.append(c);
    }, (e) => b.replaceChildren(el('div', 'aviso-meta', '⚠️ ' + ((e && e.message) || e)))); }; carrega(); });
}
// ---------- 💼 Custo × venda por consultora (ADMIN) ----------
function abrirCustoVenda() {
  const d0 = new Date(); let mes = d0.getFullYear() + '-' + String(d0.getMonth() + 1).padStart(2, '0');
  abrirDet('💼 Custo × venda', (b) => { const carrega = () => { b.replaceChildren(el('div', 'sub', 'Calculando…'));
    rodar('custoVenda', [S.token, mes], (r) => { b.replaceChildren(); const ml = (m) => ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'][+m.slice(5, 7) - 1] + '/' + m.slice(2, 4), mv = (k) => { const y = +mes.slice(0, 4), m = +mes.slice(5, 7) + k; const d = new Date(y, m - 1, 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); };
      const ch = el('div', 'chips'); [[mv(-1), '‹ ' + ml(mv(-1))], [mes, ml(mes) + (r.parcial ? ' · parcial' : '')], [mv(1), ml(mv(1)) + ' ›']].forEach(([m, t], i) => { const x = el('button', i === 1 ? 'on' : '', t); x.type = 'button'; if (i === 2 && r.parcial) x.disabled = true; x.addEventListener('click', () => { if (m === mes) return; mes = m; carrega(); }); ch.append(x); }); b.append(ch);
      const sem = r.lista.filter((x) => x.semCusto).length; if (sem) b.append(el('div', 'aviso-meta', '✏️ ' + sem + ' consultora(s) sem salário cadastrado: toque no nome para preencher.'));
      const c = el('div', 'card'), tb = el('table', 'pde-t'), hd = el('tr'); ['Consultora', 'Venda', 'Margem', 'Custo', 'Resultado'].forEach((h, i) => hd.append(el('th', i ? 'r' : '', h))); tb.append(hd);
      r.lista.forEach((o) => { const tr = el('tr'), td = el('td'); td.append(el('b', '', o.nome), el('div', 'sub', o.loja + (o.vezes != null ? ' · se paga ' + String(o.vezes).replace('.', ',') + '×' : ''))); const rs0 = el('td', 'r'); rs0.append(el('span', 'tag ' + (o.semCusto ? 't0' : o.resultado >= 0 ? 't4' : 't0'), o.semCusto ? '✏️' : rs(o.resultado)));
        tr.append(td, el('td', 'r', rs(o.venda)), el('td', 'r', rs(o.margem)), el('td', 'r', o.semCusto ? '—' : rs(o.custo)), rs0); tr.style.cursor = 'pointer'; tr.addEventListener('click', () => editar(o)); tb.append(tr); });
      c.append(tb, el('div', 'sub', 'Custo = salário + encargos + comissão + prêmio PDE + extras. ' + r.obs)); b.append(c);
    }, (e) => b.replaceChildren(el('div', 'aviso-meta', '⚠️ ' + ((e && e.message) || e)))); };
    const editar = (o) => { const f = el('div', 'card'); f.append(el('h3', '', '✏️ ' + o.nome + ' · ' + o.loja), el('div', 'sub', 'Valores mensais. Os encargos (27,3%) são calculados sozinhos.'));
      const campo = (t, v, ph) => { const l = el('label', 'cv-l'), i = el('input'); i.inputMode = 'decimal'; i.value = v ? String(v).replace('.', ',') : ''; i.placeholder = ph; l.append(el('span', '', t), i); f.append(l); return i; };
      const s = campo('Salário base (R$)', o.salario, 'ex.: 1.700'), cm = campo('Comissão (% da venda)', o.comissaoPct, 'ex.: 1,5'), ex = campo('Outros por mês (R$): vale-transporte, alimentação…', o.extras, 'ex.: 300');
      const ok = el('button', 'btn pri big', 'Salvar'), vt = el('button', 'btn big', 'Voltar'); ok.type = vt.type = 'button'; const num = (i) => String(i.value).replace(/\./g, '').replace(',', '.');
      ok.addEventListener('click', () => rodar('custoVendaSalvar', [S.token, o.usuario, { salario: num(s), comissao: num(cm), extras: num(ex) }], () => { toast('Salvo ✓'); carrega(); })); vt.addEventListener('click', carrega); f.append(ok, vt); b.replaceChildren(f); };
    carrega(); });
}
// ---------- 🛍️ Sacolas (gerente e ADMIN) ----------
function abrirSacolas() {
  abrirDet('🛍️ Sacolas', (b) => { const carrega = () => { b.replaceChildren(el('div', 'sub', 'Carregando…'));
    rodar('sacolas', [S.token], (r) => { b.replaceChildren(el('div', 'sub', 'O app desconta 1 sacola a cada R$ 250 vendidos desde a última contagem e avisa quando faltar 10 dias ou menos.'));
      r.lojas.forEach((e) => { const c = el('div', 'card'); c.append(el('h3', '', (e.alerta ? '⚠️ ' : '🛍️ ') + e.loja));
        if (e.erro) c.append(el('div', 'aviso-meta', e.erro)); else if (e.semContagem) c.append(el('div', 'sub', 'Ainda sem contagem. Conte as sacolas e lance abaixo para começar.'));
        else { const kp = el('div', 'cli-kp'); [[String(e.saldo), 'no estoque (estimado)'], [e.dura != null ? e.dura + ' dias' : '—', 'devem durar'], [String(e.porDia).replace('.', ','), 'por dia']].forEach(([v, t]) => { const d = el('div'); d.append(el('b', '', v), el('span', '', t)); kp.append(d); }); c.append(kp, el('div', 'sub', 'Contagem de ' + isoBR(e.contadaEm) + ': ' + e.contagem + (e.chegou ? ' · chegaram ' + e.chegou : '') + ' · usadas ~' + e.usadas + (e.vendido ? ' (vendeu ' + rs(e.vendido) + ')' : ''))); }
        const g = el('div', 'ap-g'); g.style.gridTemplateColumns = '1fr 1fr'; [['contagem', '🔢 Contei agora'], ['chegou', '📦 Chegaram']].forEach(([t, nm]) => { const x = el('button', 'btn', nm); x.type = 'button'; x.addEventListener('click', async () => { const q = await pergunta_(t === 'contagem' ? 'Quantas sacolas tem agora na ' + e.loja + '?' : 'Quantas sacolas chegaram na ' + e.loja + '?'); if (q == null || !String(q).trim()) return; rodar('sacolasLancar', [S.token, e.loja, t, String(q).replace(/\D/g, '')], () => { toast('Lançado ✓'); carrega(); }); }); g.append(x); }); c.append(g); b.append(c); });
    }, (e) => b.replaceChildren(el('div', 'aviso-meta', '⚠️ ' + ((e && e.message) || e)))); }; carrega(); });
}
// 👗 pré-venda: "combina com" (quem levou estas peças também levou…)
function pvCombina(box, loja, itens) {
  const refs = [...new Set(itens.map((i) => i.ref))]; if (!refs.length) return; const k = loja + '|' + refs.slice().sort().join('.');
  const mostra = (r) => { if (!r || !r.length || !box.isConnected) return; const c = el('div', 'card pv-cmb'); c.append(el('div', 'pv-lb2', '💡 Combina (quem levou essas peças também levou)'));
    r.forEach((x) => { const row = el('div', 'pv-row'), tx = el('div'); tx.append(el('b', '', tcN(x.nome)), el('div', 'sub', 'ref ' + x.ref + ' · ' + x.saldo + ' na loja')); row.append(tx, el('b', '', rs(x.preco))); row.style.cursor = 'pointer'; row.addEventListener('click', () => { const i = document.querySelector('#det input[type=search], #det .pv-busca input, #det input'); if (i) { i.value = x.ref; i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' })); window.scrollTo(0, 0); } }); c.append(row); });
    box.append(c); };
  if (pvCombina.c && pvCombina.c[k]) { mostra(pvCombina.c[k]); return; }
  google.script.run.withSuccessHandler((r) => { (pvCombina.c = pvCombina.c || {})[k] = r; mostra(r); }).withFailureHandler(() => {}).combinadas(S.token, loja, refs);
}
// 🏆 PDE: card animado para as premiadas do mês (e para gerentes/ADMIN, com parabéns) — uma vez por mês publicado
let PDEV = null;
function carregarPdeVenc() { if (!S || telaLoja()) return; google.script.run.withSuccessHandler((r) => { PDEV = r; cardPde(); }).withFailureHandler(() => {}).pdeVencedoras(S.token); }
function confete(f, n) { const cores = ['#f2b01e', '#ffd36b', '#6e2349', '#e8738a', '#1e7a46', '#7fb3e6']; for (let i = 0; i < (n || 60); i++) { const c = el('i', 'cf'); c.style.left = Math.random() * 100 + '%'; c.style.background = cores[i % cores.length]; c.style.animationDuration = 2 + Math.random() * 3 + 's'; c.style.animationDelay = Math.random() * 1.2 + 's'; f.append(c); } }
function cardPde(forcar) {
  if (!PDEV || !PDEV.lista) return; if (!forcar && ($('festa') || $('caminho'))) { clearTimeout(cardPde.t); cardPde.t = setTimeout(cardPde, 4000); return; }
  const eu = PDEV.lista.find((p) => p.eu); if (!eu && !PDEV.chefe) return;
  const k = 'pdeCard_' + PDEV.mes + '_' + S.usuario; if (!forcar) { try { if (localStorage.getItem(k)) return; localStorage.setItem(k, '1'); } catch (e) { return; } }
  const ant = $('festa'); if (ant) ant.remove();
  try { navigator.vibrate && navigator.vibrate([120, 60, 120, 60, 500]); } catch (x) {}
  const f = el('div'); f.id = 'festa'; confete(f, 70); const fc = el('div', 'fc pde-fc'), M = PDEV.nomeMes, MM = M.charAt(0).toUpperCase() + M.slice(1);
  const sai = () => f.remove(); f.addEventListener('click', (ev) => { if (ev.target === f) sai(); });
  const bts = el('div'); bts.style.cssText = 'display:flex;flex-direction:column;gap:8px';
  if (eu) {
    const av = el('div', 'pde-av'); if (eu.foto) { const im = el('img'); im.src = eu.foto; im.alt = ''; im.onerror = () => { av.textContent = '🏆'; }; av.append(im); } else av.textContent = '🏆';
    fc.append(el('div', 'em', '🏆'), el('div', 'mini', 'PDE · ' + MM), av, el('h3', '', 'Você ganhou o PDE, ' + primeiroNome(S.nome) + '!'),
      el('div', 'pde-val', rs(eu.premio)), el('div', 'pde-pts', '⭐ ' + n1p(eu.pontos) + ' pontos · meta ' + eu.meta + '%'),
      el('p', '', 'Seu desempenho extraordinário em ' + M + ' virou prêmio! Pagamento ' + (PDEV.pagamento || 'dia 15') + '. ' + (eu.parabens ? '👏 ' + eu.parabens + ' pessoa(s) já te parabenizaram.' : 'A equipe vai poder te parabenizar 💜')));
    const ok = el('button', 'btn pri big', 'Obrigada! 💜'), sh = el('button', 'btn big', '📣 Compartilhar'), ver = el('button', 'btn sm', 'Ver todas as premiadas'); ver.style.cssText = 'margin:2px auto 0;border:0;background:none;color:var(--muted)';
    ok.addEventListener('click', sai);
    sh.addEventListener('click', () => { sai(); abrirCompartilhar({ emoji: '🏆', mini: 'PDE · ' + MM, titulo: 'Ganhei o PDE de ' + M + '!', sub: n1p(eu.pontos) + ' pontos · ' + eu.meta + '% da meta', tipo: 'meta', texto: '🏆 ' + primeiroNome(S.nome) + ' ganhou o PDE de ' + M + '! ' + n1p(eu.pontos) + ' pontos 🎉' }); });
    ver.addEventListener('click', () => { sai(); cardPdeLista(); }); bts.append(ok, sh, ver);
  } else {
    fc.append(el('div', 'em', '🏆'), el('div', 'mini', 'PDE · ' + MM), el('h3', '', PDEV.lista.length ? (PDEV.lista.length === 1 ? '1 consultora premiada!' : PDEV.lista.length + ' consultoras premiadas!') : 'Ninguém premiado em ' + M),
      el('p', '', PDEV.lista.length ? 'Parabenize quem fez um mês extraordinário 👏 (ela recebe um aviso)' : 'Ninguém chegou aos 80 pontos com a meta batida.'));
    const lw = el('div'); pdeWins(lw); fc.append(lw); const ok = el('button', 'btn pri big', 'Fechar'); ok.addEventListener('click', sai); bts.append(ok);
  }
  fc.append(bts); f.append(fc); document.body.append(f);
}
function pdeWins(box) {
  box.replaceChildren(); PDEV.lista.forEach((p) => { const w = el('div', 'pde-win'), tx = el('div', 'tx'); tx.append(el('b', '', (p.eu ? '⭐ ' : '') + p.nome + ' · ' + p.loja), el('span', '', n1p(p.pontos) + ' pts · ' + rs(p.premio) + (p.parabens ? ' · 👏 ' + p.parabens : '')));
    w.append(avatar(p.foto, p.nome), tx);
    if (!p.eu && p.usuario) { const bt = el('button', 'btn sm' + (p.jaDei ? '' : ' pri'), p.jaDei ? '✅' : '👏'); bt.title = 'Parabenizar'; bt.addEventListener('click', () => { if (p.jaDei) return; bt.disabled = true; google.script.run.withSuccessHandler((r) => { p.jaDei = true; p.parabens = (r && r.parabens) || p.parabens + 1; toast('👏 ' + p.nome + ' vai saber que você parabenizou!'); pdeWins(box); }).withFailureHandler((e) => { bt.disabled = false; toast((e && e.message) || 'Não deu agora.'); }).pdeParabenizar(S.token, p.usuario); }); w.append(bt); }
    box.append(w); });
}
function cardPdeLista() {
  if (!PDEV) return; const ant = $('festa'); if (ant) ant.remove(); const f = el('div'); f.id = 'festa'; confete(f, 30); const fc = el('div', 'fc pde-fc'), M = PDEV.nomeMes;
  fc.append(el('div', 'mini', '🏆 Premiadas do PDE · ' + M), el('div', 'sm', 'Toque em 👏 para parabenizar'));
  const lw = el('div'); pdeWins(lw); const ok = el('button', 'btn pri big', 'Fechar'); ok.style.marginTop = '10px'; const sai = () => f.remove(); ok.addEventListener('click', sai); f.addEventListener('click', (ev) => { if (ev.target === f) sai(); });
  fc.append(lw, ok); f.append(fc); document.body.append(f);
}
// bolinha flutuante: avisa que tem status novo sem mandar notificação
let ST_OCULTOS = {};
function bolhaStatus() {
  const ant = $('st-bolha'); if (ant) ant.remove(); if (!S || !ST || $('stv') || telaLoja()) return;
  const novos = ST.grupos.filter((g) => !g.eu && g.novo && !g.itens.every((i) => ST_OCULTOS[i.id])); if (!novos.length) return;
  const b = el('div'); b.id = 'st-bolha'; const avs = el('div', 'avs'); novos.slice(0, 3).forEach((g) => avs.append(avatar(g.foto, g.nome)));
  const x = el('button', 'xb', '×'); x.title = 'Esconder';
  b.append(avs, el('span', '', novos.length === 1 ? '✨ ' + novos[0].nome + ' postou' : '✨ ' + novos.length + ' status novos'), x);
  x.addEventListener('click', (ev) => { ev.stopPropagation(); novos.forEach((g) => g.itens.forEach((i) => { ST_OCULTOS[i.id] = 1; })); b.remove(); });
  b.addEventListener('click', () => { const gi = ST.grupos.indexOf(novos[0]); b.remove(); verStatus(gi, Math.max(0, novos[0].itens.findIndex((i) => !i.visto))); });
  document.body.append(b);
}
// anel na foto de quem tem status (na fila e no mural)
function aneisStatus() {
  if (!ST) return; const m = {}; ST.grupos.forEach((g, gi) => { m[g.usuario] = gi; });
  document.querySelectorAll('.row[data-u]').forEach((r) => { const a = r.querySelector('.av'); if (!a) return; const gi = m[r.dataset.u]; a.classList.toggle('st-ring', gi != null); if (gi != null) { a.classList.toggle('visto', !ST.grupos[gi].novo); if (!a.dataset.st) { a.dataset.st = '1'; a.addEventListener('click', (ev) => { const k = ST && ST.grupos.findIndex((g) => g.usuario === r.dataset.u); if (k >= 0) { ev.stopPropagation(); verStatus(k, 0); } }); } } });
}
function b64Blob(b64, mime) { const bin = atob(b64), by = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) by[i] = bin.charCodeAt(i); return new Blob([by], { type: mime }); }
function verStatus(gi, ii) {
  const ant = $('stv'); if (ant) ant.remove(); if (!ST || !ST.grupos[gi]) return;
  { const sb = $('st-bolha'); if (sb) sb.remove(); }
  const g = ST.grupos[gi], v = el('div'); v.id = 'stv'; let tm = null, raf = null, midia = null, ctl = null; const DUR_FOTO = 15000; // foto/texto: 15 s
  const bars = el('div', 'stbars'); g.itens.forEach(() => { const i = el('i'); i.append(el('b')); bars.append(i); });
  const top = el('div', 'top'), x = el('button', 'x', '×'), nm = el('div', 'nm'); top.append(avatar(g.foto, g.nome), nm, x);
  const cont = el('div', 'cont'), tE = el('div', 'tapE'), tD = el('div', 'tapD'), rod = el('div', 'rod'); v.append(bars, top, cont, rod); document.body.append(v);
  const pz = el('div', 'stpausa', '⏸'); v.append(pz); const parar = () => { clearTimeout(tm); cancelAnimationFrame(raf); if (midia) { try { midia.pause(); } catch (e) {} } ctl = null; pz.classList.remove('on'); };
  const fecha = () => { parar(); v.remove(); desenharStatus(); };
  x.addEventListener('click', fecha);
  const mostrar = (k) => {
    parar(); if (k < 0) k = 0; if (k >= g.itens.length) { if (gi + 1 < ST.grupos.length && !ST.grupos[gi + 1].eu) { v.remove(); verStatus(gi + 1, 0); } else fecha(); return; }
    ii = k; const it = g.itens[k]; [...bars.children].forEach((b, j) => { b.firstChild.style.width = j < k ? '100%' : '0'; });
    nm.replaceChildren(document.createTextNode(g.eu ? 'Você' : g.nome), el('span', '', 'hoje às ' + it.quando + (g.loja ? ' · ' + g.loja : '')));
    cont.replaceChildren(tE, tD, el('div', '', 'Carregando…')); rod.replaceChildren();
    if (g.eu) { const rs = Object.keys(it.reacoes || {}).map((e2) => e2 + (it.reacoes[e2] > 1 ? it.reacoes[e2] : '')).join(' '); const vi = el('button', '', '👀 ' + (it.vistos || 0) + (rs ? '  ·  ' + rs : '')); vi.addEventListener('click', () => { parar(); rodar('statusQuemViu', [S.token, it.id], (l) => { it.vistos = l.length; vi.textContent = '👀 ' + l.length; escolher('Quem viu', l.length ? l.join(', ') : 'Ninguém viu ainda.', []); }); }); const ap = el('button', '', '🗑️ Apagar'); ap.addEventListener('click', () => { parar(); escolher('Apagar este status?', 'Ele sai do ar agora.', [['Apagar', 'bad', () => { fechar(); rodar('statusApagar', [S.token, it.id], (r) => { ST = r; v.remove(); desenharStatus(); toast('Status apagado'); }); }]]); }); rod.append(vi, ap); }
    else {
      const rr = el('div', 'streac'); REACOES_APP.forEach((em) => { const b2 = el('button', it.minha === em ? 'on' : '', em); b2.addEventListener('click', (ev) => { ev.stopPropagation(); const ja = it.minha === em; it.minha = ja ? '' : em; [...rr.children].forEach((z) => z.classList.toggle('on', z.textContent === it.minha)); if (!ja) { const f = el('div', 'stvoa', em); cont.append(f); setTimeout(() => f.remove(), 1200); } rodar('statusReagir', [S.token, it.id, em], (x2) => { it.minha = x2.minha; [...rr.children].forEach((z) => z.classList.toggle('on', z.textContent === it.minha)); }); }); rr.append(b2); });
      rod.append(rr);
    }
    const tocar = (url) => {
      const fill = bars.children[k].firstChild; let t0 = Date.now(), gasto = 0, pausado = false, durFoto = DUR_FOTO;
      const anim = (durMs) => { const pass = () => { const pc = midia && midia.duration && isFinite(midia.duration) ? midia.currentTime / midia.duration : (gasto + (pausado ? 0 : Date.now() - t0)) / durMs; fill.style.width = Math.min(100, pc * 100) + '%'; raf = requestAnimationFrame(pass); }; pass(); };
      ctl = { pausado: () => pausado, pausar: () => { if (pausado) return; pausado = true; pz.classList.add('on'); if (midia) { try { midia.pause(); } catch (e) {} } else { clearTimeout(tm); gasto += Date.now() - t0; } }, seguir: () => { if (!pausado) return; pausado = false; pz.classList.remove('on'); if (midia) { midia.play().catch(() => {}); } else { t0 = Date.now(); tm = setTimeout(() => mostrar(k + 1), Math.max(300, durFoto - gasto)); } } };
      cont.replaceChildren(tE, tD);
      if (it.tipo === 'foto') { const im = el('img'); im.src = url; cont.append(im); midia = null; anim(DUR_FOTO); tm = setTimeout(() => mostrar(k + 1), DUR_FOTO); }
      else if (it.tipo === 'video') { const vd = el('video'); vd.src = url; vd.playsInline = true; vd.setAttribute('playsinline', ''); vd.autoplay = true; vd.controls = false; cont.append(vd); midia = vd; vd.onended = () => mostrar(k + 1); vd.play().catch(() => { vd.controls = true; }); anim((it.duracao || 30) * 1000); }
      else { const w = el('div', 'aud'); w.append(avatar(g.foto, g.nome), el('div', '', '🎙️ Áudio')); const au = el('audio'); au.src = url; au.autoplay = true; cont.append(w, au); midia = au; au.onended = () => mostrar(k + 1); au.play().catch(() => { au.controls = true; w.append(au); }); anim((it.duracao || 30) * 1000); }
      if (it.texto) cont.append(el('div', 'leg', it.texto));
    };
    if (STB[it.id]) tocar(STB[it.id]);
    else google.script.run.withSuccessHandler((f) => { STB[it.id] = URL.createObjectURL(b64Blob(f.b64, f.mime)); it.visto = true; if (ii === k && v.isConnected) tocar(STB[it.id]); }).withFailureHandler((e) => { cont.replaceChildren(tE, tD, el('div', '', (e && e.message) || 'Não deu para abrir.')); tm = setTimeout(() => mostrar(k + 1), 2000); }).statusAbrir(S.token, it.id);
  };
  // toque: lado esquerdo volta, lado direito avança, meio pausa/continua; segurar em qualquer lugar pausa enquanto segura
  let hold = null, segurou = false, px = 0;
  cont.addEventListener('pointerdown', (ev) => { if (ev.target.closest('button, .streac')) return; px = ev.clientX; segurou = false; clearTimeout(hold); hold = setTimeout(() => { if (ctl && !ctl.pausado()) { segurou = true; ctl.pausar(); } }, 250); });
  const solta = (ev) => { if (hold === null) return; clearTimeout(hold); hold = null; if (segurou) { segurou = false; if (ctl) ctl.seguir(); return; } if (ev.type !== 'pointerup') return; const w = cont.getBoundingClientRect(), r = (px - w.left) / w.width; if (r < 0.3) mostrar(ii - 1); else if (r > 0.7) mostrar(ii + 1); else if (ctl) { if (ctl.pausado()) ctl.seguir(); else ctl.pausar(); } };
  cont.addEventListener('pointerup', solta); cont.addEventListener('pointercancel', solta); cont.addEventListener('contextmenu', (ev) => ev.preventDefault());
  g.novo = false; mostrar(ii);
}
function novoStatus() {
  const gal = el('input'); gal.type = 'file'; gal.accept = 'image/*,video/*';
  gal.addEventListener('change', async () => {
    const f = gal.files[0]; if (!f) return;
    if (/^image\//.test(f.type)) { try { const du = await comprimir(f, 1080, 0.8, false); previaStatus('foto', null, du, 0); } catch (e) { toast(e.message); } return; }
    if (!/^video\//.test(f.type)) { toast('Escolha uma foto ou um vídeo.'); return; }
    if (f.size > 12 * 1024 * 1024) { toast('Vídeo muito grande. Grave pelo app (🎥), que já sai menor.'); return; }
    const u = URL.createObjectURL(f), t = el('video'); t.preload = 'metadata'; t.src = u; t.onloadedmetadata = () => { if (t.duration > 30.5) { toast('O vídeo pode ter até 30 segundos.'); URL.revokeObjectURL(u); return; } previaStatus('video', f, null, Math.round(t.duration)); }; t.onerror = () => toast('Não consegui ler este vídeo.');
  });
  escolher('Novo status', 'Some sozinho depois de 24 horas · até 30 segundos', [['🎥 Gravar vídeo', 'pri', () => { fechar(); gravarStatus('video'); }], ['🎙️ Gravar áudio', '', () => { fechar(); gravarStatus('audio'); }], ['✍️ Texto', '', () => { fechar(); textoStatus(); }], ['🖼️ Foto ou vídeo do celular', '', () => { fechar(); gal.click(); }]]);
}
function tipoGrav(video) { const op = video ? ['video/mp4', 'video/webm;codecs=vp8,opus', 'video/webm'] : ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm']; return op.find((m) => window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) || ''; }
async function gravarStatus(tipo) {
  if (!navigator.mediaDevices || !window.MediaRecorder) { toast('Este celular não deixa gravar pelo app. Use "Foto ou vídeo do celular".'); return; }
  const video = tipo === 'video'; let stream;
  try { stream = await navigator.mediaDevices.getUserMedia(video ? { video: { facingMode: 'user', width: { ideal: 480 }, height: { ideal: 854 } }, audio: true } : { audio: true }); }
  catch (e) { toast('Libere a ' + (video ? 'câmera e o microfone' : 'o microfone') + ' para o Amorata Equipe nas configurações do celular.'); return; }
  const w = el('div'); w.id = 'strec'; const top = el('div', 'top'), x = el('button', 'x', '×'); top.append(el('b', '', video ? '🎥 Vídeo · até 30 s' : '🎙️ Áudio · até 30 s'), el('span', '', '')); top.lastChild.style.flex = '1'; top.append(x);
  const cont = el('div', 'cont'), tmp = el('div', 'tmp', '0:30'), rod = el('div', 'rod'), rec = el('button', 'rec'); rec.title = 'Gravar';
  if (video) { const vd = el('video'); vd.muted = true; vd.playsInline = true; vd.setAttribute('playsinline', ''); vd.autoplay = true; vd.srcObject = stream; vd.style.transform = 'scaleX(-1)'; cont.append(vd); } else { const a = avatar(S.foto, S.nome); a.style.cssText = 'width:120px;height:120px;font-size:44px'; cont.append(a); }
  cont.append(tmp); rod.append(rec, el('div', 'sub', 'Toque no botão para começar e de novo para parar.')); rod.lastChild.style.color = '#ccc';
  w.append(top, cont, rod); document.body.append(w);
  const desligar = () => stream.getTracks().forEach((t) => t.stop());
  let mr = null, pedacos = [], ini = 0, tk = null, cancelado = false;
  const fim = () => { if (mr && mr.state !== 'inactive') mr.stop(); clearInterval(tk); };
  x.addEventListener('click', () => { cancelado = true; fim(); desligar(); w.remove(); });
  rec.addEventListener('click', () => {
    if (mr && mr.state === 'recording') { fim(); return; }
    const mt = tipoGrav(video); try { mr = new MediaRecorder(stream, Object.assign(mt ? { mimeType: mt } : {}, video ? { videoBitsPerSecond: 800000, audioBitsPerSecond: 64000 } : { audioBitsPerSecond: 64000 })); } catch (e) { mr = new MediaRecorder(stream); }
    pedacos = []; mr.ondataavailable = (ev) => { if (ev.data && ev.data.size) pedacos.push(ev.data); };
    mr.onstop = () => { desligar(); if (cancelado) { w.remove(); return; } const tipoB = (mr.mimeType || mt || (video ? 'video/mp4' : 'audio/mp4')).split(';')[0]; const bl = new Blob(pedacos, { type: tipoB }); const dur = Math.min(30, Math.round((Date.now() - ini) / 1000)); w.remove(); previaStatus(tipo, bl, null, dur); };
    mr.start(500); ini = Date.now(); rec.classList.add('on');
    tk = setInterval(() => { const s2 = 30 - Math.floor((Date.now() - ini) / 1000); tmp.textContent = '0:' + String(Math.max(0, s2)).padStart(2, '0'); if (s2 <= 0) fim(); }, 250);
  });
}
// status de texto: fundo colorido com a frase (vira uma imagem, como no WhatsApp)
const ST_CORES = [['#6e2349', '#7a64a0'], ['#e8738a', '#f2a07b'], ['#1e7a46', '#3fae6a'], ['#1f3c88', '#3f7fd1'], ['#c2410c', '#f59e0b'], ['#1f1e1d', '#4b4744']];
function textoStatus() {
  let cor = 0; const w = el('div'); w.id = 'strec'; const top = el('div', 'top'), x = el('button', 'x', '×'); top.append(el('b', '', '✍️ Status de texto'), el('span', '', '')); top.lastChild.style.flex = '1'; top.append(x);
  const cont = el('div', 'cont'); const ta = el('textarea'); ta.maxLength = 200; ta.placeholder = 'Escreva aqui…'; ta.style.cssText = 'width:88%;max-width:480px;min-height:40%;background:none;border:0;color:#fff;font:500 28px/1.3 Inter,system-ui,sans-serif;text-align:center;resize:none;outline:none';
  const pinta = () => { cont.style.background = 'linear-gradient(160deg,' + ST_CORES[cor][0] + ',' + ST_CORES[cor][1] + ')'; };
  cont.append(ta); pinta();
  const rod = el('div', 'rod'), cores = el('div'); cores.style.cssText = 'display:flex;gap:10px';
  ST_CORES.forEach((c, i) => { const b = el('button'); b.style.cssText = 'width:30px;height:30px;border-radius:50%;border:2px solid #fff;cursor:pointer;background:linear-gradient(160deg,' + c[0] + ',' + c[1] + ')'; b.addEventListener('click', () => { cor = i; pinta(); ta.focus(); }); cores.append(b); });
  const pub = el('button', 'btn pri big', 'Publicar'); pub.style.cssText = 'width:100%;max-width:480px'; rod.append(cores, pub);
  w.append(top, cont, rod); document.body.append(w); setTimeout(() => ta.focus(), 80);
  x.addEventListener('click', () => w.remove());
  pub.addEventListener('click', () => {
    const t = ta.value.trim(); if (!t) { toast('Escreva o texto.'); return; }
    const cv = document.createElement('canvas'); cv.width = 720; cv.height = 1280; const g = cv.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 720, 1280); gr.addColorStop(0, ST_CORES[cor][0]); gr.addColorStop(1, ST_CORES[cor][1]); g.fillStyle = gr; g.fillRect(0, 0, 720, 1280);
    let tam = t.length > 120 ? 44 : t.length > 60 ? 54 : 66; g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const quebra = () => { g.font = '600 ' + tam + 'px Inter, system-ui, sans-serif'; const linhas = []; t.split('\n').forEach((par) => { let l = ''; par.split(/\s+/).forEach((p2) => { const tt = l ? l + ' ' + p2 : p2; if (g.measureText(tt).width > 620 && l) { linhas.push(l); l = p2; } else l = tt; }); linhas.push(l); }); return linhas; };
    let ls = quebra(); while (ls.length * tam * 1.3 > 1000 && tam > 28) { tam -= 4; ls = quebra(); }
    const y0 = 640 - (ls.length - 1) * tam * 0.65; ls.forEach((l, i) => g.fillText(l, 360, y0 + i * tam * 1.3));
    g.font = '500 26px Inter, system-ui, sans-serif'; g.globalAlpha = 0.7; g.fillText(primeiroNome(S.nome) + ' · Amorata Equipe', 360, 1210); g.globalAlpha = 1;
    pub.disabled = true; pub.textContent = 'Publicando…';
    rodar('statusPostar', [S.token, 'foto', cv.toDataURL('image/jpeg', 0.85), '', 0], (r) => { ST = r; w.remove(); desenharStatus(); toast('Status publicado! Some em 24 h ✨'); }, () => { pub.disabled = false; pub.textContent = 'Publicar'; });
  });
}
function previaStatus(tipo, blob, dataUrl, dur) {
  const w = el('div'); w.id = 'strec'; const top = el('div', 'top'), x = el('button', 'x', '×'); top.append(el('b', '', 'Prévia do status'), el('span', '', '')); top.lastChild.style.flex = '1'; top.append(x);
  const cont = el('div', 'cont'), rod = el('div', 'rod'), url = blob ? URL.createObjectURL(blob) : dataUrl;
  if (tipo === 'foto') { const im = el('img'); im.src = url; im.style.cssText = 'max-width:100%;max-height:100%'; cont.append(im); }
  else if (tipo === 'video') { const vd = el('video'); vd.src = url; vd.controls = true; vd.playsInline = true; vd.setAttribute('playsinline', ''); cont.append(vd); }
  else { const au = el('audio'); au.src = url; au.controls = true; cont.append(au); }
  const leg = el('input'); leg.placeholder = 'Legenda (opcional)'; leg.maxLength = 140;
  const bts = el('div', 'bts'), refaz = el('button', 'btn big', tipo === 'foto' ? 'Trocar' : 'Refazer'), pub = el('button', 'btn pri big', 'Publicar');
  bts.append(refaz, pub); rod.append(leg, bts); w.append(top, cont, rod); document.body.append(w);
  const sai = () => { w.remove(); if (blob) URL.revokeObjectURL(url); };
  x.addEventListener('click', sai); refaz.addEventListener('click', () => { sai(); if (tipo === 'foto') novoStatus(); else gravarStatus(tipo); });
  pub.addEventListener('click', async () => {
    pub.disabled = true; pub.textContent = 'Publicando…';
    try {
      let du = dataUrl; if (!du) du = await new Promise((res, rej) => { const rd = new FileReader(); rd.onload = () => res(rd.result); rd.onerror = rej; rd.readAsDataURL(blob); });
      du = String(du).replace(/^data:([^;,]+)(;[^,]*?)?;base64,/, 'data:$1;base64,');
      rodar('statusPostar', [S.token, tipo, du, leg.value, dur], (r) => { ST = r; sai(); desenharStatus(); toast('Status publicado! Some em 24 h ✨'); }, () => { pub.disabled = false; pub.textContent = 'Publicar'; });
    } catch (e) { toast('Não consegui preparar o arquivo.'); pub.disabled = false; pub.textContent = 'Publicar'; }
  });
}
function carregarMural() { chipsMural(); $('mu-lista').replaceChildren(el('div', 'vazio', 'Carregando…')); rodar('mural', [S.token, $('mu-loja').value], desenharMural); }
$('mu-fbtn').addEventListener('click', () => $('mu-foto').click());
let MU_VIDEO = null;
function muThumbs_() { const b = $('mu-thumbs'); b.replaceChildren(); $('mu-prev').classList.add('hide');
  if (MU_VIDEO) { const d = el('div', 'mt'); const i = el('img'); i.src = MU_VIDEO.capa; d.append(i, el('span', 'vd', '▶ ' + Math.round(MU_VIDEO.dur) + 's')); b.append(d); }
  (MU_FOTO || []).forEach((u, k) => { const d = el('div', 'mt'), i = el('img'), x = el('button', 'x', '×'); i.src = u; x.type = 'button'; x.addEventListener('click', () => { MU_FOTO.splice(k, 1); if (!MU_FOTO.length) MU_FOTO = null; muThumbs_(); }); d.append(i, x); b.append(d); });
  $('mu-fnome').textContent = MU_VIDEO ? 'vídeo pronto' : MU_FOTO ? MU_FOTO.length + (MU_FOTO.length > 1 ? ' fotos' : ' foto') : ''; }
function lerVideo_(f) { return new Promise((ok, erro) => {
  if (f.size > 25 * 1024 * 1024) { erro(new Error('Vídeo muito grande (máximo 25 MB). Grave um vídeo mais curto.')); return; }
  const v = document.createElement('video'), url = URL.createObjectURL(f); v.preload = 'metadata'; v.muted = true; v.playsInline = true; v.src = url;
  v.onloadedmetadata = () => { if (v.duration > 31) { URL.revokeObjectURL(url); erro(new Error('O vídeo pode ter no máximo 30 segundos.')); return; } v.currentTime = Math.min(0.5, v.duration / 2); };
  v.onseeked = () => { const cv = document.createElement('canvas'), w = Math.min(900, v.videoWidth || 900), h = Math.round(w * (v.videoHeight || 1600) / (v.videoWidth || 900)); cv.width = w; cv.height = h; cv.getContext('2d').drawImage(v, 0, 0, w, h);
    const capa = cv.toDataURL('image/jpeg', 0.75), dur = v.duration, fr = new FileReader(); fr.onload = () => { URL.revokeObjectURL(url); ok({ b64: String(fr.result).split(',')[1], mime: f.type || 'video/mp4', capa: capa, dur: dur }); }; fr.onerror = () => erro(new Error('Não deu para ler o vídeo.')); fr.readAsDataURL(f); };
  v.onerror = () => { URL.revokeObjectURL(url); erro(new Error('Não deu para abrir este vídeo.')); }; }); }
$('mu-foto').addEventListener('change', async (e) => { const fs = [...(e.target.files || [])]; if (!fs.length) return; $('mu-fnome').textContent = 'preparando…';
  try { const vid = fs.find((f) => /^video\//.test(f.type));
    if (vid) { MU_FOTO = null; MU_VIDEO = await lerVideo_(vid); }
    else { MU_VIDEO = null; MU_FOTO = (MU_FOTO || []).slice(0, 5); for (const f of fs) { if (MU_FOTO.length >= 5) { toast('No máximo 5 fotos por publicação.'); break; } MU_FOTO.push(await comprimir(f, 1100, 0.78, false)); } }
    muThumbs_(); } catch (x) { toast(x.message); $('mu-fnome').textContent = ''; } e.target.value = ''; });
$('mu-loja').addEventListener('change', carregarMural);
// ---------- foto de perfil (nuvem) e mood do dia ----------
let NUVEM_FECHADA = false;
const hojeStr = () => new Date().toLocaleDateString('pt-BR');
function nuvemFoto() { try { if (localStorage.getItem('amorata_nuvem') === hojeStr()) NUVEM_FECHADA = true; } catch (e) {} const sem = !S.foto; $('nuvem-foto').classList.toggle('hide', !sem || NUVEM_FECHADA); $('t-av').classList.toggle('pisca', sem); }
$('nv-x').addEventListener('click', () => { NUVEM_FECHADA = true; try { localStorage.setItem('amorata_nuvem', hojeStr()); } catch (e) {} nuvemFoto(); });
$('nv-ok').addEventListener('click', () => $('t-foto').click());
const MOODS_TODOS = [['🤩', 'Empolgação total'], ['💪', 'Foco total'], ['🔥', 'Pegando fogo'], ['😊', 'De boa'], ['😴', 'Precisando de café'], ['🙏', 'Precisando de força'],
  ['🚀', 'Pronta para decolar'], ['🌞', 'Dia lindo'], ['💃', 'Animada'], ['🧘', 'Zen'], ['🎯', 'Mira na meta'], ['🥰', 'Grata'], ['🤓', 'Querendo aprender'], ['🌧️', 'Dia meio nublado'],
  ['🦋', 'Leve'], ['🐢', 'Devagar e sempre'], ['🏆', 'Hoje eu bato a meta'], ['🌸', 'Inspirada'], ['🤝', 'Time unido'], ['😅', 'Correria'], ['🧁', 'Docinha hoje'], ['⚡', 'Elétrica'], ['🍀', 'Com sorte'], ['🥱', 'Acordando ainda']];
const MOOD_RESP = { '🤩': 'Que energia! Hoje é dia de vender muito ✨', '💪': 'Foco total! Cada cliente é uma oportunidade 💜', '🔥': 'Tá on fire! Bora bater essa meta 🚀', '😊': 'Calma e sorriso vendem muito 😊', '😴': 'Um café e bora! A equipe está com você ☕', '🙏': 'Força! A equipe vai te mandar um abraço 💜',
  '🚀': 'Decola! Hoje o céu é o limite 🚀', '🌞': 'Que esse sol vire vendas! 🌞', '💃': 'Animação contagia cliente! 💃', '🧘': 'Calma e atenção: a cliente sente 🧘', '🎯': 'Mira certeira! Bora 🎯', '🥰': 'Gratidão atrai coisa boa 🥰', '🤓': 'Dá uma olhada no Aprender hoje 🤓',
  '🌧️': 'Dia nublado passa. A equipe está com você 💜', '🦋': 'Leveza vende! 🦋', '🐢': 'Constância ganha o jogo 🐢', '🏆': 'Essa é a atitude! 🏆', '🌸': 'Inspiração boa para montar looks 🌸', '🤝': 'Juntas somos mais fortes 🤝', '😅': 'Respira e uma cliente de cada vez 😅',
  '🧁': 'Doçura no atendimento encanta 🧁', '⚡': 'Energia lá em cima! ⚡', '🍀': 'Que a sorte venha em vendas 🍀', '🥱': 'Um café e já já engrena ☕' };
// 9 moods por dia, sorteados de um jeito diferente a cada dia (e para cada pessoa)
function moodsDoDia() { const d = new Date(), sem = d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate() + String(S && S.usuario || '').length * 7; const l = MOODS_TODOS.slice(); let x = sem; for (let i = l.length - 1; i > 0; i--) { x = (x * 9301 + 49297) % 233280; const j = Math.floor(x / 233280 * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l.slice(0, 9); }
function desenharMood() {
  ['mood-mu'].forEach((id) => {
    const box = $(id); if (!box) return; box.replaceChildren(); if (!S || T) return;
    if (S.moodDia === hojeStr() || moodPedido()) { if (id === 'mood-fila') linhaRecado(box); return; }
    const c = el('div', 'mood'); c.append(el('b', '', '🌈 ' + primeiroNome(S.nome) + ', qual seu mood de hoje?'));
    const g = el('div', 'moods'); let esc = null;
    const f = el('div', 'envia'); const inp = el('input'); inp.placeholder = id === 'mood-fila' ? 'Recado para a equipe (opcional)' : 'Quer contar mais? (opcional)'; inp.maxLength = 200; const ok = el('button', 'btn sm pri', 'Publicar');
    moodsDoDia().forEach(([e, n]) => { const b = el('button'); b.append(el('i', '', e), document.createTextNode(n)); b.addEventListener('click', () => { esc = [e, n]; g.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); c.classList.add('esc'); inp.focus(); }); g.append(b); });
    const go = () => { if (!esc) return; ok.disabled = true; const tx = esc[0] + ' ' + esc[1] + (inp.value.trim() ? ' — ' + inp.value.trim() : ''); const e = esc[0];
      rodar('postarConquista', [S.token, 'mood', tx, null], (r) => { S.moodDia = hojeStr(); salvar(); toast(MOOD_RESP[e] || 'Mood publicado! 🌈'); desenharMood(); if (aba === 'mural') desenharMural(r); }, () => { ok.disabled = false; }); };
    ok.addEventListener('click', go); inp.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') go(); });
    f.append(inp, ok); c.append(g, f); box.append(c);
  });
}
$('dia-fila').addEventListener('click', () => mudarAba('fila'));
$('tab-dia').addEventListener('click', () => mudarAba('dia'));
function desenharDiaPre() {
  const b = $('dia-pre'), ls = (MED && MED.premios) || []; b.replaceChildren(); b.classList.toggle('hide', !ls.length); if (!ls.length) return;
  const rec = ls.filter((p) => p.desbloqueado && !p.entregue), prox = ls.filter((p) => !p.desbloqueado).sort((a, c) => c.prog[0] / c.prog[1] - a.prog[0] / a.prog[1])[0];
  if (!rec.length && !prox) { b.classList.add('hide'); return; }
  const x = el('button', 'pend-lk'); x.append(el('div', '', rec.length ? '🎉 ' + rec.length + (rec.length === 1 ? ' prêmio para receber: ' : ' prêmios para receber: ') + rec.map((p) => p.emoji + ' ' + p.titulo).join(', ') : '🎁 Próximo prêmio: ' + prox.emoji + ' ' + prox.titulo + ' · ' + Math.min(100, Math.round(prox.prog[0] / prox.prog[1] * 100)) + '% do caminho'), el('span', '', 'Ver ›'));
  x.addEventListener('click', () => { if (chefe()) verResultados(); else mudarAba('meta'); setTimeout(() => $('m-pre-box').scrollIntoView({ behavior: 'smooth' }), 400); }); b.append(x);
}
// ---------- caminho do dia: mood → recado → comunicados → fila ----------
let ONTEM = null, ONTEM_OK = false;
const REFLEXOES = ['Cada cliente que entra é uma chance de fazer o dia de alguém mais bonito.', 'O sorriso abre a porta; a escuta fecha a venda.', 'Ninguém bate meta sozinha: hoje eu torço por cada uma de vocês.', 'Um dia ruim não define o mês. Bora recomeçar com tudo!', 'Atender bem é deixar a cliente com vontade de voltar.', 'Pequenas vendas somadas viram uma grande meta.', 'Quem planta atenção colhe cliente fiel.', 'Hoje eu escolho ter paciência, alegria e foco.', 'Gratidão pela equipe que faz a loja acontecer.', 'A melhor vitrine é uma equipe feliz.', 'Que hoje a gente venda com o coração e atenda com carinho.', 'Desafio bom é aquele que a gente vence junto.'];
const DS3 = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const chaveCaminho = () => 'amorata_cam_' + (S && S.usuario) + '_' + hojeStr();
// o mood é pedido só no primeiro acesso do dia (respondendo ou não)
const chaveMood = () => 'amorata_mood_' + (S && S.usuario) + '_' + hojeStr();
function moodPedido() { try { return !!localStorage.getItem(chaveMood()); } catch (e) { return false; } }
function marcarMoodPedido() { try { localStorage.setItem(chaveMood(), '1'); } catch (e) {} }
// abre o caminho do dia (mood → recado → comunicados → resumo de ontem e meta de hoje)
function iniciarCaminho_() { ONTEM = null; ONTEM_OK = false; cardMetaLoja.pedida = cardMetaLoja.ok = false; cardMetaLoja.m = null; google.script.run.withSuccessHandler((o) => { ONTEM = o; ONTEM_OK = true; if (caminho.redesenhar) caminho.redesenhar(); }).withFailureHandler(() => { ONTEM = { semDados: true }; ONTEM_OK = true; if (caminho.redesenhar) caminho.redesenhar(); })[S.cargo === 'GERENTE' ? 'lojaOntem' : 'meuOntem'](S.token); caminho(); }
// o celular costuma "acordar" o app de ontem sem recarregar: na volta, se é um dia novo, abre o caminho do dia (Jonatan, 18/11)
function caminhoNaVolta_() { try { if (!S || !S.token || S.cargo === 'ADMIN' || S.cargo === 'ESTOQUISTA' || S.trocarSenha || (typeof T !== 'undefined' && T) || $('caminho') || $('v-app').classList.contains('hide') || !caminhoPendente()) return; MH = null; iniciarCaminho_(); } catch (e) {} }
document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(caminhoNaVolta_, 400); });
window.addEventListener('pageshow', () => setTimeout(caminhoNaVolta_, 400));
function caminhoPendente() { try { if (localStorage.getItem(chaveCaminho())) return false; } catch (e) {} return true; }
function caminho() {
  if ($('caminho')) return;
  const w = el('div', 'tc'); w.id = 'caminho'; document.body.append(w);
  const passos = ['mood', 'recado', 'cmn', 'dia']; let i = S.moodDia === hojeStr() || moodPedido() ? 1 : 0, mood = null; if (!i) marcarMoodPedido();
  const fim = () => { try { localStorage.setItem(chaveCaminho(), '1'); } catch (e) {} w.remove(); mudarAba(chefe() ? 'ini' : 'dia'); mostrarGuia(false); setTimeout(() => { if (CAMP) cardMetaBatida(); else carregarCampeas(); }, 700); if (comemorar.pend) { const p = comemorar.pend; comemorar.pend = null; setTimeout(() => comemorar(p), 600); } };
  const tela = () => {
    w.replaceChildren(); const k = passos[i];
    if (k === 'cmn' && !(CMN || []).some((c) => !c.lido)) { i++; return tela(); }
    const pas = el('div', 'pas'); passos.forEach((_, j) => pas.append(el('i', j <= i ? 'on' : ''))); w.append(pas);
    const c = el('div', 'corpo'), r = el('div', 'rod'); w.append(c, r);
    if (k === 'mood') {
      c.append(el('h1', '', saudacao() + ', ' + primeiroNome(S.nome) + '!'), el('p', 'lead', 'Como você chegou hoje? Seu mood vai para o mural e a equipe toda vê. Compartilhe sua energia ✨'));
      const g = el('div', 'mg'); moodsDoDia().forEach(([e, n]) => { const b = el('button'); b.append(el('i', '', e), document.createTextNode(n)); b.addEventListener('click', () => { mood = [e, n]; g.querySelectorAll('button').forEach((x) => { x.disabled = true; }); b.style.borderColor = 'var(--accent)';
        rodar('postarConquista', [S.token, 'mood', e + ' ' + n, null], () => { S.moodDia = hojeStr(); salvar(); i++; tela(); }, () => { g.querySelectorAll('button').forEach((x) => { x.disabled = false; }); }); }); g.append(b); });
      c.append(g); const pu = el('button', 'btn big', 'Agora não'); pu.addEventListener('click', () => { i++; tela(); }); r.append(pu);
    } else if (k === 'recado') {
      if (mood) c.append(el('div', 'escolhido', mood[0]), el('p', 'lead', (MOOD_RESP[mood[0]] || 'Mood publicado! 🌈') + ' · já está no mural'));
      c.append(el('h1', '', 'Deixe um recado para o time'), el('p', 'lead', 'Um bom-dia, uma foto, uma reflexão: seu recado pode ser o empurrão que uma colega precisa hoje. Time animado vende mais 💜'));
      let foto = null; const ops = el('div', 'cops'), t = el('textarea'), prev = el('img', 'cprev hide'), fi = el('input'); fi.type = 'file'; fi.accept = 'image/*'; fi.setAttribute('capture', 'user'); fi.className = 'hide';
      t.placeholder = 'Ex.: Bom dia, meninas! Bora vender muito hoje 💜'; t.maxLength = 300; ativarMencao(t);
      const op = (txt, fn) => { const b = el('button', 'btn sm', txt); b.addEventListener('click', fn); ops.append(b); };
      op('💬 Mensagem', () => t.focus());
      op('📸 Selfie', () => fi.click());
      op('💡 Reflexão', () => { const n = Math.floor(Math.random() * REFLEXOES.length); t.value = '💡 ' + REFLEXOES[n]; t.focus(); });
      fi.addEventListener('change', async () => { const f = fi.files[0]; if (!f) return; try { foto = await comprimir(f, 1100, 0.78, false); prev.src = foto; prev.classList.remove('hide'); } catch (x) { toast(x.message); } });
      c.append(ops, t, prev, fi, el('p', 'sub', 'Use @ para marcar uma colega.'));
      const pub = el('button', 'btn pri big', 'Publicar no mural'), pu = el('button', 'btn big', 'Pular');
      pub.addEventListener('click', () => { const tx = t.value.trim(); if (!tx && !foto) { toast('Escreva algo, escolha uma reflexão ou tire uma selfie 🙂'); return; } pub.disabled = true; pub.textContent = 'Publicando…';
        rodar('postarConquista', [S.token, 'recado', tx, foto, mencoesDe(t)], () => { limparMencoes(t); toast('Recado publicado no mural 📣'); i++; tela(); }, () => { pub.disabled = false; pub.textContent = 'Publicar no mural'; }); });
      pu.addEventListener('click', () => { i++; tela(); }); r.append(pub, pu);
    } else if (k === 'cmn') {
      c.append(el('h1', '', '📢 Recado da gerência'), el('p', 'lead', 'Leia e confirme antes de começar.'));
      CMN.filter((x) => !x.lido).forEach((x) => { const d = cartaoCmn(x, false), b = d.querySelector('button'); if (b) b.addEventListener('click', () => setTimeout(() => { if (!(CMN || []).some((y) => !y.lido)) { i++; tela(); } else tela(); }, 900)); c.append(d); });
      const pu = el('button', 'btn big', 'Ler depois'); pu.addEventListener('click', () => { i++; tela(); }); r.append(pu);
    } else if (S.cargo === 'GERENTE') {
      telaGerente(c, r, fim);
      if (!ONTEM && !tela.esperou) { tela.esperou = true; setTimeout(() => { if (passos[i] === 'dia' && $('caminho')) tela(); }, 2500); }
    } else {
      const o = ONTEM;
      c.append(el('h1', '', 'Seu dia'), el('p', 'lead', 'Como foi o último dia e o que fazer hoje.'));
      if (o && !o.semDados && o.data) {
        const dd = new Date(o.data + 'T12:00:00'), q = el('div', 'card cdia'); q.append(el('b', '', '📊 ' + DS3[dd.getDay()].charAt(0).toUpperCase() + DS3[dd.getDay()].slice(1) + ', ' + isoBR(o.data).slice(0, 5)));
        const kp = el('div', 'ckp'), kpi = (v, l) => { const x = el('div'); x.append(el('b', '', v), el('span', '', l)); kp.append(x); };
        kpi(String(o.at), o.at === 1 ? 'atendimento' : 'atendimentos'); kpi(String(o.v), o.v === 1 ? 'venda' : 'vendas'); kpi(o.conv != null ? pc(o.conv) : '—', 'conversão');
        if (o.valor) kpi(rs(o.valor), 'vendido'); if (o.pa) kpi(DEC1.format(o.pa), 'peças/venda');
        q.append(kp);
        // pontos de melhoria
        const pts = [];
        if (o.conv != null && o.at >= 3) { if (o.conv >= 0.6) pts.push(['🔥', 'Conversão excelente! Repita o que deu certo.']); else if (o.convLoja != null && o.conv < o.convLoja - 0.05) pts.push(['🎯', 'Sua conversão ficou abaixo da loja (' + pc(o.convLoja) + '). Hoje, convide toda cliente para provar.']); else if (o.conv < 0.4) pts.push(['🎯', 'Converter mais: pergunte a ocasião e leve 2 opções ao provador.']); }
        if (o.motivos && o.motivos.length && o.motivos[0][1] >= 2) { const m = o.motivos[0][0], cc = COACH[m] || COACH.Outro; pts.push(['💡', 'Mais perdeu por “' + m + '” (' + o.motivos[0][1] + 'x). ' + cc.d[0]]); }
        if (o.pa && o.pa < 1.6) pts.push(['👗', 'Peças por venda em ' + DEC1.format(o.pa) + ': ofereça a peça que completa o look.']);
        if (o.tempo != null && o.tempo < 4 && o.conv != null && o.conv < 0.5) pts.push(['⏳', 'Atendimentos rápidos (' + Math.round(o.tempo) + ' min em média). Dê mais tempo para a cliente experimentar.']);
        if (!pts.length) pts.push(['💜', 'Dia equilibrado. Bora manter o ritmo!']);
        const ul = el('div', 'cpts'); pts.slice(0, 3).forEach(([e, t2]) => { const x = el('div'); x.append(el('i', '', e), el('span', '', t2)); ul.append(x); }); q.append(el('div', 'sub', 'Para melhorar hoje:'), ul); c.append(q);
      } else c.append(el('p', 'lead', 'Ainda não tenho seu último dia na fila. Bora começar com tudo! 💪'));
      const mq = el('div', 'card cdia cmeta');
      if (!MH && !tela.mhPedida) { tela.mhPedida = true; mq.append(el('div', 'sub', '🎯 Carregando sua meta de hoje…')); google.script.run.withSuccessHandler((m) => { MH = m; desenharMetaHoje(); if ($('caminho') && passos[i] === 'dia') tela(); }).withFailureHandler(() => {}).minhaMetaHoje(S.token); }
      else if (MH && MH.folga) mq.append(el('b', '', '🌴 Hoje é sua folga'), el('div', 'sub', 'Bom descanso! Você está com ' + pc(MH.pct) + ' da meta do mês. A meta do dia volta no seu próximo dia de trabalho.'));
      else if (MH && MH.batida) mq.append(el('b', '', MH.loja ? '🏆 A loja já bateu a meta do mês!' : '🏆 Meta do mês batida!'), el('div', 'sub', 'Agora é rumo à meta desafio.'));
      else if (MH && MH.restam && MH.porDia) { const n = MH.tkm ? Math.ceil(MH.porDia / MH.tkm) : null; mq.append(el('div', 'sub', MH.loja ? '🎯 Meta da loja hoje' : '🎯 Sua meta de hoje'), el('div', 'big', rs(MH.porDia)), el('div', 'sub', (n && n <= 30 ? 'cerca de ' + n + (n === 1 ? ' venda' : ' vendas') + ' no seu ticket médio · ' : '') + pc(MH.pct) + ' da meta do mês')); }
      else mq.append(el('b', '', '🎯 Meta do mês ainda não cadastrada'), el('div', 'sub', 'Assim que a gerente cadastrar, ela aparece aqui.'));
      c.append(mq);
      const av = el('div', 'avis'), add = (t2, fn) => { const b = el('button'); b.append(el('div', '', t2), el('span', '', 'Abrir ›')); b.addEventListener('click', () => { fim(); fn(); }); av.append(b); };
      if (CART && CART.chegaram) add('🛍️ ' + CART.chegaram + (CART.chegaram === 1 ? ' peça que uma cliente queria chegou' : ' peças que clientes queriam chegaram'), () => { mudarAba(chefe() ? 'ini' : 'dia'); $('cart').open = true; });
      if (CART && CART.paraHoje) add('📞 ' + CART.paraHoje + (CART.paraHoje === 1 ? ' cliente para chamar hoje' : ' clientes para chamar hoje'), () => { mudarAba(chefe() ? 'ini' : 'dia'); $('cart').open = true; });
      if (av.childElementCount) { av.style.marginTop = '10px'; c.append(av); }
      const go = el('button', 'btn pri big', '👉 Ir para a fila'); go.addEventListener('click', fim); r.append(go);
      if (!ONTEM && !tela.esperou) { tela.esperou = true; setTimeout(() => { if (passos[i] === 'dia' && $('caminho')) tela(); }, 2500); }
    }
  };
  caminho.redesenhar = () => { if ($('caminho') === w && passos[i] === 'dia') tela(); };
  tela();
}
// tela do caminho para a gerente: último dia da loja + onde a equipe deve focar hoje
function telaGerente(c, r, fim) {
  const o = ONTEM; c.append(el('h1', '', 'Sua loja hoje'), el('p', 'lead', 'Como foi o último dia e onde focar para virar o jogo.'));
  if (o && !o.semDados && o.data) {
    const dd = new Date(o.data + 'T12:00:00'), q = el('div', 'card cdia'); q.append(el('b', '', '📊 ' + (o.loja || '') + ' · ' + DS3[dd.getDay()] + ', ' + isoBR(o.data).slice(0, 5)));
    const kp = el('div', 'ckp'), kpi = (v, l) => { const x = el('div'); x.append(el('b', '', v), el('span', '', l)); kp.append(x); };
    kpi(String(o.at), 'atendimentos'); kpi(String(o.v), 'vendas'); kpi(o.conv != null ? pc(o.conv) : '—', 'conversão' + (o.convMes != null ? ' (mês ' + pc(o.convMes) + ')' : ''));
    if (o.valor) kpi(rs(o.valor), 'vendido'); if (o.pa) kpi(DEC1.format(o.pa), 'peças/venda'); q.append(kp);
    if (o.equipe && o.equipe.length) { const eq = el('div', 'ceq'); o.equipe.forEach((p) => { const x = el('div'); x.append(el('span', '', p.nome), el('span', '', p.at + ' at. · ' + p.v + ' v. · ' + pc(p.conv))); eq.append(x); }); q.append(eq); }
    c.append(q);
    const pts = focoLoja(o);
    const f = el('div', 'card cdia'); f.append(el('b', '', '🧭 Foco da equipe hoje')); const ul = el('div', 'cpts'); pts.slice(0, 4).forEach(([e, t]) => { const x = el('div'); x.append(el('i', '', e), el('span', '', t)); ul.append(x); }); f.append(ul); c.append(f);
  } else if (!ONTEM_OK) c.append(el('p', 'lead', '⏳ Carregando o resumo da loja…'));
  else c.append(el('p', 'lead', 'Ainda não há atendimentos recentes na fila desta loja. Bora começar o dia! 💪'));
  telaGerenteFim(c, r, fim, o);
}
function focoLoja(o) {
    const pts = [], m = o.meta;
    if (m && m.fechaPct != null && m.fechaPct < 1) pts.push(['📉', 'No ritmo atual a loja fecha em ' + pc(m.fechaPct) + ' da meta. Objetivo de hoje: ' + rs(m.porDia) + ' (faltam ' + m.restam + ' dias).']);
    else if (m && m.fechaPct >= 1) pts.push(['🚀', 'No ritmo atual a loja fecha em ' + pc(m.fechaPct) + ' da meta. Mantenha a equipe nesse pique!']);
    if (o.conv != null && o.convMes != null && o.conv < o.convMes - 0.05) pts.push(['🎯', 'A conversão caiu para ' + pc(o.conv) + ' (média do mês ' + pc(o.convMes) + '). Reforce na reunião rápida: abordagem e levar 2 opções ao provador.']);
    if (o.motivos && o.motivos.length && o.motivos[0][1] >= 2) { const mm = o.motivos[0][0], cc = COACH[mm] || COACH.Outro; pts.push(['💡', 'A equipe mais perdeu por “' + mm + '” (' + o.motivos[0][1] + 'x). Combine com elas: ' + cc.d[0]]); }
    const fracas = (o.equipe || []).filter((p) => p.at >= 3 && o.conv != null && p.conv < o.conv - 0.1);
    if (fracas.length) pts.push(['🤝', 'Acompanhe de perto: ' + fracas.map((p) => p.nome + ' (' + pc(p.conv) + ')').join(', ') + '. Uma conversa 1:1 rápida e um atendimento em dupla ajudam.']);
    if (o.procurados && o.procurados.length) pts.push(['🛍️', 'Clientes procuraram e não encontraram: ' + o.procurados.map((x) => x[0] + (x[1] > 1 ? ' (' + x[1] + 'x)' : '')).join(', ') + '. Veja reposição ou peças parecidas.']);
    if (o.pa && o.pa < 1.6) pts.push(['👗', 'Peças por venda em ' + DEC1.format(o.pa) + '. Desafio do dia: oferecer a peça que completa o look.']);
    if (!pts.length) pts.push(['💜', 'Dia equilibrado. Celebre com a equipe e mantenha o ritmo!']);
    return pts;
}
function cardMetaLoja(o) {
  let m = o && o.meta; const mq = el('div', 'card cdia cmeta');
  if (!m && cardMetaLoja.m) m = cardMetaLoja.m;
  if (!m && ONTEM_OK && !cardMetaLoja.pedida && S) {
    cardMetaLoja.pedida = true; const lj = (o && o.loja) || (S.lojas || [])[0];
    google.script.run.withSuccessHandler((r) => { const lt = r && (r.lojas || []).find((x) => x.loja === lj) || (r && (r.lojas || [])[0]); if (lt && lt.meta) { cardMetaLoja.m = { pct: lt.pct, falta: lt.falta, porDia: lt.porDia, restam: lt.restam != null ? lt.restam : r.restam, fechaPct: lt.fechaPct }; if (ONTEM && !ONTEM.meta) ONTEM.meta = cardMetaLoja.m; } cardMetaLoja.ok = true; if (caminho.redesenhar) caminho.redesenhar(); }).withFailureHandler(() => { cardMetaLoja.ok = true; if (caminho.redesenhar) caminho.redesenhar(); }).metas(S.token, lj, 'mes', '', '');
  }
  if (!m && (!ONTEM_OK || (cardMetaLoja.pedida && !cardMetaLoja.ok))) { mq.append(el('div', 'sub', '🎯 Carregando a meta da loja…')); return mq; }
  if (m && m.pct >= 1) mq.append(el('b', '', '🏆 Loja já bateu a meta do mês!'), el('div', 'sub', 'Agora é rumo à meta desafio.'));
  else if (m && m.restam) mq.append(el('div', 'sub', '🎯 Meta da loja para hoje'), el('div', 'big', rs(m.porDia)), el('div', 'sub', pc(m.pct) + ' da meta do mês · faltam ' + rs(m.falta)));
  else mq.append(el('b', '', '🎯 Metas do mês ainda não cadastradas'), el('div', 'sub', 'Cadastre em Gestão › Metas para acompanhar o ritmo.'));
  return mq;
}
function telaGerenteFim(c, r, fim, o) {
  c.append(cardMetaLoja(o)); if (o && !o.meta && cardMetaLoja.m) o.meta = cardMetaLoja.m;
  if (o && o.meta) { const en = el('button', 'btn big', '📤 Enviar o objetivo do dia no grupo'); en.style.marginTop = '10px'; en.addEventListener('click', () => objetivoDia(o.loja || (S.lojas || [])[0], o)); c.append(en); }
  const go = el('button', 'btn pri big', '👉 Começar o dia'); go.addEventListener('click', fim); r.append(go);
}
// ---------- tour guiado: destaca cada parte do app com uma explicação ----------
function passosTour() {
  if (novoNav_()) { const nb = (i) => () => document.querySelectorAll('#bnav button')[i]; const H = hubsDoCargo_(), v = S.cargo === 'VENDEDORA', a = S.cargo === 'ADMIN';
    const txt = { casa: '🏠 Hoje: o que pede ação agora (a fila, o que falta fazer, a meta de hoje) e os atalhos.', fila: '👥 Fila da vez: entrar na fila, atender, encerrar e dizer se vendeu.', vender: '🛍️ Vender: cliente, pré-venda, cashback, estoque e promoções.', resultados: v ? '📊 Meu mês: a meta na loja, a meta online e como você está.' : '📊 Resultados: visão geral, cada vendedora (toque no nome), perdas e horários, produtos e PDF.', equipe: '🎚️ Equipe: escala, metas, tarefas, planos de evolução, fechamento do dia, mural e pessoas.', eu: '👤 Eu: mural, minha escala, meu plano, aprender e meu RH.', controle: '🛡️ Controle: auditoria, dinheiro, compras e check-up do app.' };
    return [{ el: 't-av', t: '📷 Sua foto', x: 'Toque na sua foto para senha, notificações, aparência, ajuda e sair.' }, { el: 'busca-g', t: '🔎 Busca', x: 'Digite o nome de uma cliente, uma peça ou uma tela e o app leva você direto.' }, { el: () => document.querySelector('.atalhos'), t: '🔘 Atalhos', x: 'O que você mais usa, a um toque.' }].concat(H.nav.map(([k, t], i) => ({ el: nb(i), t: t, x: txt[k] || t }))).concat([{ el: 'bnav', t: '✨ Pronto!', x: 'Em cada aba, os botões do topo mostram a parte que você quer. Quer ver de novo? Foto › Ajuda, tour e guia.' }]); }
  const topo = () => $('t-loja').parentElement.parentElement;
  const comum1 = [
    { el: topo, t: '👋 Bem-vinda ao Amorata Equipe', x: 'Aqui ficam o seu nome, a sua loja e quantas medalhas você já tem. Toque na sua foto para trocar.' },
    { el: 'b-rh', t: '📁 Meu RH', x: 'Seus documentos da empresa: holerite, folha de ponto, férias. Quando chegar um novo, aparece um número aqui e você recebe um aviso.' },
    { el: 'b-sino', t: '🔔 Avisos', x: 'Recados, medalhas, clientes para retornar e peças que chegaram aparecem aqui — e no celular, se você ativar as notificações.' },
  ];
  const fim = [
    { el: 'tab-mural', t: '💜 Mural', x: 'Conquistas, moods e recados da equipe. Curta, comente e marque as colegas com @.' },
    { el: 'tab-apr', t: '📚 Aprender', x: 'Dicas de venda passo a passo e o quiz para treinar (e ganhar medalha!).' },
    { el: 'b-ajuda', t: '❓ Ajuda', x: 'Quer ver este tour de novo? É só tocar aqui. Bom trabalho! 💪' },
  ];
  if (!chefe()) return comum1.concat([
    { el: 'tab-dia', aba: 'dia', t: '☀️ Meu dia', x: 'Comece o dia por aqui: seu mood, um recado para a equipe, a sua meta de hoje e as clientes para chamar no WhatsApp.' },
    { el: 'cart', aba: 'dia', t: '📞 Minhas clientes', x: 'Clientes para retornar, peças que ela pediu para avisar quando chegar e a busca pela ficha da cliente.' },
    { el: 'tab-fila', aba: 'fila', t: '👥 Fila da vez', x: 'Chegou na loja? Entre na fila. Quando for a sua vez o celular avisa: toque em Atender e, no fim, diga se vendeu. Não vendeu? Conte o motivo — isso ajuda a loja a vender mais.' },
    { el: 'tab-meta', aba: 'meta', t: '🎯 Metas', x: 'Os seus resultados em cards: meta do mês, conversão na fila, ticket e peças por venda. Toque num card para ver o detalhe.' },
    { el: 'm-med-box', aba: 'meta', t: '🏅 Medalhas e prêmios', x: 'Bata a meta, converta bem e cuide das clientes para ganhar medalhas. Elas destravam prêmios como vale cinema e cabeleireiro!' },
  ], fim);
  const ger = S.cargo !== 'ADMIN';
  return comum1.concat([
    { el: 'pend', aba: 'ini', t: '📌 Pendências', x: 'O que precisa da sua atenção hoje: vendas para importar, trocas de folga, feriados, escala, metas. Some sozinho quando você resolve.' },
    { el: 'mt-res', aba: 'ini', t: '📊 Meus resultados', x: (ger ? 'Os resultados da sua loja' : 'Os resultados de todas as lojas') + ' em cards: meta com previsão de fechamento, ritmo de hoje, fila, motivos de perda, equipe e a conferência com o USE. Toque em qualquer card para detalhar.' },
  ], ger ? [{ el: 'tab-fila', aba: 'fila', t: '👥 Fila da vez', x: 'Acompanhe a fila ao vivo. Você pode mudar a ordem (com motivo) e incluir quem está de folga.' }] : [{ el: 'tab-fila', aba: 'fila', t: '👀 Filas das lojas', x: 'Supervisione a fila de todas as lojas ao vivo: quantas estão na fila, atendendo e em pausa. Toque numa loja para ver a fila completa dela.' }], [
    { el: 'tab-gest', aba: 'gest', t: '🛠️ Gestão', x: 'Importe as vendas do USE, cadastre metas, escala e checklist, cuide da equipe e dos planos individuais' + (ger ? '.' : ' e defina os prêmios.') },
    { el: 'tab-rel', aba: 'rel', t: '📈 Relatórios', x: 'Conversão, motivos de perda, horários de pico, retornos e avaliações das clientes.' },
  ], fim);
}
function iniciarTour(lista) { if (S && S.cargo === 'AUXILIAR') { toast('Use a fila: toque em Entrar na fila e, quando chegar a sua vez, atenda a cliente.'); return; }
  if (!S) return; fechar(); const ant = $('tour'); if (ant) ant.remove();
  if (!Array.isArray(lista) && novoNav_()) { try { mudarAba(casaAba_()); desenharAgora(); } catch (e) {} }
  const cel = window.matchMedia('(max-width:1099px)').matches, casa = casaAba_();
  const mapa = (p) => { if (!cel || typeof p.el !== 'string') return p; const m = p.el.match(/^tab-(\w+)$/); if (m) return m[1] === casa ? Object.assign({}, p, { el: 'bnav', aba: casa }) : Object.assign({}, p, { el: 'mt-' + m[1], aba: casa }); if (p.el === 'b-rh') return Object.assign({}, p, { el: 'mt-rh', aba: casa }); if (p.el === 'b-ajuda') return Object.assign({}, p, { el: 'mt-aj', aba: casa, x: 'Quer ver este tour de novo, o guia ou trocar a senha? É neste botão. Bom trabalho! 💪' }); return p; };
  let base = Array.isArray(lista) ? lista : novoNav_() ? passosTour() : passosTour().map(mapa);
  if (S.cargo === 'ESTOQUISTA') base = base.filter((p) => ['fila', 'meta'].indexOf(p.aba) < 0 && !/^(tab|mt)-(fila|meta)$/.test(String(p.el)));
  const vis = (p) => { const e = typeof p.el === 'function' ? p.el() : $(p.el); return !!e && (Array.isArray(lista) ? e.offsetParent !== null : true); };
  const passos = base.filter(vis); let i = 0;
  if (!passos.length) { toast('Nada para mostrar nesta tela agora.'); return; }
  const w = el('div'); w.id = 'tour'; const hole = el('div', 'hole'), tip = el('div', 'tip'); w.append(hole, tip); document.body.append(w);
  const alvo = (p) => { const e = typeof p.el === 'function' ? p.el() : $(p.el); return e && e.offsetParent !== null && e.getBoundingClientRect().height > 0 ? e : null; };
  const fim = () => { w.remove(); if (!Array.isArray(lista)) { try { localStorage.setItem('amorata_tour_' + S.usuario, '1'); } catch (e) {} try { mudarAba(casaAba_()); } catch (e) {} } };
  const ir = (dir) => {
    i += dir; if (i < 0) i = 0; if (i >= passos.length) { fim(); return; }
    const p = passos[i]; if (p.aba) { try { mudarAba(p.aba); } catch (e) {} }
    setTimeout(() => {
      const e = alvo(p); if (!e) { ir(dir || 1); return; }
      e.scrollIntoView({ block: 'center', behavior: 'instant' });
      setTimeout(() => {
        const r = e.getBoundingClientRect(), pad = 6, H = window.innerHeight;
        const top = Math.max(4, r.top - pad), alt = Math.min(r.height + pad * 2, H * 0.55);
        hole.style.cssText = 'left:' + Math.max(4, r.left - pad) + 'px;top:' + top + 'px;width:' + Math.min(window.innerWidth - 8, r.width + pad * 2) + 'px;height:' + alt + 'px';
        tip.replaceChildren(el('h3', '', p.t), el('p', '', p.x));
        const nav = el('div', 'nav'); nav.append(el('span', '', (i + 1) + ' de ' + passos.length));
        const pu = el('button', 'btn sm', 'Sair'); pu.addEventListener('click', fim); nav.append(pu);
        if (i > 0) { const v = el('button', 'btn sm', 'Voltar'); v.addEventListener('click', () => ir(-1)); nav.append(v); }
        const n = el('button', 'btn sm pri', i < passos.length - 1 ? 'Próximo ›' : 'Começar 💪'); n.addEventListener('click', () => ir(1)); nav.append(n);
        tip.append(nav);
        if (top + alt + 200 < H) { tip.style.top = (top + alt + 12) + 'px'; tip.style.bottom = 'auto'; } else { tip.style.top = 'auto'; tip.style.bottom = (H - top + 12) + 'px'; }
      }, 120);
    }, p.aba ? 350 : 0);
  };
  ir(0);
}
// ---------- "Como usar" de cada aba: ícone ❓ no topo da aba abre o tour só daquela tela ----------
function passosAba(a) {
  const ch = chefe(), adm = S && S.cargo === 'ADMIN';
  const P = {
    ini: [
      { el: 'pend', t: '📌 Pendências', x: 'O que precisa da sua atenção hoje: trocas de folga, feriados, checklist, tarefas, metas. Some sozinho quando você resolve.' },
      { el: 'mt-res', t: '📊 Meus resultados', x: 'Toque aqui para ver os cards da loja: meta, ritmo de hoje, fila, equipe e conferência com o USE.' },
      { el: 'i-filtro-box', t: '📅 Período e loja', x: 'Escolha o período (Hoje, Mês atual, Mês anterior, Ano ou datas) e a loja. Todos os números da tela seguem essa escolha.' },
      { el: 'i-cards', t: '📊 Cards do resultado', x: 'Meta com previsão de fechamento, ritmo de hoje, fila, equipe, conferência com o USE. Toque em um card para ver o detalhe.' },
      { el: 'i-prec-box', t: '🤝 Quem precisa de você', x: 'Quem está mais longe da meta, com uma conversa sugerida para hoje.' },
      { el: 'i-mot-box', t: '❓ Por que não vendemos', x: 'Os motivos de perda mais comuns na fila. Use para orientar a equipe.' },
    ],
    dia: [
      { el: 'eu-meta', t: '🎯 Sua meta de hoje', x: 'Quanto você precisa vender hoje. Dias de mais movimento (sábado, Black) têm objetivo maior.' },
      { el: 'ck', t: '📋 Tarefas de hoje', x: 'As tarefas da loja para hoje. As suas aparecem em destaque: toque para marcar como feita.' },
      { el: 'cart', t: '📞 Minhas clientes', x: 'Clientes para retornar hoje, peças que elas pediram e a busca pela ficha da cliente. Toque para chamar no WhatsApp.' },
      { el: 'me', t: '🗓️ Minha escala', x: 'Seus dias de trabalho e folga. Precisa trocar? Peça por aqui.' },
      { el: 'dia-fila', t: '👉 Ir para a fila', x: 'Chegou na loja? Toque aqui para entrar na fila da vez.' },
    ],
    fila: [
      { el: 'rede-fila', t: '👀 Filas das lojas', x: 'Você vê a fila de todas as lojas ao vivo.' },
      { el: 'vez-hero', t: '🔔 Próxima da vez', x: 'Quem atende a próxima cliente. Quando for a sua vez, o celular avisa.' },
      { el: 'eu', t: '🙋 Você', x: 'Seu estado agora: na fila, atendendo ou em pausa. Atendeu? No fim, diga se vendeu — não vendeu, conte o motivo.' },
      { el: 'l-fila', t: '👥 Na fila', x: 'A ordem da vez.' + (ch ? ' A gerente pode mudar a ordem (com motivo) e incluir quem está de folga.' : '') },
      { el: 'l-at', t: '🛍️ Em atendimento', x: 'Quem está com cliente agora e há quanto tempo.' },
      { el: 'l-fora', t: '☕ Fora da fila', x: 'Quem está em pausa (almoço, banheiro…) ou ainda não entrou.' },
      { el: 'tb-rank', t: '🏆 Hoje na fila', x: 'Atendimentos e vendas do dia de cada uma.' },
    ],
    meta: [
      { el: 'm-filtro-box', t: '📅 Período', x: 'Escolha Hoje, o mês ou outro período.' },
      { el: 'm-eu', t: '🎯 Seus resultados', x: 'Meta do mês, objetivo de hoje, ticket, peças por venda e conversão na fila. Toque num card para ver o detalhe.' },
      { el: 'm-des-box', t: '🔥 Desafios', x: 'Desafios da semana (ex.: vender 10 vestidos de linho). Marque cada venda e acompanhe o ranking.' },
      { el: 'm-pre-box', t: '🎁 Prêmios', x: 'O que dá para ganhar e quanto falta para cada prêmio.' },
      { el: 'm-med-box', t: '🏅 Medalhas', x: 'Medalhas que você já ganhou e o caminho para as próximas.' },
      { el: 'm-equipe-box', t: '👥 Equipe', x: 'Como cada consultora está em relação à meta.' },
    ],
    mural: [
      { el: 'st-strip', t: '⭕ Status', x: 'Fotos, áudios, vídeos e textos que somem em 24 h. Toque na sua foto para postar; toque na de uma colega para ver.' },
      { el: () => $('sg-mural').parentElement, t: '🗂️ Abas do mural', x: 'Mural da equipe, recados (conversa direta), comunicados da gerência e conquistas.' },
      { el: 'mu-comp', t: '✍️ Publicar', x: 'Escolha o tipo, escreva, coloque uma foto e marque colegas com @.' },
      { el: 'mu-lista', t: '💜 Publicações', x: 'Reaja com emoji, comente, e use ⋯ para editar ou apagar o que é seu.' },
    ],
    apr: [
      { el: 'tr-box', t: '📚 Trilha de vendas', x: 'Módulos curtos: abordagem, sondagem, demonstração, objeções, fechamento e pós-venda. Conclua todos para ganhar medalha.' },
      { el: 'a-quiz', t: '🧠 Quiz', x: 'Teste o que aprendeu e ganhe medalha.' },
      { el: 'a-lista', t: '💡 Dicas', x: 'Dicas da gerência e do time, por assunto.' },
    ],
    gest: [
      { el: 'g-loja', t: '🏬 Loja', x: 'Escolha a loja que você quer gerenciar.' },
      { el: () => $('sg-imp').parentElement, t: '🗂️ Abas da gestão', x: 'Vendas e fechamento, Escala, Tarefas, Metas, Equipe, Banco de horas, Planos' + (adm ? ', Prêmios e RH.' : '.') },
      { el: 'gt-card', t: '📥 Importar vendas', x: 'Suba o relatório do USE (um dia, todas as lojas). O app separa cada vendedora na loja certa.' },
      { el: 'fc-loja', t: '📊 Fechamento e objetivo', x: 'Gere a imagem do fechamento do dia ou do objetivo de hoje e envie no grupo com um toque.' },
      { el: 'gd-card', t: '📅 Divisão da meta', x: 'Como a meta do mês se divide nos dias (sábado, Black…).' },
      { el: 'gt-lista', t: '📋 Tarefas', x: 'Crie tarefas com responsável e dia: só um dia, toda semana ou todo dia.' },
    ],
    prod: [
      { el: 'p-kpis', t: '📦 Produtos', x: 'Peças vendidas, estoque e cobertura da loja.' },
      { el: 'p-top', t: '🔥 Mais vendidos', x: 'O que mais saiu e quanto ainda tem. Faltando tamanho? Aparece aqui.' },
      { el: 'p-ac', t: '⚠️ Acabando', x: 'Produtos com poucos dias de estoque: hora de repor.' },
      { el: 'p-par', t: '🐢 Parados', x: 'Peças sem venda: pense em vitrine, combinação ou promoção.' },
    ],
    rel: [
      { el: () => $('f-per').parentElement, t: '📅 Período e loja', x: 'Escolha o período e a loja do relatório.' },
      { el: 'r-cmp', t: '📈 Resumo', x: 'Atendimentos, vendas, conversão, tempo e comparação com o período anterior.' },
      { el: 'r-vend', t: '👥 Por vendedora', x: 'Conversão e motivos de perda de cada uma.' },
      { el: 'r-rx-box', t: '🩻 Raio-x da equipe', x: 'Vendido, ticket, peças por venda e conversão de cada uma, comparados com a média.' },
      { el: 'r-av-box', t: '⭐ Avaliações', x: 'O que as clientes acharam do atendimento (QR code da loja).' },
    ],
  };
  return P[a] || [];
}
function botaoAjudaAba() {
  ['ini', 'dia', 'fila', 'meta', 'mural', 'apr', 'gest', 'prod', 'rel'].forEach((a) => {
    const v = $('v-' + a); if (!v || v.querySelector(':scope > .ajuda-aba')) return;
    return; // a ajuda de cada tela agora fica no botão de Ajuda ("Como usar esta tela") e no "?" dos cards
  });
}
// passo a passo de instalação (aparece no primeiro acesso, enquanto a senha for a padrão)
function passosInstalar() {
  const b = el('div', 'aviso-meta'); b.style.cssText = 'margin-bottom:12px;text-align:left';
  b.append(el('b', '', '📲 Antes de tudo: deixe o app no seu celular'));
  const passos = [];
  if (!HOSPEDADO) passos.push('Abra o app pelo endereço oficial: ' + URL_SITE);
  if (!instalado()) { passos.push('iPhone (Safari): toque em Compartilhar ⬆️ (embaixo da tela) › "Adicionar à Tela de Início" › Adicionar.'); passos.push('Android: depois de criar a senha, é só tocar em "Ativar notificações" e em "Instalar o app" — tudo aqui mesmo.'); }
  passos.push('Abra o Amorata Equipe pelo ícone na tela do celular.');
  passos.push('Toque em 🔔 "Ativar notificações" e permita: o celular avisa quando for a sua vez na fila, quando chegar a peça da sua cliente e muito mais.');
  const ol = el('ol'); ol.style.cssText = 'margin:6px 0 0;padding-left:18px'; passos.forEach((t) => ol.append(el('li', '', t))); b.append(ol);
  if (!HOSPEDADO) { const w = el('div'); w.style.marginTop = '10px'; const a = el('a', 'btn sm pri', 'Abrir o app oficial'); a.href = URL_SITE; a.target = '_blank'; w.append(a); b.append(w); }
  return b;
}
// ---------- Meu RH ----------
let RH = null, RH_SEL = '';
const RH_IC = { 'Holerite': '💵', 'Folha de ponto': '🕘', 'Banco de horas': '⏱️', 'Férias': '🏖️', 'Contrato': '📝', 'Atestado': '🩺', 'Documento pessoal': '🪪', 'Comunicado': '📢', 'Outro': '📄' };
function carregarRHBadge() { if (!S || S.cargo === 'ADMIN') return; google.script.run.withSuccessHandler((r) => { RH = r; const n = $('rh-n'); n.textContent = r.novos; n.classList.toggle('hide', !r.novos); desenharMenu(); }).withFailureHandler(() => {}).rhLista(S.token, ''); }
function abrirMeuRH() {
  const ant = $('rh'); if (ant) ant.remove();
  const w = el('div', 'tc'); w.id = 'rh'; const h = el('div', 'dhead'), x = el('button', '', '×'); h.append(el('h1', '', '📁 Meu RH'), x); const b = el('div', 'dbody'); w.append(h, b); document.body.append(w);
  x.addEventListener('click', () => w.remove());
  b.append(el('div', 'vazio', 'Carregando seus documentos…'));
  rodar('rhLista', [S.token, ''], (r) => { RH = r; desenharRH(b, r, false); carregarRHBadgeLocal(r); });
}
function carregarRHBadgeLocal(r) { const n = $('rh-n'); if (n) { n.textContent = r.novos; n.classList.toggle('hide', !r.novos); } }
function desenharRH(b, r, adm) {
  b.replaceChildren();
  if (!adm) {
    b.append(el('div', 'sub', 'Seus documentos da empresa: holerite, folha de ponto, férias e outros. Só você e a administração veem.')); b.firstChild.style.margin = '0 0 10px';
    const up = el('button', 'btn pri', '📎 Enviar documento (atestado…)'); up.style.cssText = 'width:100%;margin-bottom:12px'; up.addEventListener('click', () => enviarMeuRH(b, r, up)); b.append(up);
    b.append(cardMeusDados(b, r));
  }
  if (!r.docs.length) { b.append(el('div', 'vazio', adm ? 'Nenhum documento para esta pessoa ainda.' : 'Ainda não há documentos aqui. Quando a administração enviar, você recebe um aviso. 📄')); return; }
  const pend = r.docs.filter((d) => d.assinatura === 'pendente');
  if (pend.length && !adm) { const h0 = el('h2'); h0.append(el('span', '', '✍️ Para assinar'), el('span', '', String(pend.length))); b.append(h0); pend.forEach((d) => b.append(itemRH(d, r, b, adm))); }
  const grupos = {}; r.docs.forEach((d) => { (grupos[d.tipo] = grupos[d.tipo] || []).push(d); });
  r.tipos.concat(Object.keys(grupos).filter((t) => r.tipos.indexOf(t) < 0)).forEach((t) => {
    if (!grupos[t]) return; const h2 = el('h2'); h2.append(el('span', '', (RH_IC[t] || '📄') + ' ' + t), el('span', '', String(grupos[t].length))); b.append(h2);
    grupos[t].forEach((d) => { if (!adm && d.assinatura === 'pendente') return; b.append(itemRH(d, r, b, adm)); });
  });
}
function itemRH(d, r, b, adm) {
  const t = d.tipo, c = el('div', 'rh-doc'); c.append(el('div', 'ic', d.mime && d.mime.indexOf('image') === 0 ? '🖼️' : (RH_IC[t] || '📄')));
  const st = d.assinatura === 'pendente' ? ' · ✍️ aguardando assinatura' : /^assinado/.test(d.assinatura) ? ' · ✅ assinado' : '';
  const info = (d.porEla ? (adm ? 'Enviado por ela em ' : 'Você enviou em ') : 'Enviado em ') + d.quando.slice(0, 10) + st + (adm && !d.porEla && d.assinatura !== 'pendente' ? (d.visto ? ' · 👀 aberto em ' + d.visto : ' · ainda não abriu') : '');
  const tx = el('div', 'tx'); tx.append(el('b', '', (d.competencia ? d.competencia + ' · ' : '') + (d.titulo || d.tipo)), el('span', '', info)); c.append(tx);
  if (!adm && d.assinatura === 'pendente' && d.signUrl) {
    const as = el('button', 'btn pri sm', '✍️ Assinar'); as.style.color = '#fff'; as.addEventListener('click', (ev) => { ev.stopPropagation(); window.open(d.signUrl, '_blank', 'noopener'); toast('Depois de assinar, volte aqui: o documento assinado aparece no Meu RH em alguns minutos.'); }); c.append(as);
    c.addEventListener('click', () => window.open(d.signUrl, '_blank', 'noopener'));
  } else {
    if (!adm && !d.visto && !d.porEla) c.append(el('span', 'nv', 'novo'));
    if (d.temArquivo) c.addEventListener('click', () => abrirDocRH(d, () => { if (!adm && !d.visto) { d.visto = 'agora'; r.novos = Math.max(0, r.novos - 1); carregarRHBadgeLocal(r); desenharRH(b, r, adm); } }));
  }
  if (adm) { const ap = el('button', 'btn sm', 'Tirar do app'); ap.addEventListener('click', (ev) => { ev.stopPropagation(); escolher('Tirar este documento do app?', 'Ele some do Meu RH de ' + primeiroNome(nomeRH(r.usuario)) + '. O arquivo continua na pasta dela no Drive.', [['Tirar do app', 'bad', () => { fechar(); rodar('rhApagar', [S.token, d.id], desenharRHAdm); }]]); }); c.append(ap); }
  return c;
}
// dados para assinatura eletrônica (nome completo, CPF e e-mail)
function formDadosRH(d, salvar, cancelar) {
  const w = el('div'); const f = (lb, ph) => { const l = el('label', 'sub', lb); l.style.cssText = 'display:block;margin-top:8px'; const i = el('input'); i.placeholder = ph; i.style.cssText = 'width:100%;box-sizing:border-box;margin-top:3px'; l.append(i); w.append(l); return i; };
  const nm = f('Nome completo (como nos documentos)', 'Ex.: MARIA DA GLORIA BANDEIRA DA SILVA'), cp = f('CPF', '000.000.000-00'), em = f('E-mail (onde chega o código para assinar)', 'seuemail@gmail.com');
  cp.inputMode = 'numeric'; em.type = 'email'; em.autocomplete = 'email'; nm.value = d.nome || ''; cp.value = d.cpf ? d.cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4') : ''; em.value = d.email || '';
  cp.addEventListener('input', () => { const x = cp.value.replace(/\D/g, '').slice(0, 11); cp.value = x.replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})\.(\d{3})(\d)/, '$1.$2.$3').replace(/\.(\d{3})(\d{1,2})$/, '.$1-$2'); });
  const ok = el('button', 'btn pri', 'Salvar'); ok.style.marginTop = '10px'; ok.addEventListener('click', () => { ok.disabled = true; salvar(nm.value, cp.value, em.value, () => { ok.disabled = false; }); });
  w.append(ok); if (cancelar) { const c = el('button', 'btn sm', 'Cancelar'); c.style.marginLeft = '8px'; c.addEventListener('click', cancelar); w.append(c); }
  return w;
}
function cardMeusDados(b, r) {
  const d = r.meusDados || {}, ok = d.nome && d.cpf && d.email, c = el('div', 'card'); c.style.cssText = 'margin-bottom:12px;' + (ok ? '' : 'border:2px solid var(--accent)');
  if (ok) { c.append(el('b', '', '✍️ Dados para assinatura'), el('div', 'sub', d.nome + ' · CPF •••.•••.•' + d.cpf.slice(8, 9) + '-' + d.cpf.slice(9) + ' · ' + d.email)); const e = el('button', 'btn sm', 'Alterar'); e.style.marginTop = '6px'; e.addEventListener('click', () => { c.replaceChildren(el('b', '', '✍️ Dados para assinatura'), formDadosRH(d, salvarM, () => desenharRH(b, r, false))); }); c.append(e); return c; }
  function salvarM(nm, cp, em, fim) { rodar('rhSalvarMeusDados', [S.token, nm, cp, em], (r2) => { toast('Dados salvos ✅'); RH = r2; desenharRH(b, r2, false); }, fim); }
  c.append(el('b', '', '📝 Complete seus dados para assinar seus holerites'), el('div', 'sub', 'Seus holerites chegam aqui para você assinar. Na assinatura, a ZapSign manda um código para o seu e-mail e pede o seu CPF. Só você e a administração veem esses dados.'), formDadosRH(d, salvarM));
  return c;
}
function enviarMeuRH(b, r, up) {
  const o = el('div', 'card'); o.style.marginBottom = '12px'; o.append(el('b', '', '📎 Enviar documento'), el('div', 'sub', 'Vai direto para a administração. Pode ser foto do atestado.')); o.lastChild.style.margin = '2px 0 8px';
  up.replaceWith(o);
  const tp = el('select'); (r.tiposFunc || ['Atestado', 'Documento pessoal', 'Outro']).forEach((t) => tp.append(new Option((RH_IC[t] || '') + ' ' + t, t)));
  const ti = el('input'); ti.placeholder = 'Descrição (opcional) — ex.: atestado de 2 dias'; ti.maxLength = 80;
  const fi = el('input'); fi.type = 'file'; fi.accept = 'application/pdf,image/*'; fi.multiple = true;
  const ok = el('button', 'btn pri big', 'Enviar');
  [tp, ti, fi].forEach((x) => { x.style.cssText = 'width:100%;box-sizing:border-box;margin-bottom:8px'; });
  ok.addEventListener('click', async () => {
    if (!fi.files.length) { toast('Escolha o arquivo ou tire a foto.'); return; }
    const fs = [...fi.files]; if (fs.some((f) => f.size > 10 * 1024 * 1024)) { toast('Cada arquivo pode ter até 10 MB.'); return; }
    ok.disabled = true; ok.textContent = 'Enviando…';
    const lerArq = (f) => new Promise((res, rej) => { const rd = new FileReader(); rd.onload = () => res({ nome: f.name, dataUrl: rd.result }); rd.onerror = rej; rd.readAsDataURL(f); });
    try { const arqs = await Promise.all(fs.map(lerArq)); rodar('rhEnviarMeu', [S.token, tp.value, ti.value, arqs], (r2) => { toast('Enviado para a administração ✅'); RH = r2; desenharRH(b, r2, false); }, () => { ok.disabled = false; ok.textContent = 'Enviar'; }); }
    catch (e) { toast('Não consegui ler o arquivo.'); ok.disabled = false; ok.textContent = 'Enviar'; }
  });
  const cc = el('button', 'btn sm', 'Cancelar'); cc.style.cssText = 'display:block;margin:8px auto 0;border:0;background:none;color:var(--muted)'; cc.addEventListener('click', () => o.replaceWith(up));
  o.append(tp, ti, fi, ok, cc);
}
let PDFJS = null;
function carregarPdfJs() {
  if (PDFJS) return PDFJS;
  PDFJS = new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js'; sc.onload = () => { try { window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'; res(window.pdfjsLib); } catch (e) { rej(e); } }; sc.onerror = () => { PDFJS = null; rej(new Error('sem internet')); }; document.head.append(sc); });
  return PDFJS;
}
function abrirDocRH(d, aoAbrir) {
  const ant = $('rhv'); if (ant) ant.remove();
  const v = el('div'); v.id = 'rhv'; const bar = el('div', 'bar'), fx = el('button', '', '✕ Fechar'), sv = el('button', '', '⬇️ Salvar'); bar.append(fx, el('span', '', (d.competencia ? d.competencia + ' · ' : '') + (d.titulo || d.tipo)), sv);
  const pg = el('div', 'pg'); pg.append(el('div', 'vazio', 'Abrindo…')); pg.firstChild.style.color = '#fff'; v.append(bar, pg); document.body.append(v);
  let url = null, arq = null; fx.addEventListener('click', () => { v.remove(); if (url) URL.revokeObjectURL(url); }); sv.disabled = true;
  rodar('rhAbrir', [S.token, d.id], async (f) => {
    if (aoAbrir) aoAbrir();
    const bin = atob(f.b64), by = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) by[i] = bin.charCodeAt(i);
    arq = new File([by], f.nome || 'documento', { type: f.mime }); url = URL.createObjectURL(arq); sv.disabled = false;
    sv.onclick = async () => { try { if (navigator.canShare && navigator.canShare({ files: [arq] })) { await navigator.share({ files: [arq], title: f.nome }); return; } } catch (e) { if (e && e.name === 'AbortError') return; } const a = document.createElement('a'); a.href = url; a.download = f.nome || 'documento'; document.body.append(a); a.click(); a.remove(); };
    pg.replaceChildren();
    if (/^image\//.test(f.mime)) { const im = el('img'); im.src = url; pg.append(im); return; }
    try {
      const lib = await carregarPdfJs(), doc = await lib.getDocument({ data: by.slice() }).promise, larg = Math.min(pg.clientWidth - 20, 900);
      for (let n = 1; n <= doc.numPages; n++) { const p = await doc.getPage(n), vp0 = p.getViewport({ scale: 1 }), esc = (larg / vp0.width) * (window.devicePixelRatio || 1), vp = p.getViewport({ scale: esc }); const cv = el('canvas'); cv.width = vp.width; cv.height = vp.height; pg.append(cv); await p.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise; }
    } catch (e) { pg.replaceChildren(el('div', 'vazio', 'Não deu para mostrar o PDF aqui. Toque em ⬇️ Salvar para abrir no celular.')); pg.firstChild.style.color = '#fff'; }
  }, () => v.remove());
}
// --- ADMIN: enviar documentos (Gestão › RH) ---
const nomeRH = (u) => { const p = RH && RH.pessoas && RH.pessoas.find((x) => x.usuario === u); return p ? p.nome : u; };
function desenharRHAdm(r) {
  RH = r; const g = $('g-rh'); g.replaceChildren();
  { const c0 = el('div', 'card ct-card'); c0.style.marginTop = '12px'; c0.append(el('b', '', '✍️ Contrato para assinar (ZapSign com selfie)'), el('div', 'sub', 'Sobe o PDF, escolhe quem assina e o app posiciona as assinaturas nos campos do documento. Cada pessoa recebe o link por e-mail; quem já usa o app também vê no Meu RH.')); const b0 = el('button', 'btn pri', 'Montar envio'); b0.addEventListener('click', () => abrirContrato(r)); c0.append(b0); g.append(c0); }
  const card = el('div', 'card'); card.style.marginTop = '12px'; card.append(el('b', '', '📁 Enviar documento para o Meu RH'));
  const pes = el('select'); pes.append(new Option('Escolha a funcionária…', '')); let lj = null, og = null;
  (r.pessoas || []).forEach((p) => { if (p.loja !== lj) { lj = p.loja; og = document.createElement('optgroup'); og.label = lj || 'Sem loja'; pes.append(og); } og.append(new Option(p.nome + (p.pasta ? '' : ' (sem pasta)'), p.usuario)); });
  pes.value = RH_SEL || ''; pes.addEventListener('change', () => { RH_SEL = pes.value; rodar('rhLista', [S.token, RH_SEL], desenharRHAdm); });
  const tp = el('select'); r.tipos.forEach((t) => tp.append(new Option((RH_IC[t] || '') + ' ' + t, t)));
  const mes = el('input'); mes.type = 'month'; const d0 = new Date(); d0.setDate(1); d0.setMonth(d0.getMonth() - 1); mes.value = d0.toISOString().slice(0, 7);
  const ti = el('input'); ti.placeholder = 'Descrição (opcional) — ex.: 13º salário'; ti.maxLength = 80;
  const fi = el('input'); fi.type = 'file'; fi.accept = 'application/pdf,image/*'; fi.multiple = true;
  const env = el('button', 'btn pri', 'Enviar');
  const lin = (rot, c) => { const w = el('label', 'campo'); w.style.cssText = 'display:block;margin-top:8px'; const s2 = el('div', 'sub', rot); s2.style.marginBottom = '3px'; w.append(s2, c); c.style.width = '100%'; c.style.boxSizing = 'border-box'; return w; };
  card.append(lin('Funcionária', pes));
  if (RH_SEL) { // pasta do Drive da funcionária
    const pb = el('div', 'sub'); pb.style.cssText = 'margin-top:6px;padding:8px 10px;border-radius:10px;background:' + (r.pasta ? 'var(--accentbg)' : '#fff4ec');
    pb.append(document.createTextNode(r.pasta ? '📂 Pasta no Drive: ' + r.pasta.nome + ' ' : '⚠️ Esta funcionária ainda não tem pasta do Drive vinculada. '));
    const tr = el('a', '', r.pasta ? 'trocar' : 'vincular pasta'); tr.href = '#'; tr.addEventListener('click', async (ev) => { ev.preventDefault(); const lk = await pergunta_('Cole o link da pasta dela no Google Drive:'); if (lk) rodar('rhVincularPasta', [S.token, RH_SEL, lk], (r2) => { toast('Pasta vinculada 📂'); desenharRHAdm(r2); }); }); pb.append(tr); card.append(pb);
  }
  card.append(lin('Tipo', tp), lin('Mês de referência', mes), lin('Descrição', ti), lin('Arquivo (PDF ou foto, até 10 MB — pode escolher vários)', fi));
  env.style.marginTop = '10px'; card.append(env, el('div', 'sub', 'O arquivo vai para a pasta dela no Drive (na subpasta do tipo, ex.: HOLERITE, PONTO). Ela recebe um aviso no celular e vê em 📁 Meu RH. Você acompanha aqui quando ela abriu.'));
  card.lastChild.style.marginTop = '6px';
  env.addEventListener('click', async () => {
    if (!pes.value) { toast('Escolha a funcionária.'); return; } if (!fi.files.length) { toast('Escolha o arquivo.'); return; }
    const fs = [...fi.files]; if (fs.some((f) => f.size > 10 * 1024 * 1024)) { toast('Cada arquivo pode ter até 10 MB.'); return; }
    env.disabled = true; env.textContent = 'Enviando…';
    const lerArq = (f) => new Promise((res, rej) => { const rd = new FileReader(); rd.onload = () => res({ nome: f.name, dataUrl: rd.result }); rd.onerror = rej; rd.readAsDataURL(f); });
    try { const arqs = await Promise.all(fs.map(lerArq)); rodar('rhEnviar', [S.token, pes.value, tp.value, ti.value, mes.value, arqs], (r2) => { toast('Documento enviado 📄'); desenharRHAdm(r2); }, () => { env.disabled = false; env.textContent = 'Enviar'; }); }
    catch (e) { toast('Não consegui ler o arquivo.'); env.disabled = false; env.textContent = 'Enviar'; }
  });
  g.append(card);
  g.append(cardHolerites(r));
  // ZapSign: uma conta por loja
  if (r.zs) {
    const zc = el('details', 'card dob'); zc.style.marginTop = '12px'; const sm = el('summary'); sm.append(el('b', '', '✍️ ZapSign — documentos para assinar'), el('span', 'sub', ' · ' + r.zs.filter((z) => z.ok).length + ' de ' + r.zs.length + ' lojas conectadas')); zc.append(sm);
    zc.append(el('div', 'sub', 'Cole o token da API da ZapSign de cada loja (ZapSign › Configurações › Integrações › API ZapSign). O app busca os documentos enviados para assinatura (na hora, com o aviso automático abaixo; sem ele, a cada 30 minutos): eles aparecem no Meu RH da funcionária com o botão ✍️ Assinar e, depois de assinados, o PDF assinado vai para a pasta dela no Drive.'));
    zc.lastChild.style.margin = '8px 0';
    r.zs.forEach((z) => {
      const ln = el('div'); ln.style.cssText = 'display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:8px 0;padding-top:8px;border-top:1px solid var(--line)';
      const nm = el('div'); nm.style.cssText = 'flex:1 1 140px'; nm.append(el('b', '', z.loja), el('div', 'sub', z.ok ? '🟢 conectada' + (z.ult ? ' · última busca ' + z.ult : '') : '⚪ não conectada'));
      const inp = el('input'); inp.type = 'password'; inp.autocomplete = 'off'; inp.placeholder = z.ok ? 'trocar token…' : 'token da API'; inp.style.cssText = 'flex:1 1 160px';
      const sv = el('button', 'btn sm pri', z.ok ? 'Trocar' : 'Conectar'); sv.addEventListener('click', () => { if (!inp.value.trim()) { toast('Cole o token.'); return; } sv.disabled = true; rodar('zsSalvarToken', [S.token, z.loja, inp.value.trim()], (r2) => { toast('ZapSign conectada: ' + z.loja + ' ✅'); desenharRHAdm(r2); }, () => { sv.disabled = false; }); });
      ln.append(nm, inp, sv);
      if (z.ok) { const dc = el('button', 'btn sm', 'Desconectar'); dc.addEventListener('click', () => escolher('Desconectar a ZapSign de ' + z.loja + '?', 'O app para de buscar os documentos desta loja.', [['Desconectar', 'bad', () => { fechar(); rodar('zsSalvarToken', [S.token, z.loja, ''], desenharRHAdm); }]])); ln.append(dc); }
      zc.append(ln);
    });
    if (r.zs.some((z) => z.ok)) { const sy = el('button', 'btn sm', '🔄 Buscar agora'); sy.addEventListener('click', () => { sy.disabled = true; rodar('zsSincronizarAgora', [S.token], (r2) => { toast(r2.sinc ? 'ZapSign: ' + r2.sinc : 'Busca feita'); desenharRHAdm(r2); }, () => { sy.disabled = false; }); }); zc.append(sy); }
    if (r.zs.some((z) => z.ok)) {
      const wh = el('div'); wh.style.cssText = 'margin-top:12px;padding-top:10px;border-top:1px solid var(--line)';
      wh.append(el('b', '', '⚡ Aviso automático (webhook)'), el('div', 'sub', 'Com o aviso ligado, a ZapSign avisa o app na hora em que alguém assina, e o app não precisa ficar perguntando. Copie o endereço e cole na ZapSign: Configurações › Integrações › Webhooks › adicionar (método POST, marque os eventos de documento assinado). Faça isso em cada conta ZapSign conectada.'));
      const bw = el('button', 'btn sm', '🔗 Mostrar endereço do aviso'); wh.append(bw);
      bw.addEventListener('click', () => { bw.disabled = true; rodar('zsWebhookUrl', [S.token], (w) => {
        bw.remove(); const ip = el('input'); ip.readOnly = true; ip.value = w.url; ip.style.cssText = 'width:100%;margin:8px 0 6px;font-size:12px';
        const cp = el('button', 'btn sm pri', '📋 Copiar endereço'); cp.addEventListener('click', () => { ip.select(); try { navigator.clipboard.writeText(w.url).then(() => toast('Endereço copiado ✅'), () => { document.execCommand('copy'); toast('Endereço copiado ✅'); }); } catch (e) { document.execCommand('copy'); toast('Endereço copiado ✅'); } });
        wh.append(ip, cp, el('div', 'sub', w.ult ? '🟢 último aviso recebido: ' + w.ult : '⚪ nenhum aviso recebido ainda: depois de colar na ZapSign, o primeiro documento assinado já aparece aqui.'));
      }, () => { bw.disabled = false; }); });
      zc.append(wh);
    }
    g.append(zc);
  }
  if (RH_SEL) { const lb = el('div'); lb.style.marginTop = '14px'; g.append(lb); desenharRH(lb, r, true); const h = el('h2'); h.append(el('span', '', 'Documentos de ' + primeiroNome(nomeRH(RH_SEL))), el('span', '', String(r.docs.length))); lb.prepend(h); }
}
// ---------- ADMIN: holerites do mês (um PDF por loja) → separa por funcionária → ZapSign → Meu RH ----------
let PDFLIB = null;
function carregarPdfLib() { if (PDFLIB) return PDFLIB; PDFLIB = new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js'; sc.onload = () => res(window.PDFLib); sc.onerror = () => { PDFLIB = null; rej(new Error('Não consegui carregar o leitor de PDF. Verifique a internet.')); }; document.head.append(sc); }); return PDFLIB; }
const semAcC = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
function cardHolerites(r) {
  const c = el('details', 'card dob'); c.style.marginTop = '12px'; c.open = true; const sm = el('summary'); sm.append(el('b', '', '🧾 Holerites e folhas de ponto do mês para assinar')); c.append(sm);
  const pes = r.pessoas || [], semDados = pes.filter((p) => !(p.nomeCompleto && p.email));
  c.append(el('div', 'sub', 'Suba o PDF de holerites de cada loja. O app separa a página de cada funcionária (pelo CPF ou pelo nome completo), cria o documento na ZapSign da loja e coloca no Meu RH dela para assinar — com código por e-mail e CPF. Depois de assinado, o PDF vai para a pasta dela no Drive.'));
  c.lastChild.style.margin = '8px 0';
  // dados das funcionárias
  const dd = el('details'); dd.style.margin = '6px 0 10px'; const ds = el('summary'); ds.append(el('span', '', '👥 Dados para assinatura: ' + (pes.length - semDados.length) + ' de ' + pes.length + ' completos')); dd.append(ds);
  pes.forEach((p) => { const ln = el('div', 'pess eq'), x = el('div'); x.append(el('b', '', p.nome + ' · ' + (p.loja || '')), el('span', '', p.nomeCompleto && p.email ? '✅ ' + p.nomeCompleto + ' · ' + p.email + (p.cpf ? '' : ' · CPF ela digita na assinatura') : '⚠️ falta ' + [!p.nomeCompleto && 'nome completo', !p.email && 'e-mail'].filter(Boolean).join(' e ')));
    const e = el('button', 'btn sm', 'Editar'); e.addEventListener('click', () => abrirDet('Dados de ' + primeiroNome(p.nome), (b) => b.append(formDadosRH({ nome: p.nomeCompleto, cpf: p.cpf, email: p.email }, (nm, cp, em, fim) => rodar('rhSalvarDados', [S.token, p.usuario, nm, cp, em], (r2) => { toast('Dados salvos ✅'); const d0 = $('det'); if (d0) d0.querySelector('.dhead button').click(); desenharRHAdm(r2); }, fim))))); const ops = el('div', 'ops'); ops.append(e); ln.append(x, ops); dd.append(ln); });
  if (semDados.length) { const zb = el('button', 'btn sm pri', '⬇️ Puxar os dados da ZapSign'); zb.style.cssText = 'margin:8px 8px 0 0'; zb.addEventListener('click', () => { zb.disabled = true; zb.textContent = 'Buscando na ZapSign… (pode levar 1 a 3 minutos)'; rodar('rhImportarZapSign', [S.token], (r2) => { const im = r2.importado || {}; toast('ZapSign: ' + im.atualizadas + ' cadastro(s) completados'); desenharRHAdm(r2); if (im.faltam && im.faltam.length) setTimeout(() => toast('Ainda faltam dados de: ' + im.faltam.join(', ')), 3800); }, () => { zb.disabled = false; zb.textContent = '⬇️ Puxar os dados da ZapSign'; }); }); dd.append(zb); }
  if (semDados.length) { const lb = el('button', 'btn sm', '📣 Pedir para as ' + semDados.length + ' completarem no Meu RH'); lb.style.marginTop = '8px'; lb.addEventListener('click', () => { lb.disabled = true; rodar('rhLembrarDados', [S.token], (x) => { lb.textContent = '✓ Aviso enviado para ' + x.enviados; }, () => { lb.disabled = false; }); }); dd.append(lb); }
  c.append(dd);
  const mes = el('input'); mes.type = 'month'; const d0 = new Date(); d0.setDate(1); d0.setMonth(d0.getMonth() - 1); mes.value = d0.toISOString().slice(0, 7); mes.style.cssText = 'width:100%;box-sizing:border-box;margin-top:6px;max-width:420px;display:block';
  const fi = el('input'); fi.type = 'file'; fi.accept = 'application/pdf'; fi.multiple = true; fi.style.cssText = 'width:100%;box-sizing:border-box;margin-top:6px;max-width:520px;display:block';
  const prev = el('div'); prev.style.marginTop = '8px';
  fi.addEventListener('change', () => { const fs = [...fi.files]; if (fs.length) lerHolerites(fs, mes, prev, pes); });
  const acp = el('button', 'btn sm', '📊 Quem já viu e quem assinou'); acp.style.margin = '4px 0 6px'; acp.addEventListener('click', () => abrirAcompanhamento(mes.value)); c.append(acp);
  c.append(el('div', 'sub', 'Mês dos documentos'), mes, el('div', 'sub', 'Escolha TODOS os PDFs de uma vez: holerites das lojas, folhas de ponto, bancos de horas (pode ser um PDF por pessoa). O app descobre o tipo de cada arquivo e a dona de cada página, e junta tudo de cada funcionária num documento só — uma assinatura e um crédito na ZapSign.'), fi, prev);
  [...c.querySelectorAll(':scope > .sub')].slice(1).forEach((x) => { x.style.marginTop = '8px'; });
  return c;
}
const LOJAS_APP = ['Cerâmica', 'Via Verde', 'Cruzeiro do Sul', 'Via Norte', 'Sumaúma'];
// tipo do arquivo pelo nome ou pelo texto da 1ª página
function tipoArqRH(nome, tx) { const t = semAcC(nome) + ' ' + semAcC(tx).slice(0, 600); return /BANCO DE HORAS/.test(t) ? 'Banco de horas' : /PONTO|ESPELHO|JORNADA|MARCAC/.test(t) ? 'Folha de ponto' : /FERIAS/.test(t) ? 'Férias' : /HOLERI|CONTRACHEQUE|RECIBO DE PAGAMENTO|DEMONSTRATIVO DE PAGAMENTO|FOLHA DE PAGAMENTO|RECIBO/.test(t) ? 'Holerite' : 'Outro'; }
function abrirAcompanhamento(mes) {
  abrirDet('Assinaturas ' + mes.slice(5, 7) + '/' + mes.slice(0, 4), (b) => {
    const mi = el('input'); mi.type = 'month'; mi.value = mes; mi.style.maxWidth = '220px'; const box = el('div'); b.append(mi, box);
    const carregar = () => { box.replaceChildren(el('div', 'vazio', 'Consultando a ZapSign…')); rodar('rhAcompanhamento', [S.token, mi.value], (r) => {
      box.replaceChildren(); if (!r.total) { box.append(el('div', 'vazio', 'Nenhum documento para assinar enviado neste mês.')); return; }
      const k = el('div', 'dash'); [['✅ Assinaram', r.assinados], ['👀 Viram, falta assinar', r.viram], ['⏳ Ainda não abriram', r.total - r.assinados - r.viram]].forEach(([t, n]) => { const d = el('div', 'dc'); d.append(el('div', 'sm', t), el('div', 'big', String(n))); k.append(d); }); box.append(k);
      r.lista.forEach((x) => { const d = el('div', 'pess eq'), i = el('div'); i.append(el('b', '', x.nome + (x.loja ? ' · ' + x.loja : '')), el('span', '', x.titulo + ' · enviado ' + x.enviado.slice(0, 5) + ' · ' + (x.assinado ? '✅ assinou' + (x.assinouEm ? ' em ' + x.assinouEm : '') : x.visualizou ? '👀 viu' + (x.viuEm ? ' em ' + x.viuEm : '') + (x.vezes > 1 ? ' (' + x.vezes + 'x)' : '') + ' · falta assinar' : '⏳ ainda não abriu'))); d.append(i); box.append(d); });
      const pend = r.lista.filter((x) => !x.assinado).length;
      if (pend) { const lb = el('button', 'btn pri', '📣 Lembrar as ' + pend + ' que faltam'); lb.style.marginTop = '10px'; lb.addEventListener('click', () => { lb.disabled = true; rodar('rhLembrarAssinar', [S.token, mi.value], (x) => { lb.textContent = '✓ Lembrete enviado para ' + x.enviados; }, () => { lb.disabled = false; }); }); box.append(lb); }
      box.append(el('div', 'nota', '"Viu" vem da própria ZapSign (abriu o documento para assinar) ou do app. Quem já assinou entra na pasta dela no Drive automaticamente.'));
    }); };
    mi.addEventListener('change', carregar); carregar();
  });
}
async function lerHolerites(files, mesInp, prev, pes) {
  prev.replaceChildren(el('div', 'sub', 'Lendo ' + files.length + ' PDF(s)…'));
  try {
    const lib = await carregarPdfJs(), MES = ['JANEIRO', 'FEVEREIRO', 'MARCO', 'ABRIL', 'MAIO', 'JUNHO', 'JULHO', 'AGOSTO', 'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO'];
    const todos = pes, daLoja = [];
    const quemPag = (tx) => { const cpfs = (tx.match(/\d{3}\.?\d{3}\.?\d{3}-?\d{2}/g) || []).map((x) => x.replace(/\D/g, ''));
      const p = todos.find((q) => q.cpf && cpfs.indexOf(q.cpf) >= 0); if (p) return [p, 'CPF'];
      const T = ' ' + semAcC(tx) + ' '; const cand = (daLoja.length ? daLoja : todos).filter((q) => { const n = semAcC(q.nomeCompleto || q.pasta || ''); return n.split(' ').length >= 2 && T.indexOf(' ' + n + ' ') >= 0; });
      return cand.length === 1 ? [cand[0], 'nome'] : [null, '']; };
    const docs = [], linhas = []; let mesAchado = false;
    const fs = [];
    for (let a = 0; a < files.length; a++) {
      prev.replaceChildren(el('div', 'sub', 'Lendo ' + (a + 1) + ' de ' + files.length + ': ' + files[a].name + '…'));
      const by = new Uint8Array(await files[a].arrayBuffer()), doc = await lib.getDocument({ data: by.slice() }).promise, pags = [];
      for (let n = 1; n <= doc.numPages; n++) { const pg = await doc.getPage(n), tc = await pg.getTextContent(); pags.push(tc.items.map((i) => i.str).join(' ')); }
      fs.push({ tipo: tipoArqRH(files[a].name, pags[0] || ''), file: files[a] });
      if (!mesAchado) { const t0 = semAcC(pags.join(' ')); for (let i = 0; i < 12; i++) { const m = t0.match(new RegExp(MES[i] + ' (?:DE )?(20\\d{2})')); if (m) { mesInp.value = m[1] + '-' + String(i + 1).padStart(2, '0'); mesAchado = true; break; } } }
      docs.push({ tipo: fs[a].tipo, nome: fs[a].file.name, by: by });
      const ls = pags.map((tx, i) => { const [p, como] = quemPag(tx); return { a: a, i: i, tipo: fs[a].tipo, p: p, como: como }; });
      ls.forEach((l, k) => { if (!l.p && k && ls[k - 1].p && !pags[k].replace(/\s/g, '').length) { l.p = ls[k - 1].p; l.como = 'continuação'; } });
      const donas = ls.filter((l) => l.p).map((l) => l.p.usuario).filter((x, i, v) => v.indexOf(x) === i);
      if (!donas.length) { const [pn] = quemPag(files[a].name.replace(/[_\-.]+/g, ' ')); if (pn) ls.forEach((l) => { l.p = pn; l.como = 'nome do arquivo'; }); }
      else if (donas.length === 1) ls.forEach((l) => { if (!l.p) { l.p = ls.find((x) => x.p).p; l.como = 'mesmo arquivo'; } });
      linhas.push(...ls);
    }
    desenharPrevHol(docs, '', mesInp, prev, pes, linhas);
  } catch (e) { prev.replaceChildren(el('div', 'aviso-meta', 'Não consegui ler o PDF: ' + (e.message || e))); }
}
// nome do arquivo: o original; se juntou mais de um arquivo da pessoa, os nomes originais juntos
// padrão do nome: ANO-MÊS-DOCUMENTO-NOME DA FUNCIONÁRIA (ex.: 2026-10-HOLERITE-MARIA DA GLORIA BANDEIRA DA SILVA.pdf)
const NOME_TIPO_ARQ = { 'Holerite': 'HOLERITE', 'Folha de ponto': 'PONTO', 'Banco de horas': 'BANCO DE HORAS', 'Férias': 'FERIAS', 'Outro': 'DOCUMENTO' };
function nomeOrigHol(x, docs, mes) { const tps = docs.map((d) => d.tipo).filter((t, i, a) => x.tipos.indexOf(t) >= 0 && a.indexOf(t) === i).map((t) => NOME_TIPO_ARQ[t] || semAcC(t)); return (mes + '-' + tps.join(' + ') + '-' + semAcC(x.p.nomeCompleto || x.p.nome)).slice(0, 240) + '.pdf'; }
let DOC_VARIAS = {}; // arquivo com páginas de várias pessoas (ex.: holerites da loja): o nome ganha o nome dela
function desenharPrevHol(docs, loja, mesInp, prev, pes, linhas) {
  DOC_VARIAS = {}; docs.forEach((d, a) => { const us = linhas.filter((l) => l.a === a && l.p).map((l) => l.p.usuario); DOC_VARIAS[a] = us.filter((x, i) => us.indexOf(x) === i).length > 1; });
  prev.replaceChildren(); const ta = el('div'); ta.style.cssText = 'display:grid;gap:6px;margin-bottom:10px';
  docs.forEach((d, a) => { const r0 = el('div', 'sub'); r0.style.cssText = 'display:flex;gap:6px;align-items:center;flex-wrap:wrap'; const tp = el('select'); ['Holerite', 'Folha de ponto', 'Banco de horas', 'Férias', 'Outro'].forEach((t2) => tp.append(new Option((RH_IC[t2] || '📄') + ' ' + t2, t2))); tp.value = d.tipo;
    tp.addEventListener('change', () => { d.tipo = tp.value; linhas.filter((l) => l.a === a).forEach((l) => { l.tipo = tp.value; }); desenharPrevHol(docs, loja, mesInp, prev, pes, linhas); });
    r0.append(document.createTextNode('📎 ' + d.nome + ' →'), tp); ta.append(r0); });
  prev.append(el('b', '', 'Arquivos (' + docs.length + ')'), ta);
  const t = el('table'), tb = el('tbody'), th = el('thead'), trh = el('tr'); ['Documento', 'Pág.', 'Funcionária', 'Como achei'].forEach((x) => trh.append(el('th', '', x))); th.append(trh);
  linhas.forEach((l) => { const tr = el('tr'), s2 = el('select'); s2.append(new Option('— ninguém (não enviar) —', '')); pes.forEach((p) => s2.append(new Option(p.nome + ' · ' + p.loja, p.usuario))); s2.value = l.p ? l.p.usuario : '';
    s2.addEventListener('change', () => { l.p = pes.find((p) => p.usuario === s2.value) || null; l.como = l.p ? 'escolhido' : ''; resumo(); });
    const td = el('td'); td.append(s2); tr.append(el('td', '', (RH_IC[l.tipo] || '📄') + ' ' + l.tipo), el('td', '', String(l.i + 1)), td, el('td', 'sub', l.como || '⚠️ não achei')); tb.append(tr); });
  t.append(th, tb); const w = el('div', 'tbl-x'); w.append(t);
  const rs2 = el('div', 'sub'); rs2.style.marginTop = '8px'; const env = el('button', 'btn pri big'); env.style.marginTop = '8px'; const res = el('div');
  const grupos = () => { const g = {}; linhas.forEach((l) => { if (l.p) { const x = g[l.p.usuario] = g[l.p.usuario] || { p: l.p, pags: [], tipos: [] }; x.pags.push(l); if (x.tipos.indexOf(l.tipo) < 0) x.tipos.push(l.tipo); } }); return Object.values(g); };
  function resumo() { const g = grupos(), sem = g.filter((x) => !(x.p.nomeCompleto && x.p.email)), soltas = linhas.filter((l) => !l.p).length, so1 = g.filter((x) => x.tipos.length < docs.length).map((x) => primeiroNome(x.p.nome));
    rs2.textContent = g.length + ' funcionária(s) · ' + soltas + ' página(s) sem dono' + (so1.length && docs.length > 1 ? ' · ⚠️ sem todos os documentos: ' + so1.join(', ') : '') + (sem.length ? ' · ⚠️ sem dados para assinar: ' + sem.map((x) => primeiroNome(x.p.nome)).join(', ') : '');
    env.textContent = '✍️ Enviar ' + (g.length - sem.length) + ' para assinar · ' + mesInp.value.slice(5, 7) + '/' + mesInp.value.slice(0, 4) + ' (1 assinatura por pessoa)'; env.disabled = !(g.length - sem.length); }
  resumo(); mesInp.addEventListener('change', resumo);
  env.addEventListener('click', async () => {
    const g = grupos().filter((x) => x.p.nomeCompleto && x.p.email); if (!g.length) return; env.disabled = true; res.replaceChildren();
    try {
      const PL = await carregarPdfLib(), srcs = []; for (const d of docs) srcs.push(await PL.PDFDocument.load(d.by, { ignoreEncryption: true })); const out = [];
      for (let k = 0; k < g.length; k++) {
        const x = g[k]; env.textContent = 'Enviando ' + (k + 1) + ' de ' + g.length + '…';
        const nd = await PL.PDFDocument.create();
        for (let a = 0; a < docs.length; a++) { const idx = x.pags.filter((l) => l.a === a).map((l) => l.i); if (!idx.length) continue; const cps = await nd.copyPages(srcs[a], idx); cps.forEach((pg) => nd.addPage(pg)); }
        const b64 = await nd.saveAsBase64(), tipos = docs.map((d) => d.tipo).filter((t) => x.tipos.indexOf(t) >= 0);
        await new Promise((ok) => google.script.run.withSuccessHandler(() => { out.push('✅ ' + primeiroNome(x.p.nome) + ' · ' + tipos.join(' + ')); ok(); }).withFailureHandler((e) => { out.push('⚠️ ' + primeiroNome(x.p.nome) + ': ' + ((e && e.message) || 'erro')); ok(); }).rhHoleriteEnviar(S.token, x.p.usuario, mesInp.value, b64, nomeOrigHol(x, docs, mesInp.value), false, tipos));
      }
      res.replaceChildren(el('b', '', 'Resultado')); out.forEach((t2) => res.append(el('div', /^✅/.test(t2) ? 'sub' : 'aviso-meta', t2))); env.textContent = 'Enviado ✅'; toast('Documentos enviados para assinatura ✍️');
    } catch (e) { res.replaceChildren(el('div', 'aviso-meta', 'Erro: ' + (e.message || e))); env.disabled = false; resumo(); }
  });
  prev.append(w, rs2, env, res);
}
// ---------- termo de uso ----------
const TERMO = [
  ['1. Para que serve o app', 'O Amorata Equipe é uma ferramenta de trabalho das Lojas Amorata para organizar a fila da vez, acompanhar metas e resultados, cuidar das clientes, registrar escala e checklist, e falar com a equipe.'],
  ['2. Acesso pessoal', 'Seu usuário e sua senha são pessoais e intransferíveis. Não empreste, não conte a senha para ninguém e não deixe outra pessoa usar o app no seu nome. Tudo o que for feito com o seu acesso fica registrado como feito por você.'],
  ['3. Informações confidenciais', 'Vendas, metas, resultados, relatórios, preços, estoque, estratégias e dados das clientes são confidenciais. É proibido tirar print, fotografar, copiar, gravar, encaminhar ou mostrar essas informações a pessoas de fora da empresa, a outras lojas ou a concorrentes — durante o contrato de trabalho e também depois dele.'],
  ['4. Dados das clientes (LGPD)', 'Nome, telefone, preferências e histórico das clientes só podem ser usados para o atendimento em nome da Amorata. Não use esses dados para fins pessoais, não salve os contatos para outros fins e não leve os dados com você se sair da empresa.'],
  ['5. Registros verdadeiros', 'Registre na fila e no app apenas informações verdadeiras: atendimentos, vendas, motivos de não venda, retornos e checklist. Registrar informação falsa, atender fora da vez sem motivo ou tentar burlar o sistema pode gerar medida disciplinar.'],
  ['6. Respeito na comunicação', 'No mural, nos comentários e nos recados, trate todas com respeito. Não é permitido conteúdo ofensivo, discriminatório, de assédio, político-partidário ou que exponha colegas ou clientes.'],
  ['7. Seus dados no app', 'O app registra seu nome, loja, cargo, foto (se você colocar), atendimentos, vendas, horários de uso, escala e desempenho, e o aparelho cadastrado para receber notificações. Esses dados são usados para a gestão da loja, metas, premiações e escala, e ficam disponíveis apenas para a gerência e a direção. O app não acessa suas fotos, contatos, localização nem outros apps do celular.'],
  ['8. App no celular e notificações', 'Para funcionar, o app precisa estar na tela inicial do celular com as notificações ligadas. As notificações servem para o trabalho na loja; você não é obrigada a responder ou usar o app fora do seu horário de trabalho.'],
  ['9. Descumprimento', 'O descumprimento deste termo pode gerar advertência e outras medidas previstas na CLT e no regulamento interno, além de responsabilização civil e criminal quando houver vazamento de informações ou uso indevido de dados.'],
  ['10. Atualizações e aceite', 'Este termo pode ser atualizado; quando isso acontecer, o app pedirá um novo aceite. O seu aceite fica registrado com seu usuário, data, hora e aparelho, e vale como concordância com as regras acima.'],
];
function mostrarTermo(aoAceitar) {
  const ant = $('termo'); if (ant) ant.remove();
  const g = el('div'); g.id = 'termo'; g.className = ''; g.style.cssText = 'position:fixed;inset:0;z-index:9750;background:linear-gradient(160deg,#fff5fb,#f3f0ff 60%,#eef6ff);overflow:auto;padding:24px 16px 30px;';
  const c = el('div'); c.style.cssText = 'max-width:560px;margin:0 auto'; g.append(c);
  const ic = el('div', '', '📜'); ic.style.cssText = 'text-align:center;font-size:40px'; c.append(ic);
  const h = el('h1', '', 'Termo de uso e confidencialidade'); h.style.cssText = "font-family:'Source Serif 4',Georgia,serif;font-weight:500;font-size:25px;line-height:1.15;margin:6px 0 4px;text-align:center"; c.append(h);
  const l = el('p', 'sub', 'Amorata Equipe · versão ' + (S && S.termoVersao || '1')); l.style.cssText = 'text-align:center;margin:0 0 14px'; c.append(l);
  const tx = el('div', 'tx'); TERMO.forEach(([t, p]) => tx.append(el('h3', '', t), el('p', '', p))); c.append(tx);
  if (!aoAceitar) { const f = el('button', 'btn pri big', 'Fechar'); f.style.cssText = 'display:block;width:100%;margin-top:14px'; f.addEventListener('click', () => g.remove()); c.append(f); document.body.append(g); return; }
  const ac = el('label', 'ac'), cb = el('input'); cb.type = 'checkbox'; ac.append(cb, el('span', '', 'Li e concordo com o Termo de uso e confidencialidade do Amorata Equipe.')); c.append(ac);
  const ok = el('button', 'btn pri big', 'Aceitar e continuar'); ok.style.cssText = 'display:block;width:100%'; ok.disabled = true; cb.addEventListener('change', () => { ok.disabled = !cb.checked; }); c.append(ok);
  const nao = el('button', 'btn sm', 'Não aceito'); nao.style.cssText = 'display:block;margin:12px auto 0'; c.append(nao);
  nao.addEventListener('click', () => { g.remove(); sair('Para usar o Amorata Equipe é preciso aceitar o termo de uso.'); });
  ok.addEventListener('click', () => { if (!cb.checked) return; ok.disabled = true; ok.textContent = 'Registrando…'; rodar('aceitarTermo', [S.token, S.termoVersao || '1', navigator.userAgent], () => { S.termoPend = false; salvar(); g.remove(); toast('Termo aceito ✅'); aoAceitar(); }, () => { ok.disabled = false; ok.textContent = 'Aceitar e continuar'; }); });
  document.body.append(g);
}
function exigirTermo(depois) { if (S && S.termoPend && !telaLoja()) mostrarTermo(depois); else depois(); }
// ---------- obrigatório no celular: app na tela inicial + notificações ativas ----------
let PROMPT_INST = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); PROMPT_INST = e; if ($('gate')) exigirApp(); mostrarInstalarPC(); });
function mostrarInstalarPC() { const b = $('b-inst'); if (!b) return; const st = window.matchMedia && matchMedia('(display-mode: standalone)').matches; b.classList.toggle('hide', !(PROMPT_INST && !ehCelular() && !st)); }
window.addEventListener('appinstalled', () => { PROMPT_INST = null; mostrarInstalarPC(); toast('App instalado no computador 💻'); });
$('b-inst').addEventListener('click', async () => { if (!PROMPT_INST) { toast('No Chrome ou Edge: menu ⋮ › Instalar Amorata Equipe.'); return; } PROMPT_INST.prompt(); try { await PROMPT_INST.userChoice; } catch (e) {} PROMPT_INST = null; mostrarInstalarPC(); });
window.addEventListener('appinstalled', () => { try { localStorage.setItem('amorata_inst', '1'); } catch (e) {} if ($('gate')) exigirApp(); });
const ehAndroid = () => /android/i.test(navigator.userAgent);
const ehWebview = () => /; wv\)|FBAN|FBAV|Instagram|WhatsApp|Line\//i.test(navigator.userAgent);
const marcouInst = () => { try { return localStorage.getItem('amorata_inst') === '1'; } catch (e) { return false; } };
// o celular recusou o serviço de notificações (Chrome sem Google Play, outro navegador…): não trava o app por 7 dias
function pushFalhou() { try { const t = Number(localStorage.getItem('amorata_push_erro')) || 0; return !!t && Date.now() - t < 7 * 864e5; } catch (e) { return false; } }
const MSG_PUSH_FALHA = /iphone|ipad|ipod/i.test(navigator.userAgent) ? 'Este iPhone não aceitou as notificações (o serviço da Apple recusou). Você pode usar o app normalmente. Para tentar resolver: confira em Ajustes › Notificações › Amorata se está permitido; desligue VPN, Retransmissão Privada do iCloud e o Foco (Não Perturbe); teste no 4G em vez do Wi-Fi da loja; se não der, apague o ícone do app, reinicie o iPhone, coloque o app de novo na tela inicial pelo Safari e toque em "Tentar de novo".' : 'Este celular não aceitou as notificações (erro no serviço de notificações do Google). Você pode usar o app normalmente. Para tentar resolver: abra o app pelo Google Chrome (não por outro navegador), atualize o Chrome e o "Google Play Services" na Play Store, confira em Configurações › Apps › Chrome › Notificações se está permitido, desligue a economia de bateria e toque em "Tentar de novo".';
async function pushSit() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return 'sem';
  if (Notification.permission === 'denied') return 'bloqueado';
  if (Notification.permission !== 'granted') return 'ativar';
  try { const reg = await Promise.race([navigator.serviceWorker.ready, new Promise((_, rj) => setTimeout(() => rj(new Error('sw')), 4000))]), sub = await reg.pushManager.getSubscription(); return sub ? 'ok' : pushFalhou() ? 'falha' : 'ativar'; } catch (e) { return pushFalhou() ? 'falha' : 'ativar'; }
}
// Android: o app conta como instalado se está aberto pelo ícone, se o Chrome avisou a instalação ou se ele já aparece instalado
async function instaladoAndroid() {
  if (instalado() || marcouInst()) return true;
  try { if (navigator.getInstalledRelatedApps) { const l = await navigator.getInstalledRelatedApps(); if (l && l.length) { try { localStorage.setItem('amorata_inst', '1'); } catch (e) {} return true; } } } catch (e) {}
  return false;
}
const ehCelular = () => ehIOS() || /android/i.test(navigator.userAgent);
let GATE_TOUR = false;
async function situacaoApp() {
  if (!HOSPEDADO) return 'oficial';
  if (ehAndroid()) { // Android: tudo pelo próprio app — ativar aqui mesmo e instalar com um toque
    if (ehWebview()) return 'webview';
    const ps = await pushSit(), inst = await instaladoAndroid();
    return inst && (ps === 'ok' || ps === 'sem' || ps === 'falha') ? 'ok' : 'android';
  }
  if (!instalado()) return 'instalar';
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return 'ok'; // celular antigo sem suporte: não trava
  if (Notification.permission === 'denied') return 'bloqueado';
  if (Notification.permission !== 'granted') return 'ativar';
  // iPhone que já tentou e a Apple recusou a inscrição: não trava a entrada (a dica fica no sininho), como no Android
  try { const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription(); if (!sub) return pushFalhou() ? 'ok' : 'ativar'; } catch (e) { return 'ok'; }
  return 'ok';
}
// assina o push; se o serviço do Google recusar ("push service error"), tenta de novo e, persistindo, marca o aparelho
async function assinarSW(chave) {
  const reg = await navigator.serviceWorker.ready; let sub = await reg.pushManager.getSubscription(); if (sub) { try { localStorage.removeItem('amorata_push_erro'); } catch (x) {} return sub; }
  const assina = () => reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u8(chave) });
  try { sub = await assina(); } catch (e1) { if (!/push service|AbortError|Registration failed/i.test((e1 && (e1.name + ' ' + e1.message)) || '')) throw e1; await new Promise((r) => setTimeout(r, 1500)); try { sub = await assina(); } catch (e2) { try { localStorage.setItem('amorata_push_erro', String(Date.now())); } catch (x) {} throw new Error('falha_servico'); } }
  try { localStorage.removeItem('amorata_push_erro'); } catch (x) {} return sub;
}
async function assinarPush() {
  const perm = await Notification.requestPermission(); if (perm !== 'granted') throw new Error(perm === 'denied' ? 'bloqueado' : 'Permissão não concedida. Toque de novo e escolha Permitir.');
  const chave = await new Promise((res, rej) => google.script.run.withSuccessHandler(res).withFailureHandler(rej).pushChave(S.token));
  const sub = await assinarSW(chave);
  await new Promise((res, rej) => google.script.run.withSuccessHandler(res).withFailureHandler(rej).salvarPush(S.token, JSON.parse(JSON.stringify(sub)), ehIOS() ? 'iPhone' : /android/i.test(navigator.userAgent) ? 'Android' : 'Computador'));
}
async function exigirApp(tourDepois) {
  if (tourDepois) GATE_TOUR = true;
  const liberar = () => { const g = $('gate'); if (g) g.remove(); const pc = $('push-card'); if (pc) desenharPush(); let viu = false; try { viu = localStorage.getItem('amorata_tour_' + S.usuario) === '1'; } catch (e) {} if (GATE_TOUR && !viu && S.cargo !== 'AUXILIAR') { GATE_TOUR = false; setTimeout(iniciarTour, 400); } else setTimeout(avisoNovaOrg_, 900); };
  if (!S || S.cargo === 'ADMIN' || telaLoja() || !ehCelular()) { if (S) liberar(); return; }
  const st = await situacaoApp(); if (!S) return;
  if (st === 'ok') { liberar(); return; }
  GATE_TOUR = true;
  let g = $('gate'); if (!g) { g = el('div'); g.id = 'gate'; document.body.append(g); }
  const c = el('div', 'gc'); g.replaceChildren(c);
  c.append(el('div', '', '')); c.lastChild.style.cssText = 'text-align:center;font-size:44px'; c.lastChild.textContent = '📲';
  c.append(el('h1', '', 'Falta pouco, ' + primeiroNome(S.nome) + '!'), el('p', 'lead', 'Para usar o Amorata Equipe, o app precisa estar na tela inicial do seu celular e com as notificações ligadas — é assim que ele avisa quando for a sua vez na fila.'));
  const etapa = (n, feito, tit, corpo) => { const d = el('div', 'et' + (feito ? ' ok' : '')); const b = el('div'); b.style.flex = '1'; b.append(el('b', '', tit)); if (corpo) b.append(corpo); d.append(el('div', 'n', feito ? '✓' : String(n)), b); c.append(d); return b; };
  const lista = (itens) => { const ol = el('ol'); itens.forEach((t) => ol.append(el('li', '', t))); return ol; };
  if (st === 'webview') {
    const b = etapa(1, false, 'Abra no Chrome', el('div', 'sub', 'O link abriu dentro de outro app (WhatsApp, Instagram…). Toque no botão para continuar no Chrome.'));
    const a = el('a', 'btn pri big', 'Abrir no Chrome'); a.href = 'intent://' + URL_SITE.replace(/^https:\/\//, '') + '#Intent;scheme=https;package=com.android.chrome;end'; a.style.cssText = 'margin-top:8px;display:block;text-align:center;text-decoration:none'; b.append(a);
    etapa(2, false, 'Ative as notificações e instale o app'); return;
  }
  if (st === 'android') {
    const ps = await pushSit(), inst = await instaladoAndroid(); if (!$('gate')) return;
    const okP = ps === 'ok' || ps === 'sem' || ps === 'falha';
    const b1 = etapa(1, okP, 'Ative as notificações');
    if (ps === 'ativar') {
      const v = el('button', 'btn pri big', '🔔 Ativar notificações'); v.style.cssText = 'margin-top:8px;width:100%';
      v.addEventListener('click', async () => { v.disabled = true; v.textContent = 'Ativando…'; try { await assinarPush(); toast('Notificações ativadas 🔔'); } catch (e) { if (e.message === 'falha_servico') toast('Este celular não aceitou as notificações. Pode seguir usando o app — a dica está no sininho 🔔.'); else if (e.message !== 'bloqueado') toast(e.message || 'Não consegui ativar.'); } exigirApp(); }); b1.append(v);
    } else if (ps === 'bloqueado') {
      b1.append(el('div', 'sub', 'As notificações estão bloqueadas. Libere assim:'), lista(['Toque no ícone ⚙️/🔒 ao lado do endereço, lá em cima no Chrome.', 'Toque em Permissões › Notificações › Permitir.', 'Volte aqui e toque em "Já liberei".']));
      const v = el('button', 'btn pri', 'Já liberei'); v.style.marginTop = '8px'; v.addEventListener('click', async () => { v.disabled = true; try { await assinarPush(); toast('Notificações ativadas 🔔'); } catch (e) { toast(e.message === 'bloqueado' ? 'Ainda está bloqueado. Confira os passos acima.' : 'Não consegui ativar: ' + (e.message || e)); } exigirApp(); }); b1.append(v);
    }
    const b2 = etapa(2, inst, 'Instale o app no celular');
    if (!inst) {
      if (PROMPT_INST) {
        const ib = el('button', 'btn pri big', '📲 Instalar o app'); ib.style.cssText = 'margin-top:8px;width:100%';
        ib.addEventListener('click', async () => { try { PROMPT_INST.prompt(); const r = await PROMPT_INST.userChoice; PROMPT_INST = null; if (r && r.outcome === 'accepted') { try { localStorage.setItem('amorata_inst', '1'); } catch (e) {} toast('App instalado! O ícone já está na tela do celular 💜'); } } catch (e) {} exigirApp(); });
        b2.append(el('div', 'sub', 'Um toque e o ícone do Amorata Equipe aparece na tela do celular.'), ib);
      } else {
        b2.append(el('div', 'sub', 'Preparando o botão de instalar…'));
        b2.append(lista(['Se o botão não aparecer, toque em ⋮ (canto de cima do Chrome) › "Instalar app".']));
        const j = el('button', 'btn sm', 'Já instalei'); j.style.marginTop = '8px'; j.addEventListener('click', () => { try { localStorage.setItem('amorata_inst', '1'); } catch (e) {} exigirApp(); }); b2.append(j);
      }
    }
    const rodapeA = el('div', 'sub', 'Precisa de ajuda? Chame a sua gerente.'); rodapeA.style.cssText = 'text-align:center;margin-top:12px'; c.append(rodapeA);
    return;
  }
  const instOk = st === 'ativar' || st === 'bloqueado';
  if (st === 'oficial') {
    const b = etapa(1, false, 'Abra o app pelo endereço oficial', el('div', 'sub', 'Este endereço é antigo. Toque no botão abaixo, entre com seu usuário e senha e siga os passos.'));
    const a = el('a', 'btn pri', 'Abrir o app oficial'); a.href = URL_SITE; a.target = '_blank'; a.rel = 'noopener'; a.style.cssText = 'margin-top:8px;display:inline-block'; b.append(a);
    etapa(2, false, 'Coloque na tela inicial e ative as notificações'); return;
  }
  const b1 = etapa(1, instOk, 'Coloque o app na tela inicial');
  if (!instOk) {
    if (ehIOS()) b1.append(lista(['Abra este link no Safari (a bússola 🧭).', 'Toque em Compartilhar ⬆️ (embaixo da tela).', 'Role e toque em "Adicionar à Tela de Início" › Adicionar.', 'Feche o Safari e abra o Amorata Equipe pelo ícone novo na tela.', 'Entre de novo com seu usuário e a sua senha nova.']));
    else {
      if (PROMPT_INST) { const ib = el('button', 'btn pri', 'Instalar o app'); ib.style.marginTop = '8px'; ib.addEventListener('click', async () => { try { PROMPT_INST.prompt(); const r = await PROMPT_INST.userChoice; PROMPT_INST = null; if (r && r.outcome === 'accepted') toast('Pronto! Agora abra pelo ícone na tela do celular.'); } catch (e) {} exigirApp(); }); b1.append(ib); }
      b1.append(lista([(PROMPT_INST ? 'Ou, no Chrome, ' : 'No Chrome, ') + 'toque em ⋮ (canto de cima) › "Instalar app" ou "Adicionar à tela inicial".', 'Abra o Amorata Equipe pelo ícone novo na tela do celular.', 'Entre de novo com seu usuário e a sua senha nova.']));
    }
    b1.append(el('div', 'sub', 'Por aqui pelo navegador o app não continua — só pelo ícone.'));
  }
  const b2 = etapa(2, false, 'Ative as notificações');
  if (!instOk) b2.append(el('div', 'sub', 'Você faz isso depois de abrir o app pelo ícone.'));
  else if (st === 'bloqueado') {
    b2.append(el('div', 'sub', 'As notificações foram bloqueadas. Libere assim:'), lista(ehIOS() ? ['Abra os Ajustes do iPhone › Notificações.', 'Toque em "Amorata Equipe" e ligue "Permitir Notificações".', 'Volte aqui e toque em "Já liberei".'] : ['Segure o dedo no ícone do Amorata Equipe › ⓘ Informações do app.', 'Toque em Notificações e ligue.', 'Volte aqui e toque em "Já liberei".']));
    const v = el('button', 'btn pri', 'Já liberei'); v.style.marginTop = '8px'; v.addEventListener('click', async () => { v.disabled = true; try { await assinarPush(); toast('Notificações ativadas 🔔'); } catch (e) { toast(e.message === 'bloqueado' ? 'Ainda está bloqueado. Confira os passos acima.' : 'Não consegui ativar: ' + (e.message || e)); } v.disabled = false; exigirApp(); }); b2.append(v);
  } else {
    b2.append(el('div', 'sub', 'Toque no botão e escolha Permitir.'));
    const v = el('button', 'btn pri big', '🔔 Ativar notificações'); v.style.marginTop = '8px';
    v.addEventListener('click', async () => { v.disabled = true; v.textContent = 'Ativando…'; try { await assinarPush(); toast('Notificações ativadas 🔔'); } catch (e) { if (e.message === 'falha_servico') toast('Este celular não aceitou as notificações agora. Pode seguir usando o app — a dica está no sininho 🔔.'); else if (e.message !== 'bloqueado') toast(e.message || 'Não consegui ativar.'); } exigirApp(); }); b2.append(v);
  }
  const rodape = el('div', 'sub', 'Precisa de ajuda? Chame a sua gerente.'); rodape.style.cssText = 'text-align:center;margin-top:12px'; c.append(rodape);
  const sairB = el('button', 'btn sm', 'Sair'); sairB.style.cssText = 'display:block;margin:10px auto 0'; sairB.addEventListener('click', () => { const gg = $('gate'); if (gg) gg.remove(); sair(''); }); c.append(sairB);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && $('gate')) exigirApp(); });
// ---------- notificações no celular (Web Push; só no app instalado pelo endereço próprio) ----------
const URL_SITE = 'https://lojasamorata-debug.github.io/amorata-equipe/';
const ehIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent), instalado = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const b64u8 = (s) => { const p = '='.repeat((4 - s.length % 4) % 4), b = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(b, (c) => c.charCodeAt(0)); };
async function verNotificacoes() {
  try { localStorage.removeItem('amorata_push_x'); } catch (e) {}
  if (S && S.cargo !== 'ADMIN' && ehCelular() && HOSPEDADO) { const st = await situacaoApp(); if (st !== 'ok') { exigirApp(false); return; } }
  await desenharPush(); const pc = $('push-card');
  if (pc && !pc.classList.contains('hide')) { window.scrollTo({ top: 0, behavior: 'smooth' }); pc.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
  else if ('Notification' in window && Notification.permission === 'granted') toast('✅ As notificações já estão ativas neste aparelho.');
  else toast('Este navegador não aceita notificações. Use o app instalado no celular.');
}
async function desenharPush() {
  const b = $('push-card'); if (!b || !S) return; b.replaceChildren(); b.classList.add('hide');
  let fechado = false; try { fechado = localStorage.getItem('amorata_push_x') === S.usuario; } catch (e) {}
  if (fechado) return;
  const x = el('button', 'x', '×'); x.title = 'Fechar'; x.style.cssText = 'float:right;border:0;background:none;font-size:20px;cursor:pointer;color:var(--muted)'; x.addEventListener('click', () => { try { localStorage.setItem('amorata_push_x', S.usuario); } catch (e) {} b.classList.add('hide'); });
  if (!HOSPEDADO) { b.append(x, el('b', '', '📲 Receba os avisos no celular'), el('div', 'sub', 'Use o app pelo endereço novo e instale na tela de início: ' + URL_SITE)); const a = el('a', 'btn sm pri', 'Abrir o app novo'); a.href = URL_SITE; a.target = '_blank'; a.rel = 'noopener'; a.style.marginTop = '8px'; a.style.display = 'inline-block'; b.append(a); b.classList.remove('hide'); return; }
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
    if (ehIOS() && instalado()) { b.append(x, el('b', '', '🔕 Este iPhone precisa de atualização'), el('div', 'sub', msgIOSVelho())); b.classList.remove('hide'); return; }
    if (ehIOS() && !instalado()) { b.append(x, el('b', '', '📲 Receba os avisos no iPhone'), el('div', 'sub', 'Toque em Compartilhar ⬆️ › "Adicionar à Tela de Início" e abra o app pelo ícone. Depois volte aqui para ativar.')); b.classList.remove('hide'); }
    return;
  }
  if (Notification.permission === 'denied') {
    b.append(x, el('b', '', '🔕 As notificações estão bloqueadas'), el('div', 'sub', ehIOS() ? 'Abra os Ajustes do iPhone › Notificações › Amorata Equipe e ligue "Permitir Notificações". Depois volte aqui.' : ehCelular() ? 'Toque no ícone ⚙️/🔒 ao lado do endereço (ou segure o ícone do app › ⓘ) › Notificações › Permitir. Depois volte aqui.' : 'Clique no cadeado 🔒 ao lado do endereço › Notificações › Permitir. Depois recarregue a página.'));
    b.classList.remove('hide'); return;
  }
  try { const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription(); if (sub && Notification.permission === 'granted') return; } catch (e) { return; }
  b.append(x, el('b', '', '🔔 Ative os avisos no celular'), el('div', 'sub', 'Receba na hora: cliente para retornar, peça que chegou, prêmio desbloqueado, recado da equipe — mesmo com o app fechado.'));
  const ok = el('button', 'btn pri', 'Ativar notificações'); ok.style.marginTop = '8px';
  ok.addEventListener('click', async () => {
    ok.disabled = true; ok.textContent = 'Ativando…';
    try {
      const perm = await Notification.requestPermission(); if (perm !== 'granted') { toast('Sem permissão. Dá para liberar depois nas configurações do celular.'); ok.disabled = false; ok.textContent = 'Ativar notificações'; return; }
      const chave = await new Promise((res, rej) => google.script.run.withSuccessHandler(res).withFailureHandler(rej).pushChave(S.token));
      const sub = await assinarSW(chave);
      rodar('salvarPush', [S.token, JSON.parse(JSON.stringify(sub)), (ehIOS() ? 'iPhone' : /android/i.test(navigator.userAgent) ? 'Android' : 'Computador')], () => { toast('Notificações ativadas 🔔'); b.classList.add('hide'); }, () => { ok.disabled = false; ok.textContent = 'Ativar notificações'; });
    } catch (e) { toast(e.message === 'falha_servico' ? 'Este celular não aceitou as notificações. Veja a dica no sininho 🔔.' : 'Não consegui ativar: ' + (e.message || e)); ok.disabled = false; ok.textContent = 'Tentar de novo'; }
  });
  b.append(ok); b.classList.remove('hide');
}
// ---------- reunião do dia ----------
let REU = null;
function carregarReuniao() {
  if (!S || S.cargo === 'ADMIN') { if (S && S.cargo === 'ADMIN') google.script.run.withSuccessHandler(desenharReuRede).withFailureHandler(() => {}).reunioesRede(S.token); return; }
  google.script.run.withSuccessHandler((r) => { REU = r; desenharReuCard(); }).withFailureHandler(() => {}).reuniaoStatus(S.token);
}
function desenharReuRede(l) {
  if (!Array.isArray(l)) return; const b = $('reu-card'); b.replaceChildren(); b.classList.remove('hide'); b.append(el('b', '', '🗣️ Reuniões do dia nas lojas'));
  (l || []).forEach((x) => { const d = el('div', 'reu-lj'); d.append(el('span', '', (x.hoje ? '✅ ' : '⏳ ') + x.loja), el('span', 'sub', x.hoje ? x.hora + ' · ' + x.presentes + ' de ' + x.equipe + ' · ' + x.semana + '/7 dias' : 'ainda não fez · ' + x.semana + '/7 dias')); b.append(d); });
}
function desenharReuCard() {
  const b = $('reu-card'), r = REU && REU.equipe ? REU : null; b.replaceChildren();
  if (S.cargo === 'GERENTE') {
    b.classList.remove('hide');
    if (!r) { b.append(el('b', '', '🗣️ Reunião do dia (5 min)'), el('div', 'sub', 'Apresente para a equipe: resultado de ontem, meta de hoje, foco e dica. Cada uma confirma presença pelo app.')); const a = el('div', 'acs'), go = el('button', 'btn pri', 'Começar reunião'); go.addEventListener('click', abrirReuniao); a.append(go); b.append(a); return; }
    b.append(el('b', '', r.fim ? '✅ Reunião feita às ' + r.inicio : '🗣️ Reunião em andamento (' + r.inicio + ')'), el('div', 'sub', r.presentes + ' de ' + r.equipe.length + ' presentes' + (r.combinado ? ' · Combinado: ' + r.combinado : '')));
    if (!r.fim) { const a = el('div', 'acs'), go = el('button', 'btn pri', 'Voltar à reunião'); go.addEventListener('click', abrirReuniao); a.append(go); b.append(a); }
    return;
  }
  if (!r) { b.classList.add('hide'); return; }
  b.classList.remove('hide'); const eu = r.equipe.find((x) => x.usuario === S.usuario);
  if (eu && !eu.ok && !r.fim) { b.append(el('b', '', '🗣️ A reunião do dia começou!'), el('div', 'sub', primeiroNome(r.gerente) + ' está apresentando o resultado e a meta de hoje.')); const a = el('div', 'acs'), ok = el('button', 'btn pri', '✋ Estou dentro'); ok.addEventListener('click', () => { ok.disabled = true; rodar('confirmarReuniao', [S.token, r.id, ''], (x) => { REU = x; desenharReuCard(); toast('Presença confirmada ✋'); }, () => { ok.disabled = false; }); }); a.append(ok); b.append(a); }
  else b.append(el('b', '', eu && eu.ok ? '✅ Você participou da reunião de hoje' : '🗣️ Reunião de hoje'), el('div', 'sub', r.combinado ? 'Combinado: ' + r.combinado : (r.fim ? 'Reunião encerrada.' : 'Em andamento.')));
}
function abrirReuniao() {
  if ($('reuniao')) return;
  const w = el('div', 'tc'); w.id = 'reuniao'; document.body.append(w); w.append(el('p', 'lead', 'Preparando a reunião…'));
  let st = 0, R = null, D = null, poll = null; const total = 6;
  const sair = () => { clearInterval(poll); w.remove(); carregarReuniao(); };
  const pres = (box) => { box.replaceChildren(); R.equipe.forEach((p) => { const b = el('button', p.ok ? 'ok' : '', (p.ok ? '✋ ' : '') + p.nome); b.addEventListener('click', () => rodar('confirmarReuniao', [S.token, R.id, p.usuario], (x) => { R = x; pres(box); })); box.append(b); }); };
  const tela = () => {
    w.replaceChildren(); const pas = el('div', 'pas'); for (let j = 0; j < total; j++) pas.append(el('i', j <= st ? 'on' : '')); w.append(pas);
    const c = el('div', 'corpo'), r = el('div', 'rod'); w.append(c, r); const o = D || {};
    if (st === 0) { c.append(el('div', 'escolhido', '🗣️'), el('h1', '', 'Bom dia, equipe!'), el('p', 'lead', 'Reunião de 5 minutos. Peguem o celular e toquem em ✋ Estou dentro (ou toque no nome aqui).')); const bx = el('div', 'rpres'); pres(bx); c.append(bx); clearInterval(poll); poll = window.__REU_POLL = setInterval(() => S && google.script.run.withSuccessHandler((x) => { if (x) { R = x; if (st === 0 || st === 5) pres(bx); } }).withFailureHandler(() => {}).reuniaoStatus(S.token), 4000); }
    if (st === 1) { c.append(el('h1', '', 'Como fomos no último dia')); if (o.data && !o.semDados) { const q = el('div', 'card cdia'), kp = el('div', 'ckp'), kpi = (v, l) => { const x = el('div'); x.append(el('b', '', v), el('span', '', l)); kp.append(x); };
        kpi(String(o.at), 'atendimentos'); kpi(String(o.v), 'vendas'); kpi(o.conv != null ? pc(o.conv) : '—', 'conversão'); if (o.valor) kpi(rs(o.valor), 'vendido'); if (o.pa) kpi(DEC1.format(o.pa), 'peças/venda'); q.append(el('b', '', '📊 ' + DS3[new Date(o.data + 'T12:00:00').getDay()] + ', ' + isoBR(o.data).slice(0, 5)), kp);
        if (o.equipe && o.equipe.length) { const eq = el('div', 'ceq'); o.equipe.forEach((p, i) => { const x = el('div'); x.append(el('span', '', (['🥇', '🥈', '🥉'][i] || '') + ' ' + p.nome), el('span', '', p.v + ' vendas · ' + pc(p.conv))); eq.append(x); }); q.append(eq); } c.append(q); }
      else c.append(el('p', 'lead', 'Ainda sem atendimentos registrados na fila. Hoje é dia de começar forte! 💪')); }
    if (st === 2) { c.append(el('h1', '', 'Nossa meta de hoje'), cardMetaLoja(o)); if (o.meta && o.meta.fechaPct != null) c.append(el('p', 'lead', 'No ritmo atual fechamos o mês em ' + pc(o.meta.fechaPct) + ' da meta.')); }
    if (st === 3) { c.append(el('h1', '', '🧭 Foco de hoje')); const pts = o.data && !o.semDados ? focoLoja(o) : [['💜', 'Abordagem com sorriso, provador cheio e a peça que completa o look.']]; const ul = el('div', 'card cdia cpts'); pts.slice(0, 4).forEach(([e, t]) => { const x = el('div'); x.append(el('i', '', e), el('span', '', t)); ul.append(x); }); c.append(ul); }
    if (st === 4) { const dc = DICAS[Math.floor(Math.random() * DICAS.length)]; c.append(el('h1', '', '💡 Dica do dia'), el('div', 'dica-g', '“' + dc + '”'), el('p', 'lead', 'Combinem como cada uma vai aplicar hoje.')); }
    if (st === 5) { c.append(el('h1', '', 'Combinado do dia'), el('p', 'lead', 'Uma frase que resume o que a equipe vai fazer hoje. Vai para o mural.')); const t = el('textarea'); t.placeholder = 'Ex.: Toda cliente prova pelo menos 2 peças!'; t.maxLength = 300; t.value = R.combinado || ''; c.append(t); const bx = el('div', 'rpres'); pres(bx); c.append(el('p', 'sub', 'Presença (toque para marcar quem está sem celular):'), bx);
      const en = el('button', 'btn pri big', '✅ Encerrar reunião'); en.addEventListener('click', () => { en.disabled = true; rodar('encerrarReuniao', [S.token, R.id, t.value], (x) => { REU = x; toast('Reunião registrada 🗣️ Bom trabalho!'); sair(); }, () => { en.disabled = false; }); }); r.append(en); }
    const nav = el('div', 'rnav'), vo = el('button', 'btn big', st === 0 ? 'Sair' : '‹ Voltar'); vo.addEventListener('click', () => { if (st === 0) sair(); else { st--; tela(); } }); nav.append(vo);
    if (st < 5) { const pr = el('button', 'btn pri big', 'Próximo ›'); pr.addEventListener('click', () => { st++; tela(); }); nav.append(pr); } else nav.style.gridTemplateColumns = '1fr';
    r.append(nav);
  };
  rodar('iniciarReuniao', [S.token], (x) => { R = x.reuniao; D = x.dados; REU = R; tela(); }, () => sair());
}
// ---------- plano individual ----------
function fmtObj(o, tipos) { const t = tipos[o.tipo] || ['', '']; if (o.tipo === 'livre') return o.texto; const v = (n) => o.tipo === 'tkm' ? rs(n) : o.tipo === 'pa' ? DEC1.format(n) : Math.round(n) + (t[1] === '%' ? '%' : ''); return { nome: t[0], alvo: v(Number(o.alvo)), atual: o.atual != null ? v(o.atual) : '—' }; }
function linhaObj(o, tipos) {
  const d = el('div', 'obj'), f = fmtObj(o, tipos), l = el('div', 'l');
  if (o.tipo === 'livre') l.append(el('span', '', (o.ok ? '✅ ' : '🌱 ') + f), el('span', 'sub', o.ok ? 'atingido' : 'combinado'));
  else l.append(el('span', '', (o.ok ? '✅ ' : '🎯 ') + f.nome + ': ' + f.alvo), el('span', 'sub', 'agora ' + f.atual));
  d.append(l); if (o.tipo !== 'livre') { const pr = el('div', 'prog'), i = el('i', o.ok ? 'ok' : ''); i.style.width = Math.round((o.pct || 0) * 100) + '%'; pr.append(i); d.append(pr); }
  if (o.texto && o.tipo !== 'livre') d.append(el('div', 'st', o.texto)); return d;
}
function carregarPlano() { if (S && S.cargo === 'VENDEDORA') google.script.run.withSuccessHandler(desenharPlano).withFailureHandler(() => {}).meuPlano(S.token); }
function desenharPlano(r) {
  const b = $('plano-card'); b.replaceChildren(); if (!r || !r.objetivos || !r.objetivos.length) { b.classList.add('hide'); return; } b.classList.remove('hide');
  const ok = r.objetivos.filter((o) => o.ok).length; b.append(el('b', '', '🌱 Meu plano do mês'), el('div', 'sub', ok + ' de ' + r.objetivos.length + ' objetivos atingidos · combinado com a gerência'));
  r.objetivos.forEach((o) => b.append(linhaObj(o, r.tipos)));
  { const at = el('button', 'btn sm', '📝 Minhas atas de reunião'); at.style.cssText = 'margin-top:8px;margin-right:6px'; at.addEventListener('click', () => abrirAtas()); b.append(at); }
  // 📈 evolução de cada combinado no mês (o mesmo gráfico do relatório da reunião)
  const gs = r.objetivos.filter((o) => o.serie && o.serie.v && o.serie.v.some((x) => x != null)); if (gs.length) { const bt = el('button', 'btn sm', '📈 Ver minha evolução'), g = el('div', 'hide'); g.style.cssText = 'display:grid;gap:8px;margin-top:8px';
    const nome = (o) => (r.tipos[o.tipo] || [o.tipo])[0] + ': ' + o.alvo + ((r.tipos[o.tipo] || [])[1] || ''); gs.forEach((o) => g.append(rrGrafObj(o, r.tipos, nome(o))));
    bt.style.marginTop = '8px'; bt.addEventListener('click', () => { const h = g.classList.toggle('hide'); bt.textContent = h ? '📈 Ver minha evolução' : 'Esconder evolução'; }); b.append(bt, g); }
}
let PLA = null;
function desenharPlanos(r) {
  PLA = r; const g = $('g-pla'); g.replaceChildren();
  const top = el('div', 'card'); top.style.marginTop = '12px'; top.append(el('b', '', '🌱 Plano individual · ' + r.mes.slice(5, 7) + '/' + r.mes.slice(0, 4)), el('div', 'sub', 'Até 3 objetivos por consultora no mês. O app acompanha sozinho com os números da fila e das vendas; ela vê o próprio plano no "Meu dia".')); g.append(top);
  if (!r.equipe.length) g.append(el('div', 'vazio', 'Nenhuma consultora ativa nesta loja.'));
  r.equipe.forEach((p) => {
    const c = el('div', 'card pla-c'), s2 = p.stats || {};
    c.append(el('b', '', p.nome), el('div', 'st', [s2.at ? s2.at + ' atend.' : '', s2.conv != null ? 'conv. ' + pc(s2.conv) : '', s2.pa ? 'PA ' + DEC1.format(s2.pa) : '', s2.tkm ? 'ticket ' + rs(s2.tkm) : '', s2.meta != null ? pc(s2.meta) + ' da meta' : ''].filter(Boolean).join(' · ') || 'sem números no mês ainda'));
    if (!p.objetivos.length) c.append(el('div', 'sub', 'Nenhum objetivo combinado neste mês.'));
    p.objetivos.forEach((o) => { const d = linhaObj(o, r.tipos); d.style.cursor = 'pointer'; d.addEventListener('click', () => escolher(p.nome, 'Objetivo', [].concat(o.tipo === 'livre' && !o.ok ? [['✅ Marcar como atingido', 'ok', () => { fechar(); rodar('mudarObjetivo', [S.token, r.loja, o.id, 'ATINGIDO'], desenharPlanos); }]] : [], [['🗑️ Remover objetivo', '', () => { fechar(); rodar('mudarObjetivo', [S.token, r.loja, o.id, 'REMOVIDO'], desenharPlanos); }]]))); c.append(d); });
    if (p.anteriores.length) c.append(el('div', 'st', 'Mês passado: ' + p.anteriores.filter((o) => o.ok).length + ' de ' + p.anteriores.length + ' objetivos atingidos'));
    if (p.ultimaConversa) c.append(el('div', 'st', '📝 Última conversa (' + isoBR(p.ultimaConversa.quando.split('/').reverse().join('-')).slice(0, 5) + ', ' + p.ultimaConversa.por + '): ' + p.ultimaConversa.texto));
    const a = el('div', 'acs'), nb = el('button', 'btn sm pri', '+ Objetivo'), cv = el('button', 'btn sm', '📝 Registrar conversa');
    nb.addEventListener('click', () => novoObjetivo(p)); cv.addEventListener('click', () => registrarConv({ loja: r.loja, nome: p.nomeCompleto }, () => rodar('planosLoja', [S.token, r.loja, r.mes], desenharPlanos)));
    if (p.objetivos.length >= 3) nb.disabled = true; a.append(nb, cv); c.append(a); g.append(c);
  });
}
function novoObjetivo(p, cb) {
  $('sh-t').textContent = 'Objetivo para ' + p.nome; $('sh-s').textContent = 'Combine com ela. O app acompanha o progresso e ela vê no "Meu dia".';
  const o = $('sh-o'); o.replaceChildren(); const campo = (t, i) => { const w = el('div'); w.style.marginBottom = '8px'; w.append(el('div', 'sub', t), i); return w; };
  const tp = el('select'); Object.keys(PLA.tipos).forEach((k) => tp.append(new Option(PLA.tipos[k][0], k)));
  const al = el('input'); al.inputMode = 'decimal'; const tx = el('input'); tx.maxLength = 200;
  const s2 = p.stats || {}, sug = { conv: s2.conv != null ? Math.min(90, Math.round(s2.conv * 100) + 5) : 50, pa: s2.pa ? Math.round((s2.pa + 0.2) * 10) / 10 : 2, tkm: s2.tkm ? Math.round(s2.tkm * 1.1 / 10) * 10 : 300, meta: 100, atend: 80, retorno: 10 };
  const wAl = campo('Alvo', al), wTx = campo('', tx);
  const atu = () => { const k = tp.value; wAl.classList.toggle('hide', k === 'livre'); al.value = sug[k] != null ? String(sug[k]).replace('.', ',') : ''; wAl.firstChild.textContent = 'Alvo (' + (k === 'conv' || k === 'meta' ? '%' : k === 'tkm' ? 'R$' : k === 'pa' ? 'peças por venda' : 'quantidade') + ')' + (s2[k] != null && k !== 'livre' ? ' · hoje ela está em ' + (k === 'conv' || k === 'meta' ? pc(s2[k]) : k === 'tkm' ? rs(s2[k]) : DEC1.format(s2[k] || 0)) : ''); wTx.firstChild.textContent = k === 'livre' ? 'Qual é o objetivo?' : 'Como ela vai chegar lá (opcional)'; tx.placeholder = k === 'livre' ? 'Ex.: Montar a vitrine toda segunda' : 'Ex.: oferecer a terceira peça em toda venda'; };
  if (p._tipo && PLA.tipos[p._tipo]) tp.value = p._tipo; if (p._texto) tx.value = p._texto; tp.addEventListener('change', atu); atu(); if (p._texto) tx.value = p._texto;
  const ok = el('button', 'btn pri big', 'Salvar objetivo'); ok.addEventListener('click', () => { ok.disabled = true; rodar('salvarObjetivo', [S.token, PLA.loja, { usuario: p.usuario, tipo: tp.value, alvo: numBR(al.value), texto: tx.value, mes: PLA.mes }], (r) => { fechar(); toast('Objetivo combinado 🌱 Ela foi avisada.'); if (cb) { PLA = r; cb(r); } else desenharPlanos(r); }, () => { ok.disabled = false; }); });
  const c = el('button', 'btn big', 'Cancelar'); c.addEventListener('click', fechar);
  o.append(campo('Tipo', tp), wAl, wTx, ok, c); $('sheet').classList.remove('hide');
}
function linhaRecado(box) {
  const c = el('div', 'recado-eq'), inp = el('input'), ok = el('button', 'btn sm pri', 'Enviar');
  inp.placeholder = 'Recado para a equipe… (@ marca alguém)'; inp.maxLength = 300; ativarMencao(inp);
  const go = () => { const tx = inp.value.trim(); if (!tx) { inp.focus(); return; } ok.disabled = true;
    rodar('postarConquista', [S.token, 'recado', tx, null, mencoesDe(inp)], (r) => { ok.disabled = false; inp.value = ''; limparMencoes(inp); toast('Recado publicado no mural 📣'); if (aba === 'mural') desenharMural(r); }, () => { ok.disabled = false; }); };
  ok.addEventListener('click', go); inp.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') go(); });
  c.append(el('span', '', '📣'), inp, ok); box.append(c);
}
function desenharEquipeMood(posts) {
  const vistos = {}, lst = posts.filter((p) => p.tipoK === 'mood' && p.hoje && !vistos[p.usuario] && (vistos[p.usuario] = 1));
  $('eq-mood-box').classList.toggle('hide', !lst.length); const box = $('eq-mood'); box.replaceChildren();
  lst.forEach((p) => { const d = el('div'); d.title = p.texto; d.append(avatar(p.avatar, p.nome), el('em', '', Array.from(p.texto || '✨')[0]), document.createTextNode(p.eu ? 'Você' : primeiroNome(p.nome)));
    if (!p.eu) d.addEventListener('click', () => { abaMural('rec'); desenharConversa({ usuario: p.usuario, nome: p.nome, msgs: [] }); abrirConversa(p.usuario); });
    box.append(d); });
}
// ---------- desafios ----------
let DES = [];
function carregarDesafios() { rodar('desafios', [S.token], desenharDesafios, () => {}); }
function desenharDesafios(lst) {
  DES = lst || [];
  const mini = $('des-fila'); mini.replaceChildren();
  DES.forEach((d) => {
    const x = el('div', 'des-mini'); const t = el('div', 't'); const ok = d.meu >= d.alvo;
    t.append(el('b', '', '🎯 ' + d.titulo), el('span', '', ok ? '🥇 Você cumpriu! (' + d.meu + '/' + d.alvo + ')' : 'Você: ' + d.meu + ' de ' + d.alvo + ' ' + d.unidade + ' · até ' + d.fim));
    const b = el('button', 'btn sm pri', '+1'); b.addEventListener('click', () => marcar(d.id, 1, b));
    x.append(t, b); mini.append(x);
  });
  const box = $('m-des'); if (!box) return; box.replaceChildren();
  $('m-des-novo').classList.toggle('hide', !chefe());
  if (!DES.length) box.append(el('div', 'vazio', chefe() ? 'Nenhum desafio ativo. Crie um para animar a equipe! 🚀' : 'Nenhum desafio ativo agora. Quando a gerência lançar um, ele aparece aqui. 🎯'));
  DES.forEach((d) => {
    const c = el('div', 'desafio'), tt = el('div', 'tt'), info = el('div');
    info.append(el('b', '', d.titulo), el('div', 'sub', 'Meta: ' + d.alvo + ' ' + d.unidade + ' por pessoa · ' + (d.diasRestam <= 1 ? 'termina hoje' : 'faltam ' + d.diasRestam + ' dias') + (S.lojas.length > 1 ? ' · ' + d.loja : '')));
    const ac = el('div', 'des-acoes'); const menos = el('button', 'btn sm', '−'), mais = el('button', 'btn sm pri', '+1');
    menos.addEventListener('click', () => marcar(d.id, -1, menos)); mais.addEventListener('click', () => marcar(d.id, 1, mais)); ac.append(menos, mais);
    tt.append(info, ac); c.append(tt);
    const p = el('div', 'prog' + (d.meu >= d.alvo ? ' ok' : '')); const f = el('div'); f.style.width = Math.min(100, d.meu / d.alvo * 100) + '%'; p.append(f); c.append(p);
    c.append(el('div', 'sub', d.meu >= d.alvo ? '🥇 Desafio cumprido! Você ganhou a medalha Desafiante.' : 'Você: ' + d.meu + ' de ' + d.alvo + ' — faltam ' + (d.alvo - d.meu) + '. Registre a cada venda!'));
    if (d.ranking.length) { const rk = el('div', 'rk'); d.ranking.slice(0, 8).forEach((r, i) => rk.append(el('span', '', (i === 0 ? '👑 ' : (i + 1) + 'º ') + primeiroNome(r.nome) + ' ' + r.qtd))); c.append(rk); }
    if (d.podeEncerrar) { const e = el('button', 'btn sm', 'Encerrar desafio'); e.style.marginTop = '8px'; e.addEventListener('click', () => escolher('Encerrar desafio?', d.titulo, [['Encerrar', 'bad', () => { fechar(); rodar('encerrarDesafio', [S.token, d.id], desenharDesafios); }]])); c.append(e); }
    box.append(c);
  });
}
function marcar(id, delta, btn) {
  btn.disabled = true;
  rodar('marcarDesafio', [S.token, id, delta], (r) => { btn.disabled = false; desenharDesafios(r.lista); if (r.ganhou) { try { navigator.vibrate && navigator.vibrate([100, 50, 100, 50, 300]); } catch (x) {} toast('🥇 Desafio cumprido! Nova medalha para você!'); } else if (delta > 0) toast('Boa! +1 registrado 💪'); }, () => { btn.disabled = false; });
}
$('m-des-novo').addEventListener('click', () => {
  $('sh-t').textContent = 'Novo desafio 🎯'; $('sh-s').textContent = 'Cada pessoa da equipe registra o próprio progresso com +1.';
  const o = $('sh-o'); o.replaceChildren();
  const campo = (rot, inp) => { const d = el('label', 'campo'); d.append(el('div', 'sub', rot), inp); inp.style.width = '100%'; o.append(d); return inp; };
  const ti = campo('Desafio', el('input')); ti.placeholder = 'Ex.: Vender vestidos da nova coleção'; ti.maxLength = 80;
  const al = campo('Meta por pessoa', el('input')); al.type = 'number'; al.min = 1; al.value = 5;
  const un = campo('Unidade', el('input')); un.placeholder = 'peças, vendas, clientes…'; un.value = 'peças'; un.maxLength = 20;
  const di = campo('Duração', el('select')); [[1, 'Só hoje'], [3, '3 dias'], [7, '1 semana'], [15, '15 dias'], [30, '1 mês']].forEach(([v, t]) => di.append(new Option(t, v)));
  let lj = null; if (S.lojas.length > 1) { lj = campo('Loja', el('select')); S.lojas.forEach((l) => lj.append(new Option(l, l))); lj.value = loja; }
  const ok = el('button', 'btn big pri', 'Lançar desafio'); ok.addEventListener('click', () => { ok.disabled = true; rodar('criarDesafio', [S.token, lj ? lj.value : S.lojas[0], ti.value, al.value, un.value, di.value], (r) => { fechar(); desenharDesafios(r); toast('Desafio lançado! A equipe foi avisada 🎯'); }, () => { ok.disabled = false; }); });
  const c = el('button', 'btn big', 'Cancelar'); c.addEventListener('click', fechar); o.append(ok, c);
  $('sheet').classList.remove('hide');
});
// ---------- medalhas ----------
function desenharPremios(r) {
  const box = $('m-pre'), ls = (r && r.premios) || []; $('m-pre-box').classList.toggle('hide', !ls.length); box.replaceChildren(); if (!ls.length) return;
  const ab = ls.filter((p) => p.desbloqueado && !p.entregue).length; $('m-pre-n').textContent = ab ? ab + (ab === 1 ? ' para receber' : ' para receber') : '';
  ls.forEach((p) => {
    const d = el('div', 'pre-it' + (p.entregue ? ' ent' : p.desbloqueado ? ' ok' : ' lock')), tx = el('div', 'tx');
    tx.append(el('b', '', p.titulo), el('div', 'sub', p.regra + (p.descricao ? ' · ' + p.descricao : '')));
    if (p.entregue) tx.append(el('div', 'pre-st', '✅ Entregue'));
    else if (p.desbloqueado) tx.append(el('div', 'pre-st', '🎉 Desbloqueado! A administração vai combinar a entrega.'));
    else { const pr = el('div', 'prog'), i = el('i'); i.style.width = Math.min(100, p.prog[0] / p.prog[1] * 100) + '%'; pr.append(i); tx.append(pr, el('div', 'sub', '🔒 ' + p.prog[0] + (p.prog[1] === 100 || p.prog[1] >= 100 ? '% de ' + p.prog[1] + '%' : ' de ' + p.prog[1]) + (p.mensal ? ' · renova todo mês' : ''))); }
    d.append(el('div', 'em', p.emoji), tx); box.append(d);
  });
}
function carregarMedalhas() {
  checarMedalhas((r) => { desenharPremios(r); gradeMedalhas($('m-med'), r); $('m-med-n').textContent = r.total + ' de ' + r.lista.length; $('m-med-box').classList.toggle('hide', !r.lista.length); });
}
// ---------- aprender ----------
const MANUAL = {
  'Abordagem': [['Os primeiros 10 segundos', 'Sorria, faça contato visual e cumprimente assim que a cliente entrar, mesmo se estiver ocupada: "Oi, seja bem-vinda! Já te atendo." Ninguém gosta de se sentir invisível.'], ['Fuja do "posso ajudar?"', 'A resposta quase sempre é "só olhando". Prefira algo aberto: "Já conhece a coleção nova? Chegou ontem!" ou elogie algo que ela está usando.'], ['Respeite o espaço', 'Se ela quiser olhar sozinha, diga "Fica à vontade, estou aqui do lado" e fique por perto, atenta ao momento em que ela pegar uma peça.']],
  'Sondagem': [['Pergunte antes de mostrar', 'Para qual ocasião? Que estilo você gosta? Que tamanho costuma usar? Quanto mais você souber, mais certeira será a sugestão.'], ['Escute de verdade', 'Repita o que ela disse: "Então é para um casamento à tarde e você quer algo leve, certo?" Ela se sente entendida e confia mais em você.'], ['Observe o que ela veste', 'As cores e modelagens que a cliente usa dizem muito do gosto dela. Use isso para escolher as primeiras peças.']],
  'Demonstração': [['Leve ao provador', 'Cliente que prova compra muito mais. Ofereça: "Separei três opções, vamos provar?" Leve sempre um tamanho a mais e um a menos.'], ['Venda o benefício', 'Em vez de "é de linho", diga "é de linho, fresquinho para o calor daqui e não amassa fácil". Mostre o que a peça faz por ela.'], ['Monte o look', 'Leve a peça principal já com a combinação: a blusa com a calça, o vestido com o acessório. Ela enxerga o look pronto.']],
  'Objeções': [['"Achei caro"', 'Não discuta preço, mostre valor: qualidade do tecido, quantas vezes vai usar, como combina com o que ela já tem. Se tiver, apresente o parcelamento e o cashback.'], ['"Vou pensar"', 'Pergunte com carinho: "O que ficou de dúvida? É o tamanho, a cor ou o valor?" Muitas vezes há um detalhe fácil de resolver.'], ['"Não tem meu tamanho"', 'Ofereça outra peça parecida, verifique outras lojas da rede e anote o contato para avisar quando chegar. Nunca deixe a cliente sair sem uma alternativa.']],
  'Fechamento e PA': [['Sinais de compra', 'Ela volta ao espelho, pergunta de pagamento, imagina onde vai usar: é hora de fechar. "Vamos separar esse para você?"'], ['Venda adicional (aumenta o PA)', 'Antes de ir ao caixa sugira um complemento: um acessório, uma segunda cor, a peça que combina. "Esse cinto fecha o look perfeito."'], ['Nunca force', 'Sugestão sim, pressão não. A cliente que se sente bem atendida volta e indica.']],
  'Pós-venda': [['Cadastre o contato', 'Peça o WhatsApp para avisar das novidades e promoções. É a sua carteira de clientes.'], ['Mensagem de carinho', 'Dias depois, mande: "Oi! Como ficou o vestido no casamento? Manda foto!" Isso cria vínculo e traz a cliente de volta.'], ['Lembre o cashback', 'Avise quando o cashback estiver perto de vencer. É um ótimo motivo para ela voltar à loja.']],
};
const QUIZ = [
  ['A cliente entra e diz "só estou olhando". O melhor é:', ['Deixar ela sozinha e não voltar mais', 'Dizer "fica à vontade, estou aqui do lado" e ficar atenta', 'Seguir a cliente pela loja mostrando tudo'], 1],
  ['Qual pergunta ajuda mais na sondagem?', ['"Posso ajudar?"', '"Vai levar hoje?"', '"Para qual ocasião você está procurando?"'], 2],
  ['A cliente diz "achei caro". O melhor caminho é:', ['Dar desconto na hora', 'Mostrar o valor: qualidade, uso e combinações', 'Concordar e mostrar peças mais baratas'], 1],
  ['O que mais aumenta a chance de venda?', ['A cliente provar a peça', 'Falar o preço logo de cara', 'Mostrar o máximo de peças possível'], 0],
  ['PA (peças por atendimento) aumenta quando você:', ['Dá desconto em tudo', 'Sugere complementos para fechar o look', 'Atende mais rápido'], 1],
  ['A cliente diz "vou pensar". Você deve:', ['Insistir até ela comprar', 'Perguntar com carinho qual ficou a dúvida', 'Dizer tchau e encerrar'], 1],
  ['Não tem o tamanho da cliente. O ideal é:', ['Dizer que acabou e encerrar', 'Oferecer alternativa, ver outra loja e anotar o contato', 'Sugerir que ela use um tamanho maior'], 1],
  ['Qual é um sinal de compra?', ['A cliente olha o relógio', 'A cliente pergunta das formas de pagamento', 'A cliente pega o celular'], 1],
  ['Por que registrar o motivo quando não vende?', ['Para punir quem não vendeu', 'Para a loja entender o que falta e vender mais', 'Não serve para nada'], 1],
  ['Uma boa mensagem de pós-venda é:', ['"Oi! Como ficou o vestido na festa? Manda foto!"', 'Mandar só a tabela de preços', 'Não mandar nada para não incomodar'], 0],
];
let A_CAT = 'Abordagem', QZ = null;
// ---------- 🎓 raio-x do atendimento + treino da semana ----------
const TREINOS = {
  abordagem: { t: 'Abordagem que prende a cliente', ic: '👋', pq: 'Muitas clientes saem como "só olhando". Quase sempre é porque a primeira conversa não criou interesse: a cliente se sente vigiada ou não vê motivo para ficar.',
    passos: ['Cumprimente em até 10 segundos, com sorriso, e dê espaço: "Fique à vontade, já te mostro as novidades".', 'Puxe assunto pelo que ela está olhando: tecido, cor, coleção nova. Nunca "posso ajudar?".', 'Leve uma peça na mão e convide para provar: provar é o que transforma o "só olhando" em compra.'],
    frase: '"Essa saia chegou ontem e está saindo muito. Quer sentir o tecido? Separo uma no seu tamanho para você provar."',
    quiz: [['A cliente entra e diz "só estou olhando". O que fazer?', ['Deixar ela sozinha e voltar para o balcão', 'Respeitar, dizer onde estão as novidades e voltar em 1 minuto com uma peça', 'Insistir e mostrar a loja inteira'], 1], ['Qual abertura funciona melhor?', ['"Posso ajudar?"', '"Chegou coleção nova ontem, já conhece?"', '"Procurando algo?"'], 1], ['O que mais transforma visita em venda?', ['Dar desconto logo', 'Levar a cliente ao provador', 'Falar do preço'], 1]],
    desafio: 'Convide 5 clientes "só olhando" para provar uma peça.' },
  sondagem: { t: 'Descobrir o que a cliente quer', ic: '❓', pq: 'Quando a cliente "não gosta do modelo", faltou entender para que ela quer a peça, o estilo e o que ela já tem em casa.',
    passos: ['Faça 2 ou 3 perguntas abertas antes de mostrar: "É para alguma ocasião?", "Como você gosta de usar?".', 'Repita o que ela disse: "Então você quer algo leve para trabalhar, que não amasse".', 'Mostre 3 opções diferentes e observe a reação para afinar.'],
    frase: '"Me conta: é para usar no dia a dia ou para alguma ocasião especial? Assim eu já separo o que tem mais a ver com você."',
    quiz: [['Qual é uma boa pergunta de sondagem?', ['"Vai levar?"', '"É para alguma ocasião especial?"', '"Qual seu tamanho?" e só'], 1], ['Ela não gostou das 2 primeiras peças. E agora?', ['Desistir', 'Perguntar o que não agradou e mostrar outro estilo', 'Mostrar as mesmas em outra cor'], 1], ['Quantas opções mostrar de início?', ['Só uma', 'Umas 3, diferentes entre si', 'A arara inteira'], 1]],
    desafio: 'Faça 2 perguntas abertas antes de mostrar a peça em 5 atendimentos.' },
  pa: { t: 'Vender o look completo', ic: '👗', pq: 'A cliente que leva só a peça que procurou sai com metade do que poderia. Mostrar o look pronto ajuda ela a se imaginar usando.',
    passos: ['Ao separar a peça, já leve 1 complemento: blusa, sapato, cinto ou acessório.', 'No provador, entregue o look montado, não a peça solta.', 'Elogie o conjunto e mostre como fica com cada peça.'],
    frase: '"Separei essa blusa que fica linda com a pantalona. Prova junto para você ver o look completo?"',
    quiz: [['A cliente pediu só uma calça. O que fazer?', ['Mostrar só calças', 'Levar a calça e uma blusa que combine ao provador', 'Perguntar no caixa se quer mais alguma coisa'], 1], ['Quando oferecer o complemento?', ['Só no caixa', 'Ao separar as peças e no provador', 'Nunca, para não parecer insistente'], 1], ['O que mais ajuda a levar 2 peças?', ['Mostrar o look montado no provador', 'Dar desconto', 'Falar rápido'], 0]],
    desafio: 'Ofereça um complemento (look completo) em 5 atendimentos.' },
  ticket: { t: 'Aumentar o ticket médio', ic: '💰', pq: 'O ticket sobe quando a cliente entende o valor da peça. Começar pelo mais barato ou falar de desconto cedo derruba a venda.',
    passos: ['Apresente primeiro as peças de maior valor e da coleção nova.', 'Valorize antes do preço: tecido, caimento, acabamento e quanto ela vai usar.', 'Deixe o desconto e o parcelamento para o fim, só se ela pedir.'],
    frase: '"Esse vestido é de viscose premium, não amassa e vai do trabalho ao jantar. Prova, o caimento dele é outro nível."',
    quiz: [['Por onde começar a mostrar?', ['Pela promoção', 'Pelas peças novas e de maior valor', 'Pelo mais barato'], 1], ['A cliente pergunta o preço logo de cara. O que fazer?', ['Dizer e oferecer desconto', 'Dizer o preço e já falar do tecido e do caimento', 'Fugir da pergunta'], 1], ['Quando falar de parcelamento?', ['No começo', 'No fechamento, se ela precisar', 'Nunca'], 1]],
    desafio: 'Apresente uma peça de maior valor primeiro em 5 atendimentos.' },
  objecoes: { t: 'Contornar o "achei caro" e o "vou pensar"', ic: '🤔', pq: '"Achei caro" e "vou pensar" quase sempre significam que ainda falta segurança. Dá para ajudar sem baixar o preço.',
    passos: ['Concorde e entenda: "Entendo. O que te deixou em dúvida?".', 'Reforce o valor: durabilidade, quantas vezes ela vai usar, como ficou nela.', 'Ofereça uma saída: parcelar, separar a peça até amanhã ou anotar o contato para avisar.'],
    frase: '"Entendo! Ficou tão bonito em você... quer que eu separe até amanhã? Assim você pensa com calma e não corre o risco de acabar o tamanho."',
    quiz: [['A cliente diz "achei caro". Primeira coisa:', ['Dar desconto', 'Entender o que pesou e mostrar o valor da peça', 'Concordar e guardar a peça'], 1], ['Ela diz "vou pensar". O que ajuda?', ['Deixar ir sem nada', 'Oferecer separar a peça e anotar o contato para retorno', 'Insistir até ela levar'], 1], ['Como mostrar o valor?', ['Falar que todo mundo compra', 'Mostrar quantas vezes vai usar e como ficou nela', 'Comparar com a loja do lado'], 1]],
    desafio: 'Use a frase de contorno em 5 objeções (ou anote o contato para retorno).' },
  fechamento: { t: 'Fechar mais vendas', ic: '🤝', pq: 'Muitas clientes gostam da peça mas não são conduzidas até o caixa. Fechar é ajudar ela a decidir.',
    passos: ['Observe os sinais de compra: volta a olhar, pergunta tamanho, pergunta forma de pagamento.', 'Faça uma pergunta de escolha, não de sim/não: "Vai levar a preta ou as duas?".', 'Depois do provador, resuma o que ficou bom e já encaminhe: "Vou levando para o caixa para você".'],
    frase: '"Ficou perfeito! Você prefere levar a preta ou as duas cores? Vou separando no caixa para você."',
    quiz: [['Qual é um sinal de compra?', ['A cliente olha o celular', 'Pergunta se tem outro tamanho ou a forma de pagamento', 'Diz que está com pressa'], 1], ['Qual pergunta fecha melhor?', ['"Vai querer?"', '"Prefere a preta ou as duas?"', '"Gostou?"'], 1], ['Ela gostou de 2 peças e está em dúvida. O que fazer?', ['Deixar decidir sozinha', 'Lembrar como cada uma ficou e sugerir levar as duas', 'Dizer que tanto faz'], 1]],
    desafio: 'Use uma pergunta de escolha para fechar em 5 atendimentos.' },
  posvenda: { t: 'Pós-venda que traz a cliente de volta', ic: '📲', pq: 'Cliente que recebe atenção depois da compra volta mais. O retorno é a venda mais fácil do mês.',
    passos: ['Depois de cada venda, anote a cliente para pós-venda no app.', 'Em 2 ou 3 dias mande mensagem: "Como ficou o look? Usou já?".', 'Quando chegar novidade do estilo dela, avise primeiro ela.'],
    frase: '"Oi Maria! Aqui é a Ana da Amorata 💜 E aí, já estreou o vestido? Chegou uma sandália que vai ficar perfeita com ele, quer que eu separe?"',
    quiz: [['Quando mandar a mensagem de pós-venda?', ['Nunca', 'Em 2 ou 3 dias depois da compra', 'Só no aniversário'], 1], ['O que falar no pós-venda?', ['Só "compre mais"', 'Perguntar como ficou e oferecer algo que combine', 'Mandar a tabela de preços'], 1], ['Por que anotar a cliente no app?', ['Para lembrar o dia certo do retorno', 'Não precisa', 'Para a gerente cobrar'], 0]],
    desafio: 'Faça 5 retornos de pós-venda pelo app (Minhas clientes).' },
};
const TR_FMT = (k, v) => v == null ? '—' : k === 'ticket' ? rs(v).replace(/,\d\d$/, '') : k === 'pa' ? DEC1.format(v) : k === 'posvenda' ? String(Math.round(v)) : Math.round(v * 100) + '%';
const TR_SUB = { abordagem: '"só olhando"', sondagem: '"não gostou do modelo"', pa: 'peças por venda', ticket: 'valor por venda', objecoes: '"caro" / "vou pensar"', fechamento: 'conversão da fila', posvenda: 'retornos feitos' };
let TRX = null;
function carregarTreino(cb) { if (!S || S.cargo !== 'VENDEDORA') return; rodar('treinoSemana', [S.token], (r) => { TRX = r; desenharRaio(); try { desenharAgora(); } catch (e) {} if (cb) cb(r); }, () => {}); }
// barras do raio-x (vendedora vê o dela; gerente vê de qualquer uma)
function barrasRaio(r) {
  const c = el('div', 'card rx'); r.raio.dims.forEach((d) => { const ln = el('div', 'rx-l'), nm = el('div', 'n'); nm.append(el('span', '', d.ic + ' ' + d.nome), el('small', '', TR_SUB[d.k])); const br = el('div', 'rx-b');
    if (d.valor != null && d.loja != null) { const mx = Math.max(d.valor, d.loja) * 1.35 || 1, i = el('i', d.status); i.style.width = Math.min(100, d.valor / mx * 100) + '%'; const m = el('b'); m.style.left = Math.min(99, d.loja / mx * 100) + '%'; br.append(i, m); } else br.append(el('em', '', 'poucos dados'));
    const vv = el('div', 'v'); vv.append(el('b', '', TR_FMT(d.k, d.valor)), el('small', '', 'loja ' + TR_FMT(d.k, d.loja))); ln.append(nm, br, vv); c.append(ln); });
  c.append(el('div', 'sm', '│ = média da loja · verde = melhor que a loja · laranja = atenção · vermelho = foco. Últimos 30 dias.')); return c;
}
function desenharRaio() {
  const box = $('rx-box'); if (!box) return; box.replaceChildren(); if (!TRX || !TRX.raio || S.cargo !== 'VENDEDORA') { box.classList.add('hide'); return; } box.classList.remove('hide');
  const h = el('h2'); h.append(el('span', '', '🔎 Meu raio-x do atendimento')); box.append(h, barrasRaio(TRX)); box.append(cardTreino());
}
function cardTreino() {
  const t = TRX && TRX.treino, k = t ? t.foco : TRX && TRX.raio.foco, c = el('div', 'card tr-foco');
  if (TRX && TRX.anterior && TRX.anterior.melhorou === 'SIM') c.append(el('div', 'tr-ok', '📈 Você melhorou no treino da semana passada (' + TREINOS[TRX.anterior.foco].t + ')! Medalha conquistada 🎖️'));
  if (!k || !TREINOS[k]) { c.append(el('div', 'k', '🏆 SEM PONTO FRACO NESTA SEMANA'), el('div', 't', 'Você está igual ou melhor que a loja em tudo!'), el('div', 's', 'Que tal ajudar uma colega? Compartilhe uma boa prática no Mural ✨')); return c; }
  const T = TREINOS[k], d = TRX.raio.dims.find((x) => x.k === k);
  c.append(el('div', 'k', '🎯 SEU FOCO DESTA SEMANA'), el('div', 't', T.ic + ' ' + T.t), el('div', 's', (d && d.valor != null ? d.nome + ': ' + TR_FMT(k, d.valor) + ' (loja ' + TR_FMT(k, d.loja) + ').' : '') + (TRX.raio.ganho && TRX.raio.foco === k ? ' Chegando na média da loja ≈ +' + rs(TRX.raio.ganho).replace(/,\d\d$/, '') + ' por mês.' : '')));
  const st = el('div', 'st'); [['Lição', t && t.licao], ['Quiz', t && t.quiz != null], ['Desafio ' + ((t && t.desafio) || 0) + '/5', t && t.desafio >= 5]].forEach(([n, ok]) => st.append(el('span', ok ? 'on' : '', (ok ? '✓ ' : '') + n))); c.append(st);
  const b = el('button', 'go', t && t.concluido ? '✅ Treino concluído · rever' : 'Começar treino · 5 min'); b.addEventListener('click', abrirTreino); c.append(b);
  c.append(el('div', 's2', 'Na próxima segunda o app compara seu número desta semana com o de antes.')); return c;
}
function abrirTreino() {
  const t = TRX && TRX.treino, k = t ? t.foco : TRX.raio.foco, T = TREINOS[k]; if (!T) return;
  abrirDet(T.ic + ' ' + T.t, (b) => { const pinta = () => { b.replaceChildren(); const tt = TRX.treino || {};
    const l = el('div', 'card tr-l'); l.append(el('b', '', 'Por que importa'), el('p', '', T.pq), el('b', '', 'Como fazer')); const ol = el('ol'); T.passos.forEach((p) => ol.append(el('li', '', p))); l.append(ol, el('div', 'fr', T.frase));
    if (!tt.licao) { const ok = el('button', 'btn pri', '✓ Li a lição'); ok.addEventListener('click', () => { ok.disabled = true; rodar('treinoMarcar', [S.token, 'licao'], (r) => { TRX = r; pinta(); desenharRaio(); }); }); l.append(ok); } else l.append(el('div', 'tr-ok', '✓ Lição lida')); b.append(l);
    const qz = el('div', 'card'); qz.append(el('b', '', '🧠 Quiz rápido')); if (tt.quiz != null) qz.append(el('div', 'tr-ok', '✓ Quiz feito: ' + tt.quiz + ' de 3'));
    else { let ac = 0, resp = 0; T.quiz.forEach(([p, ops, cor], i) => { qz.append(el('div', 'tr-p', (i + 1) + '. ' + p)); const g = el('div'); ops.forEach((o, j) => { const x = el('button', 'tr-o', o); x.type = 'button'; x.addEventListener('click', () => { if (g.dataset.r) return; g.dataset.r = 1; resp++; if (j === cor) ac++; x.classList.add(j === cor ? 'ok' : 'no'); if (j !== cor) g.children[cor].classList.add('ok');
      if (resp === 3) rodar('treinoMarcar', [S.token, 'quiz', ac], (r) => { TRX = r; toast(ac === 3 ? 'Acertou tudo! 🎉' : ac + ' de 3 · confira as respostas certas em verde'); setTimeout(pinta, 1500); desenharRaio(); }); }); g.append(x); }); qz.append(g); }); }
    b.append(qz);
    const ds = el('div', 'card tr-d'); ds.append(el('b', '', '🏁 Desafio na loja'), el('div', 'sm', T.desafio + ' Marque aqui cada vez que fizer:')); const cn = el('div', 'cnt'); for (let i = 1; i <= 5; i++) { const x = el('button', i <= tt.desafio ? 'on' : '', i <= tt.desafio ? '✓' : String(i)); x.type = 'button'; x.addEventListener('click', () => { const v = i <= tt.desafio ? -1 : 1; if (v === 1 && i !== tt.desafio + 1) return; rodar('treinoMarcar', [S.token, 'desafio', v], (r) => { TRX = r; pinta(); desenharRaio(); if (r.treino && r.treino.concluido && v === 1 && r.treino.desafio === 5) toast('Treino da semana concluído! 🎉 Na segunda sai o resultado.'); }); }); cn.append(x); } ds.append(cn); b.append(ds);
    b.append(el('div', 'card sm', '📈 Resultado: na próxima segunda o app compara seu número desta semana com o de antes. Melhorou → medalha 📈 Evoluiu no treino e o próximo ponto.')); };
    pinta(); });
}
// --- Gestão › 🎓 Treinos ---
function desenharTreinosEq(r) {
  const b = $('g-tre'); b.replaceChildren(); b.append(el('div', 'sub', r.loja + ' · semana de ' + isoBR(r.semana).slice(0, 5) + ' · raio-x dos últimos 30 dias'));
  const c = el('div', 'card'), tb = el('table', 'tr-tb'), hd = el('tr'); ['Consultora', 'Foco', 'Treino', 'Semana passada'].forEach((t) => hd.append(el('th', '', t))); tb.append(hd);
  r.pessoas.forEach((p) => { const tr = el('tr'); tr.style.cursor = 'pointer'; const T = TREINOS[p.foco];
    tr.append(el('td', '', primeiroNome(p.nome)), el('td', '', T ? T.ic + ' ' + (r.pessoas && p.raio.dims.find((d) => d.k === p.foco) ? p.raio.dims.find((d) => d.k === p.foco).nome : '') : '🏆 sem foco'));
    const t = p.treino; tr.append(el('td', '', !t ? 'ainda não abriu' : t.concluido ? '✅ feito' : '⏳ ' + [t.licao, t.quiz != null, t.desafio >= 5].filter(Boolean).length + '/3'));
    const a = p.anterior; tr.append(el('td', a && a.melhorou === 'SIM' ? 'up' : a && a.melhorou === 'NAO' ? 'dn' : '', !a ? '—' : a.melhorou === 'SIM' ? '↑ melhorou' : a.melhorou === 'NAO' ? '↓ não melhorou' : a.melhorou === 'SEM DADOS' ? 'poucos dados' : '…'));
    tr.addEventListener('click', () => abrirRaioPessoa(p, r)); tb.append(tr); }); c.append(tb); b.append(c);
  if (r.maior && TREINOS[r.maior.k]) b.append(el('div', 'card sm', '📊 Maior dificuldade da loja: ' + TREINOS[r.maior.k].ic + ' ' + TREINOS[r.maior.k].t + ' (' + r.maior.n + ' de ' + r.maior.total + ' consultoras). Sugestão: tema da reunião do dia.'));
  b.append(el('div', 'sm', 'Toque na consultora para ver o raio-x completo e o roteiro da conversa 1:1. Cada consultora vê só o próprio raio-x.'));
}
function abrirRaioPessoa(p, r) {
  abrirDet('🔎 ' + primeiroNome(p.nome), (b) => { b.append(barrasRaio(p));
    const ok = p.raio.dims.filter((d) => d.gap != null).sort((a, x) => a.gap - x.gap), forte = ok[0], f = p.raio.dims.find((d) => d.k === p.foco), T = TREINOS[p.foco];
    const c = el('div', 'card'); c.append(el('b', '', '🗣️ Roteiro para a conversa 1:1')); const ol = el('ol');
    if (forte && forte.gap < 0) ol.append(el('li', '', 'Comece pelo ponto forte: ' + forte.nome.toLowerCase() + ' ' + TR_FMT(forte.k, forte.valor) + ' (loja ' + TR_FMT(forte.k, forte.loja) + ').'));
    if (f && T) { ol.append(el('li', '', 'Mostre o ponto a melhorar: ' + f.nome.toLowerCase() + ' ' + TR_FMT(f.k, f.valor) + ' x loja ' + TR_FMT(f.k, f.loja) + '.')); ol.append(el('li', '', 'Combine a ação da semana: ' + T.desafio)); ol.append(el('li', '', 'Treine a frase junto: ' + T.frase)); }
    else ol.append(el('li', '', 'Ela está igual ou acima da loja em tudo: reconheça e peça para ela compartilhar uma boa prática no Mural.'));
    ol.append(el('li', '', 'Registre o combinado no Plano do mês (Gestão › Planos).')); c.append(ol); b.append(c); });
}
function carregarAprender() {
  carregarTrilha(); carregarTreino();
  desenharManual(); if (!QZ) novoQuiz(); else desenharQuiz();
  $('a-dica-novo').classList.toggle('hide', !chefe());
  rodar('dicasGerente', [S.token], desenharDicas, () => {});
}
// ---------- Escola Amorata: trilha com módulos e quiz ----------
const TRILHA_Q = {
  'Abordagem': [['Uma cliente entra enquanto você atende outra. O que fazer?', ['Ignorar até terminar', 'Cumprimentar e dizer "já te atendo"', 'Pedir para ela esperar lá fora'], 1], ['Qual abertura funciona melhor?', ['"Posso ajudar?"', '"Já conhece a coleção nova? Chegou ontem!"', '"Procurando algo específico?"'], 1], ['A cliente quer olhar sozinha. Você:', ['Fica atrás dela o tempo todo', 'Diz "fica à vontade, estou aqui do lado" e fica atenta', 'Volta para o celular'], 1]],
  'Sondagem': [['O objetivo da sondagem é:', ['Mostrar o máximo de peças', 'Entender ocasião, estilo e tamanho antes de sugerir', 'Falar logo dos preços'], 1], ['Repetir o que a cliente disse serve para:', ['Ganhar tempo', 'Mostrar que você entendeu e gerar confiança', 'Nada'], 1], ['Uma boa pista do gosto da cliente é:', ['O que ela está vestindo', 'O carro dela', 'O horário'], 0]],
  'Demonstração': [['Por que levar a cliente ao provador?', ['Porque quem prova compra muito mais', 'Para ela descansar', 'Para liberar a arara'], 0], ['Vender o benefício é dizer:', ['"É de linho"', '"É de linho, fresquinho para o calor e não amassa fácil"', '"É a última"'], 1], ['Ao levar peças ao provador, leve:', ['Só o tamanho pedido', 'O tamanho pedido, um a mais e uma peça que combine', 'Todas as cores'], 1]],
  'Objeções': [['"Achei caro." O melhor é:', ['Dar desconto na hora', 'Mostrar o valor: tecido, caimento, usos e formas de pagamento', 'Concordar e mudar de assunto'], 1], ['"Vou pensar." Você:', ['Insiste até ela comprar', 'Pergunta com carinho qual ficou a dúvida', 'Encerra o atendimento'], 1], ['"Não tem meu tamanho." Você:', ['Diz que acabou', 'Oferece peça parecida, vê outra loja e anota o contato', 'Sugere um tamanho maior'], 1]],
  'Fechamento e PA': [['Um sinal de compra é quando a cliente:', ['Volta ao espelho e pergunta do pagamento', 'Olha o celular', 'Diz "só olhando"'], 0], ['Para aumentar o PA você:', ['Dá desconto em tudo', 'Sugere um complemento que fecha o look', 'Atende mais rápido'], 1], ['Na hora de fechar:', ['Pressiona para decidir logo', 'Sugere sem pressionar: "Vamos separar esse para você?"', 'Espera ela pedir'], 1]],
  'Pós-venda': [['Depois da venda, o mais importante é:', ['Esquecer a cliente', 'Pegar o WhatsApp para avisar das novidades', 'Dar um brinde caro'], 1], ['Uma boa mensagem de pós-venda é:', ['"Compre mais!"', '"Oi! Como ficou o vestido no casamento? Manda foto!"', 'Nenhuma'], 1], ['O cashback perto de vencer é:', ['Um ótimo motivo para chamar a cliente de volta', 'Problema da cliente', 'Algo para não comentar'], 0]],
};
let TR = null;
function carregarTrilha() {
  google.script.run.withSuccessHandler(desenharTrilha).withFailureHandler(() => {}).trilha(S.token);
  if (chefe()) google.script.run.withSuccessHandler((l) => { const b = $('tr-eq'); b.replaceChildren(); $('tr-eq-box').classList.toggle('hide', !l.length); l.forEach((x) => { const d = el('div', 'rk'), w = el('div', 'who'); w.append(el('b', '', x.nome), el('span', '', x.loja)); const br = el('div', 'barra'), bi = el('i', x.feitos === x.total ? 'ok' : ''); bi.style.width = x.feitos / x.total * 100 + '%'; br.append(bi); w.append(br); d.append(el('div', 'po', x.feitos === x.total ? '🎓' : ''), w, el('div', 'n', x.feitos + '/' + x.total)); b.append(d); }); }).withFailureHandler(() => {}).trilhaEquipe(S.token, 'TODAS');
}
function desenharTrilha(r) {
  TR = r; const box = $('tr-box'); box.replaceChildren(); const n = r.feitos.length, tot = r.modulos.length;
  $('tr-n').textContent = n + ' de ' + tot;
  box.append(el('div', 'sub', n === tot ? 'Você concluiu a trilha! 🎓 Pode rever os módulos quando quiser.' : 'Módulos curtos de vendas: leia as dicas e faça o quiz de 3 perguntas. Acertando 2, libera o próximo.'));
  const pb = el('div', 'trb'), pi = el('i'); pi.style.width = n / tot * 100 + '%'; pb.append(pi); box.append(pb);
  let liberado = true;
  r.modulos.forEach((m, i) => {
    const ok = r.feitos.indexOf(m) >= 0, lock = !ok && !liberado, prox = !ok && liberado;
    const b = el('button', 'mod' + (ok ? ' ok' : '') + (lock ? ' lock' : '') + (prox ? ' prox' : '')), t = el('div');
    t.append(el('b', '', (i + 1) + '. ' + m), el('span', '', ok ? 'Concluído' : lock ? 'Conclua o módulo anterior' : '3 dicas + quiz · 3 min'));
    b.append(el('div', 'ic2', ok ? '✓' : lock ? '🔒' : '▶'), t);
    if (!lock) b.addEventListener('click', () => abrirModulo(m));
    box.append(b); if (!ok) liberado = false;
  });
}
function abrirModulo(m) {
  $('sh-t').textContent = '🎓 ' + m; $('sh-s').textContent = 'Leia com calma. Depois, 3 perguntas rápidas.';
  const o = $('sh-o'); o.replaceChildren();
  (MANUAL[m] || []).forEach(([t, x]) => { const d = el('div', 'dica'); d.append(el('b', '', t), el('p', '', x)); o.append(d); });
  const q = el('button', 'btn pri big', 'Fazer o quiz'); q.style.marginTop = '12px'; q.addEventListener('click', () => quizModulo(m, 0, 0)); const c = el('button', 'btn big', 'Depois'); c.addEventListener('click', fechar);
  o.append(q, c); $('sheet').classList.remove('hide'); $('sh-o').scrollTop = 0;
}
function quizModulo(m, i, acertos) {
  const qs = TRILHA_Q[m], [perg, ops, cert] = qs[i];
  $('sh-t').textContent = m + ' · pergunta ' + (i + 1) + ' de ' + qs.length; $('sh-s').textContent = perg;
  const o = $('sh-o'); o.replaceChildren(); let resp = false;
  ops.forEach((t, j) => { const b = el('button', 'qop', t); b.addEventListener('click', () => {
    if (resp) return; resp = true; const certo = j === cert; if (certo) acertos++;
    b.classList.add(certo ? 'cert' : 'err'); if (!certo) o.children[cert].classList.add('cert');
    const nx = el('button', 'btn pri big', i < qs.length - 1 ? 'Próxima' : 'Ver resultado'); nx.style.marginTop = '6px';
    nx.addEventListener('click', () => { if (i < qs.length - 1) quizModulo(m, i + 1, acertos); else fimModulo(m, acertos, qs.length); }); o.append(nx);
  }); o.append(b); });
  $('sheet').classList.remove('hide');
}
function fimModulo(m, acertos, total) {
  $('sh-t').textContent = acertos >= total - 1 ? '🎉 Módulo concluído!' : 'Quase lá!'; $('sh-s').textContent = 'Você acertou ' + acertos + ' de ' + total + '.';
  const o = $('sh-o'); o.replaceChildren(el('div', 'vazio', 'Salvando…'));
  rodar('concluirModulo', [S.token, m, acertos, total], (r) => {
    desenharTrilha(r); o.replaceChildren();
    o.append(el('div', 'sub', r.passou ? (r.feitos.length === r.modulos.length ? 'Você concluiu toda a trilha! A medalha 🎓 já é sua.' : 'Próximo módulo liberado. Bora continuar!') : 'Releia as dicas e tente de novo: precisa acertar 2 de 3.'));
    const b = el('button', 'btn pri big', r.passou ? 'Continuar' : 'Tentar de novo'); b.style.marginTop = '10px'; b.addEventListener('click', () => { if (r.passou) fechar(); else abrirModulo(m); }); o.append(b);
    if (r.formou) setTimeout(() => checarMedalhas(null, true), 600);
  }, () => { o.replaceChildren(el('div', 'vazio', 'Não consegui salvar agora.')); const b = el('button', 'btn pri big', 'Tentar de novo'); b.addEventListener('click', () => abrirModulo(m)); o.append(b); });
}
function desenharManual() {
  const cs = $('a-cats'); cs.replaceChildren(); Object.keys(MANUAL).forEach((k) => { const b = el('button', k === A_CAT ? 'on' : '', k); b.addEventListener('click', () => { A_CAT = k; desenharManual(); }); cs.append(b); });
  const l = $('a-lista'); l.replaceChildren(); MANUAL[A_CAT].forEach(([t, x]) => { const d = el('div', 'dica'); d.append(el('b', '', t), el('p', '', x)); l.append(d); });
}
function desenharDicas(lst) {
  const box = $('a-dicas'); box.replaceChildren();
  if (!lst.length) box.append(el('div', 'vazio', chefe() ? 'Compartilhe uma dica com a sua equipe 💡' : 'Quando a gerência publicar dicas, elas aparecem aqui.'));
  lst.forEach((d) => { const c = el('div', 'dica ger'); c.append(el('b', '', d.titulo), el('p', '', d.texto), el('div', 'sub', primeiroNome(d.nome) + ' · ' + d.loja + ' · ' + d.quando.slice(0, 10)));
    if (d.podeApagar) { const a = el('button', 'btn sm', 'Apagar'); a.style.marginTop = '6px'; a.addEventListener('click', () => escolher('Apagar dica?', d.titulo, [['Apagar', 'bad', () => { fechar(); rodar('apagarDica', [S.token, d.id], desenharDicas); }]])); c.append(a); }
    box.append(c); });
}
$('a-dica-novo').addEventListener('click', () => {
  $('sh-t').textContent = 'Nova dica 💡'; $('sh-s').textContent = 'Sua equipe recebe um aviso no sininho.';
  const o = $('sh-o'); o.replaceChildren();
  const t = el('input'); t.placeholder = 'Título (ex.: Como apresentar a coleção nova)'; t.maxLength = 80; t.style.width = '100%';
  const x = el('textarea'); x.placeholder = 'Escreva a dica…'; x.maxLength = 1000; x.style.cssText = 'width:100%;min-height:120px;margin-top:8px';
  const ok = el('button', 'btn big pri', 'Publicar dica'); ok.addEventListener('click', () => { ok.disabled = true; rodar('salvarDica', [S.token, t.value, x.value], (l) => { fechar(); desenharDicas(l); toast('Dica publicada 💡'); }, () => { ok.disabled = false; }); });
  const c = el('button', 'btn big', 'Cancelar'); c.addEventListener('click', fechar); o.append(t, x, ok, c);
  $('sheet').classList.remove('hide');
});
function novoQuiz() {
  const idx = QUIZ.map((_, i) => i).sort(() => Math.random() - 0.5).slice(0, 5);
  QZ = { qs: idx, i: -1, acertos: 0, resp: null }; desenharQuiz();
}
function desenharQuiz() {
  const box = $('a-quiz'); box.replaceChildren();
  if (QZ.i < 0) { box.append(el('b', '', 'Teste seus conhecimentos de venda'), el('div', 'sub', '5 perguntas rápidas. Acerte todas e ganhe a medalha 📚 Nota 10!')); const b = el('button', 'btn pri', 'Começar quiz'); b.style.marginTop = '10px'; b.addEventListener('click', () => { QZ.i = 0; desenharQuiz(); }); box.append(b); return; }
  if (QZ.i >= QZ.qs.length) {
    const t = QZ.qs.length, a = QZ.acertos;
    box.append(el('b', '', a === t ? '🎉 Perfeito! ' + a + ' de ' + t : a >= 3 ? '👏 Muito bem! ' + a + ' de ' + t : '💪 ' + a + ' de ' + t + ' — dá uma olhada no manual abaixo e tente de novo!'));
    const b = el('button', 'btn pri', 'Jogar de novo'); b.style.marginTop = '10px'; b.addEventListener('click', novoQuiz); box.append(el('div'), b); return;
  }
  const q = QUIZ[QZ.qs[QZ.i]];
  box.append(el('div', 'sub', 'Pergunta ' + (QZ.i + 1) + ' de ' + QZ.qs.length), el('b', '', q[0]));
  q[1].forEach((op, k) => { const b = el('button', 'q-op', op);
    if (QZ.resp != null) { if (k === q[2]) b.classList.add('certa'); else if (k === QZ.resp) b.classList.add('errada'); b.disabled = true; }
    b.addEventListener('click', () => { QZ.resp = k; if (k === q[2]) QZ.acertos++; desenharQuiz(); });
    box.append(b); });
  if (QZ.resp != null) {
    box.append(el('div', 'sub', QZ.resp === q[2] ? '✅ Acertou!' : '❌ A resposta certa está em verde.'));
    const n = el('button', 'btn pri', QZ.i + 1 < QZ.qs.length ? 'Próxima' : 'Ver resultado'); n.style.marginTop = '8px';
    n.addEventListener('click', () => { QZ.i++; QZ.resp = null; if (QZ.i >= QZ.qs.length) rodar('quizCompleto', [S.token, QZ.acertos, QZ.qs.length], (g) => { if (g) toast('📚 Medalha Nota 10 conquistada!'); }, () => {}); desenharQuiz(); });
    box.append(el('div'), n);
  }
}
// ---------- instalar no celular ----------
function guiaInstalar() {
  const ios = /iPhone|iPad|iPod/i.test(navigator.userAgent);
  $('sh-t').textContent = '📲 Instalar no celular'; $('sh-s').textContent = ios ? 'No iPhone, use o Safari:' : 'No Android, use o Chrome:';
  const o = $('sh-o'); o.replaceChildren();
  const passos = ios ? ['Abra o link do app no <b>Safari</b>.', 'Toque no botão <b>Compartilhar</b> (quadrado com seta para cima).', 'Escolha <b>Adicionar à Tela de Início</b>.', 'Dê o nome <b>Amorata Equipe</b> e toque em <b>Adicionar</b>.']
    : ['Abra o link do app no <b>Chrome</b>.', 'Toque nos <b>três pontinhos ⋮</b> no canto de cima.', 'Escolha <b>Adicionar à tela inicial</b> (ou <b>Instalar app</b>).', 'Dê o nome <b>Amorata Equipe</b> e confirme.'];
  const ol = el('ol', 'guia'); passos.forEach((t) => { const li = el('li'); li.innerHTML = t; ol.append(li); }); o.append(ol);
  o.append(el('div', 'sub', 'Pronto! O ícone fica na tela do celular e o app abre com um toque. Seu login fica salvo.'));
  const b = el('button', 'btn big pri', 'Entendi'); b.addEventListener('click', fechar); o.append(b);
  $('sheet').classList.remove('hide');
}
$('a-inst-b').addEventListener('click', guiaInstalar);
// ---------- gestão: vendas do USE, metas e escala ----------
let G_ABA = 'imp', GI = null, GM = null, GE = null;
const isoBR = (d) => d ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4) : '';
const diaISO = (k) => { const d = new Date(Date.now() + k * 864e5); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const ontemISO = () => { const d = new Date(Date.now() - 864e5); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
// ---------- banco de horas ----------
let BH = { loja: '', r: null, aberto: {} };
const hm = (m) => { if (m == null) return '—'; const s = m < 0 ? '−' : '', a = Math.abs(Math.round(m)), h = Math.floor(a / 60), mi = a % 60; return s + h + 'h' + (mi ? String(mi).padStart(2, '0') : ''); };
const lerHoras = (t) => { t = String(t || '').trim().toLowerCase().replace(/\s/g, ''); let m; if ((m = t.match(/^(\d+)(?:h|:)(\d{1,2})?(?:min)?$/))) return (+m[1]) * 60 + (+(m[2] || 0)); if ((m = t.match(/^(\d+)min$/))) return +m[1]; if ((m = t.match(/^(\d+(?:[.,]\d+)?)$/))) return Math.round(parseFloat(m[1].replace(',', '.')) * 60); return null; };
const BH_TIPO = { COMP: ['➖', 'Compensação'], CRED: ['➕', 'Hora extra'], SALDO: ['📝', 'Saldo do DPATEC'] };
function desenharBH(r) {
  BH.r = r; const b = $('g-bh'); b.replaceChildren();
  const top = el('div', 'card'); top.append(el('b', '', '⏱️ Banco de horas das vendedoras'), el('div', 'sub', 'O saldo parte do último fechamento do DPATEC (lido automaticamente do espelho de ponto, junto com o horário de saída de cada uma). A gerente marca as compensações — folga, saída antes ou entrada mais tarde — e o saldo vai baixando aqui. O banco não pode ficar negativo: o que passar é descontado na folha.'));
  if (r.admin) { const sl = el('select'); sl.style.marginTop = '8px'; [['TODAS', 'Todas as lojas']].concat(LOJAS_TODAS.map((l) => [l, l])).forEach(([v, t]) => { const o = new Option(t, v); if (v === BH.loja) o.selected = true; sl.append(o); }); sl.addEventListener('change', () => { BH.loja = sl.value; rodar('bhLista', [S.token, BH.loja], desenharBH); }); top.append(sl); }
  top.append(el('div', 'sub', '👥 ' + r.pessoas.length + ' vendedora(s) · saldo total ' + hm(r.total)));
  if (r.admin) top.append(el('div', 'sub', '🤖 O saldo do mês entra sozinho: todo dia às 6h o app lê o "Saldo Banc" dos espelhos de ponto enviados para assinatura.' + (r.auto ? ' Última leitura: ' + r.auto : '')));
  b.append(top);
  if (!r.pessoas.length) { b.append(el('div', 'vazio', 'Nenhuma vendedora ativa nesta loja.')); return; }
  r.pessoas.forEach((p) => {
    const c = el('div', 'card bh-p'), h = el('div', 'bh-h'), sd = el('div', 'bh-s' + (p.saldo == null ? ' z' : p.saldo < 0 ? ' neg' : p.saldo < 120 ? ' bx' : ''), p.saldo == null ? 'sem saldo' : hm(p.saldo));
    const nm = el('div'); nm.append(el('b', '', p.nome + (r.lojas.length > 1 ? ' · ' + p.loja : '')), el('div', 'sub', p.base ? 'DPATEC ' + isoBR(p.base.data).slice(0, 5) + ': ' + hm(p.base.min) + (p.comp30 ? ' · compensou ' + hm(p.comp30) + ' em 30 dias' : '') : 'falta lançar o saldo do DPATEC'));
    h.append(nm, sd); c.append(h);
    { const hs = p.horario || [], DSn = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'], sa = [...new Set(hs.map((x) => x.saida))], ger = hs.some((x) => x.fonte === 'gerente');
      const lh = el('div', 'sub bh-hor', hs.length ? '🕘 Saída ' + (sa.length === 1 ? 'às ' + sa[0] : hs.slice().sort((a, b) => a.dow - b.dow).map((x) => DSn[x.dow] + ' ' + x.saida).join(' · ')) + (ger ? ' (definido pela gerente)' : ' (do espelho de ponto)') + ' · aviso para sair da fila 15 min antes' : '🕘 Horário de saída ainda não cadastrado — sem aviso para sair da fila');
      const eb = el('button', 'btn sm', hs.length ? 'Alterar saída' : 'Definir saída'); eb.style.marginLeft = '6px'; eb.addEventListener('click', async () => { const v = await pergunta_('Horário de saída de ' + p.nome + ' (ex.: 22:00). Deixe vazio para usar o do espelho de ponto.', ger ? sa[0] : ''); if (v === null) return; rodar('salvarSaida', [S.token, p.usuario, v.trim()], () => { toast('Horário de saída salvo'); rodar('bhLista', [S.token, BH.loja], desenharBH); }); });
      lh.append(eb); c.append(lh); }
    // evolução do saldo (do mais antigo ao atual)
    const pts = p.hist.slice().reverse().map((x) => x.saldo).filter((x) => x != null);
    if (pts.length > 1) { const W = 300, H = 46, mx = Math.max(...pts, 60), mn = Math.min(0, ...pts), X = (i) => 4 + i * (W - 8) / (pts.length - 1), Y = (v) => H - 6 - (v - mn) / (mx - mn || 1) * (H - 12);
      const sg = sv('svg', { viewBox: '0 0 ' + W + ' ' + H, width: '100%', height: H }); sg.append(sv('polyline', { points: pts.map((v, i) => X(i) + ',' + Y(v)).join(' '), fill: 'none', stroke: '#6e2349', 'stroke-width': 2 })); if (mn < 0) sg.append(sv('line', { x1: 0, x2: W, y1: Y(0), y2: Y(0), stroke: '#c0392b', 'stroke-dasharray': '3 3' })); sg.append(sv('circle', { cx: X(pts.length - 1), cy: Y(pts[pts.length - 1]), r: 3.5, fill: '#6e2349' })); c.append(sg); }
    const ops = el('div'); ops.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;margin-top:8px';
    const bc = el('button', 'btn sm pri', '➖ Marcar compensação'); bc.addEventListener('click', () => formBH(p, 'COMP')); ops.append(bc);
    if (r.admin) { const bs = el('button', 'btn sm', '📝 Saldo do DPATEC'); bs.addEventListener('click', () => formBH(p, 'SALDO')); ops.append(bs); }
    const bv = el('button', 'btn sm', (BH.aberto[p.usuario] ? 'Esconder' : 'Ver') + ' histórico (' + p.hist.length + ')'); bv.addEventListener('click', () => { BH.aberto[p.usuario] = !BH.aberto[p.usuario]; desenharBH(BH.r); }); if (p.hist.length) ops.append(bv); c.append(ops);
    if (BH.aberto[p.usuario]) { const l = el('div', 'bh-hist'); p.hist.forEach((x) => { const ln = el('div', 'bh-ln'), t = BH_TIPO[x.tipo] || ['•', x.tipo]; ln.append(el('span', 'd', isoBR(x.data).slice(0, 5)), el('span', 'tx', t[0] + ' ' + t[1] + (x.tipo === 'SALDO' ? ' ' + hm(x.min) : ' ' + hm(Math.abs(x.min))) + (x.obs ? ' · ' + x.obs : '') + ' · ' + x.porNome), el('b', 'sd', hm(x.saldo)));
      if (r.admin || (x.meu && x.tipo !== 'SALDO')) { const a = el('button', 'xb', '×'); a.title = 'Apagar'; a.addEventListener('click', async () => { if (await confirma_('Apagar este lançamento?')) rodar('bhApagar', [S.token, x.id, BH.loja], (rr) => { desenharBH(rr); toast('Lançamento apagado'); }); }); ln.append(a); } l.append(ln); }); c.append(l); }
    b.append(c);
  });
}
function formBH(p, tipo) {
  if (tipo !== 'COMP') return formBHSaldo(p, tipo);
  const f = el('div', 'card'); f.id = 'bh-form';
  const toM = (t) => { const m = String(t || '').match(/^(\d{1,2}):(\d{2})/); return m ? +m[1] * 60 + +m[2] : null; };
  const dt = el('input'); dt.type = 'date'; dt.value = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  const horDe = () => { const w = new Date(dt.value + 'T12:00:00Z').getUTCDay(); return (p.horario || []).find((x) => x.dow === w) || null; };
  // duração em horas + minutos (selects: sem confusão entre "hora do relógio" e "quantidade de horas")
  const dur = (hIni, mIni) => { const w = el('div'); w.style.cssText = 'display:flex;gap:8px;align-items:center'; const h = el('select'), m = el('select'); for (let i = 0; i <= 12; i++) h.append(new Option(i + ' h', i)); [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55].forEach((x) => m.append(new Option(String(x).padStart(2, '0') + ' min', x))); h.value = hIni || 0; m.value = mIni || 0; w.append(h, m); w.val = () => +h.value * 60 + +m.value; w.set = (t) => { h.value = Math.min(12, Math.floor(t / 60)); m.value = Math.round((t % 60) / 5) * 5 % 60; }; [h, m].forEach((x) => x.addEventListener('change', calc)); return w; };
  const relogio = () => { const i = el('input'); i.type = 'time'; i.step = 300; i.addEventListener('input', calc); i.addEventListener('change', calc); return i; };
  const OP = [['folga', '🏖️', 'Folgou o dia inteiro'], ['saida', '🏃', 'Saiu mais cedo'], ['entrada', '⏰', 'Chegou mais tarde'], ['intervalo', '🍽️', 'Intervalo maior'], ['outro', '✏️', 'Outro']];
  let op = 'folga'; const ops = el('div'); ops.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:6px';
  const btns = OP.map(([k, e, t]) => { const b = el('button', 'btn', e + ' ' + t); b.style.cssText = 'text-align:left;justify-content:flex-start'; b.addEventListener('click', () => { op = k; montar(); }); ops.append(b); return [k, b]; });
  const area = el('div'), res = el('div', 'motiva'); res.style.marginTop = '10px';
  const jor = dur(7, 20), hSai = relogio(), hNorm = relogio(), hEnt = relogio(), dInt = dur(0, 30), dOut = dur(1, 0);
  const obs = el('input'); obs.placeholder = 'observação (opcional)'; obs.maxLength = 80;
  const lab = (x, i, dica) => { const l = el('label', 'sub', x); l.style.cssText = 'display:block;margin-top:10px'; l.append(i); if (dica) l.append(el('div', 'sub', dica)); return l; };
  let minutos = 0, erro = '';
  function calc() {
    erro = ''; const hr = horDe();
    if (op === 'folga') minutos = jor.val();
    else if (op === 'saida') { const n = toM(hNorm.value), x = toM(hSai.value); minutos = n != null && x != null ? n - x : 0; if (x == null) erro = 'Informe que horas ela saiu.'; else if (n == null) erro = 'Informe a saída normal dela.'; else if (minutos <= 0) erro = 'A hora que ela saiu precisa ser antes da saída normal.'; }
    else if (op === 'entrada') { const n = toM(hNorm.value), x = toM(hEnt.value); minutos = n != null && x != null ? x - n : 0; if (x == null) erro = 'Informe que horas ela chegou.'; else if (n == null) erro = 'Informe a entrada normal dela.'; else if (minutos <= 0) erro = 'A hora que ela chegou precisa ser depois da entrada normal.'; }
    else if (op === 'intervalo') minutos = dInt.val(); else minutos = dOut.val();
    if (!erro && minutos <= 0) erro = 'Escolha quantas horas.';
    res.replaceChildren(); if (erro) { res.className = 'aviso-meta'; res.textContent = erro; return; }
    res.className = 'motiva'; res.append(el('b', '', '➖ Vai descontar ' + hm(minutos) + ' do banco')); if (p.saldo != null) res.append(el('div', 'sub', 'Saldo passa de ' + hm(p.saldo) + ' para ' + hm(p.saldo - minutos) + (p.saldo - minutos < 0 ? ' ⚠️ (o que passar é descontado na folha)' : '')));
  }
  function montar() {
    btns.forEach(([k, b]) => b.classList.toggle('pri', k === op)); area.replaceChildren(); const hr = horDe();
    if (op === 'folga') { area.append(lab('Quantas horas ela trabalharia nesse dia?', jor, 'É a jornada normal do dia (sem o intervalo). Esse total sai do banco.')); }
    if (op === 'saida') { hNorm.value = hr && hr.saida ? hr.saida : hNorm.value; area.append(lab('Que horas ela saiu?', hSai), lab('Saída normal dela nesse dia', hNorm, hr && hr.saida ? 'Do horário cadastrado. Ajuste se for diferente.' : 'Horário não cadastrado: informe a saída normal.')); }
    if (op === 'entrada') { hNorm.value = hr && hr.entrada ? hr.entrada : hNorm.value; area.append(lab('Que horas ela chegou?', hEnt), lab('Entrada normal dela nesse dia', hNorm, hr && hr.entrada ? 'Do horário cadastrado. Ajuste se for diferente.' : 'Horário não cadastrado: informe a entrada normal.')); }
    if (op === 'intervalo') area.append(lab('Quanto tempo de intervalo a MAIS ela fez?', dInt));
    if (op === 'outro') area.append(lab('Quantas horas foram compensadas?', dOut));
    calc();
  }
  dt.addEventListener('change', montar);
  const vai = el('button', 'btn pri', 'Salvar'), nao = el('button', 'btn', 'Cancelar');
  vai.addEventListener('click', () => { calc(); if (erro) { toast(erro); return; }
    const txt = OP.find((x) => x[0] === op)[2] + (op === 'saida' ? ' (saiu ' + hSai.value + ', normal ' + hNorm.value + ')' : op === 'entrada' ? ' (chegou ' + hEnt.value + ', normal ' + hNorm.value + ')' : '');
    vai.disabled = true; rodar('bhSalvar', [S.token, { usuario: p.usuario, data: dt.value, tipo: 'COMP', minutos: minutos, obs: txt + (obs.value.trim() ? ' — ' + obs.value.trim() : ''), lojaVer: BH.loja }], (rr) => { escolherFechar(); desenharBH(rr); toast('Compensação de ' + p.nome + ' salva: ' + hm(minutos)); }, () => { vai.disabled = false; }); });
  nao.addEventListener('click', escolherFechar);
  f.append(el('b', '', '➖ Compensação · ' + p.nome), el('div', 'sub', 'Saldo atual: ' + hm(p.saldo)), lab('Dia da compensação', dt), el('div', 'sub', 'O que aconteceu?'), ops, area, res, lab('Observação', obs));
  f.children[3].style.marginTop = '10px';
  const bx = el('div'); bx.style.cssText = 'display:flex;gap:8px;margin-top:10px'; bx.append(vai, nao); f.append(bx);
  const ov = el('div', 'bh-ov'); ov.id = 'bh-ov'; ov.append(f); ov.addEventListener('click', (e) => { if (e.target === ov) escolherFechar(); }); document.body.append(ov); montar();
}
function formBHSaldo(p, tipo) {
  const t = BH_TIPO[tipo], f = el('div', 'card'); f.id = 'bh-form';
  const dt = el('input'); dt.type = 'date'; dt.value = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  const hr = el('input'); hr.placeholder = tipo === 'SALDO' ? 'saldo, ex.: 12:30' : 'horas, ex.: 2:00 ou 1,5'; hr.inputMode = 'decimal';
  const mot = el('select'); (tipo === 'COMP' ? ['Folga (dia inteiro)', 'Saída antecipada', 'Entrada mais tarde', 'Intervalo maior', 'Outro'] : tipo === 'CRED' ? ['Hora extra', 'Evento / inventário', 'Domingo / feriado', 'Outro'] : ['Fechamento do mês no DPATEC']).forEach((x) => mot.append(new Option(x, x)));
  const obs = el('input'); obs.placeholder = 'observação (opcional)'; obs.maxLength = 80;
  const vai = el('button', 'btn pri', 'Salvar'), nao = el('button', 'btn', 'Cancelar');
  vai.addEventListener('click', async () => { const m = lerHoras(hr.value); if (m == null || (tipo !== 'SALDO' && m <= 0)) { toast('Informe as horas (ex.: 2:00, 1h30 ou 1,5)'); return; }
    if (tipo === 'COMP' && p.saldo != null && m > p.saldo && !await confirma_('A compensação (' + hm(m) + ') é maior que o saldo (' + hm(p.saldo) + '). O que passar vai ser descontado na folha. Salvar mesmo assim?')) return;
    vai.disabled = true; rodar('bhSalvar', [S.token, { usuario: p.usuario, data: dt.value, tipo: tipo, minutos: m, obs: (mot.value + (obs.value.trim() ? ' — ' + obs.value.trim() : '')), lojaVer: BH.loja }], (rr) => { escolherFechar(); desenharBH(rr); toast(t[0] + ' ' + t[1] + ' de ' + p.nome + ' salva'); }, () => { vai.disabled = false; }); });
  nao.addEventListener('click', escolherFechar);
  const lab = (x, i) => { const l = el('label', 'sub', x); l.style.cssText = 'display:block;margin-top:8px'; l.append(i); return l; };
  f.append(el('b', '', t[0] + ' ' + t[1] + ' · ' + p.nome), el('div', 'sub', 'Saldo atual: ' + hm(p.saldo)), lab('Data', dt), lab(tipo === 'SALDO' ? 'Saldo no DPATEC (horas)' : 'Horas', hr), lab(tipo === 'SALDO' ? 'Origem' : 'Motivo', mot), lab('Observação', obs));
  const bx = el('div'); bx.style.cssText = 'display:flex;gap:8px;margin-top:10px'; bx.append(vai, nao); f.append(bx);
  const ov = el('div', 'bh-ov'); ov.id = 'bh-ov'; ov.append(f); ov.addEventListener('click', (e) => { if (e.target === ov) escolherFechar(); }); document.body.append(ov); setTimeout(() => hr.focus(), 100);
}
function escolherFechar() { const o = $('bh-ov'); if (o) o.remove(); }
function abaGest(q) { G_ABA = q; ['imp', 'met', 'ck', 'esc', 'bh', 'eq', 'pre', 'pla', 'rh', 'tre'].forEach((x) => { $('sg-' + x).classList.toggle('on', x === q); $('g-' + x).classList.toggle('hide', x !== q); }); carregarGestao(); }
['imp', 'met', 'ck', 'esc', 'bh', 'eq', 'pre', 'pla', 'rh', 'tre'].forEach((x) => $('sg-' + x).addEventListener('click', () => abaGest(x)));
['ABERTURA', 'FECHAMENTO'].forEach((t) => $('gc-ok-' + t).addEventListener('click', () => rodar('salvarChecklist', [S.token, $('g-loja').value, t, $('gc-' + t).value.split('\n')], (r) => { desenharCkEd(r); toast('Checklist salvo ✅'); if ($('g-loja').value === loja) desenharCk(r); })));
function desenharCkEd(r) { r.turnos.forEach((t) => { $('gc-' + t.turno).value = t.itens.map((x) => x.texto).join('\n'); }); CKE = r; desenharTarefasEd(r); }
let CKE = null; const DS_C = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
function quandoTar(t) { return t.tipo === 'dia' ? '📅 ' + isoBR(t.data).slice(0, 5) : t.tipo === 'semanal' ? '🔁 toda ' + t.dias.map((d) => DS_C[d]).join(', ') : '♾️ todo dia'; }
function desenharTarefasEd(r) {
  const b = $('gt-lista'); b.replaceChildren(); const ts = r.todasTarefas || [], hoje = {}; (r.tarefas || []).forEach((t) => { hoje[t.id] = t; });
  if (!ts.length) { b.append(el('div', 'vazio', 'Nenhuma tarefa ainda. Toque em "+ Nova tarefa".')); return; }
  ts.forEach((t) => { const d = el('div', 'pess eq'), x = el('div'), h = hoje[t.id]; x.append(el('b', '', t.texto), el('span', '', quandoTar(t) + ' · ' + (TURNO_TXT[t.turno] || '') + ' · ' + (t.respNome ? '👤 ' + primeiroNome(t.respNome) : '👥 qualquer pessoa') + (h ? (h.feito ? ' · ✅ feita hoje ' + h.feito.hora : ' · ⏳ hoje') : '')));
    const ops = el('div', 'ops'), e = el('button', 'btn sm', 'Editar'), a = el('button', 'btn sm', 'Apagar'); e.addEventListener('click', () => formTarefa(t)); a.addEventListener('click', async () => { if (await confirma_('Apagar a tarefa "' + t.texto + '"?')) rodar('apagarTarefa', [S.token, $('g-loja').value, t.id], (r2) => { desenharCkEd(r2); toast('Tarefa apagada'); }); }); ops.append(e, a); d.append(x, ops); b.append(d); });
}
function formTarefa(t) {
  const lj = $('g-loja').value; if (!lj || lj === 'TODAS') { toast('Escolha a loja no topo da Gestão.'); return; }
  if (!CKE || CKE.loja !== lj || !(CKE.equipe || []).length) { toast('Carregando a equipe…'); rodar('checklist', [S.token, lj], (r2) => { CKE = r2; if ((r2.equipe || []).length) formTarefa(t); else toast('Não encontrei funcionárias cadastradas nesta loja.'); }); return; }
  const r = CKE; const hj = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10); t = t || { tipo: 'dia', turno: 'DIA', dias: [], data: hj };
  abrirDet(t.id ? 'Editar tarefa' : 'Nova tarefa', (b) => {
    const lb = (x, c) => { const l = el('label', 'sub', x); l.style.cssText = 'display:block;margin-top:10px'; c.style.cssText = 'width:100%;box-sizing:border-box;margin-top:4px'; l.append(c); b.append(l); return c; };
    const tx = lb('O que precisa ser feito', el('input')); tx.maxLength = 120; tx.value = t.texto || ''; tx.placeholder = 'Ex.: Limpar o estoque do fundo';
    const rp = lb('Quem faz', el('select')); rp.append(new Option('👥 Qualquer pessoa da loja', '')); (r.equipe || []).slice().sort((a, b) => a.nome.localeCompare(b.nome)).forEach((p) => rp.append(new Option(p.nome, p.usuario))); rp.value = t.responsavel || '';
    const tp = lb('Quando', el('select')); [['dia', '📅 Só um dia'], ['semanal', '🔁 Toda semana'], ['sempre', '♾️ Todo dia (sempre)']].forEach(([v, n]) => tp.append(new Option(n, v))); tp.value = t.tipo;
    const dt = lb('Dia', el('input')); dt.type = 'date'; dt.value = t.data || hj;
    const dsw = el('div'); dsw.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;margin-top:10px'; const sel = new Set(t.dias || []);
    DS_C.forEach((n, i) => { const c = el('button', 'btn sm' + (sel.has(i) ? ' pri' : ''), n); c.addEventListener('click', () => { if (sel.has(i)) sel.delete(i); else sel.add(i); c.classList.toggle('pri', sel.has(i)); }); dsw.append(c); }); b.append(dsw);
    const tu = lb('Em que momento', el('select')); [['ABERTURA', '☀️ Na abertura'], ['DIA', '🕐 Durante o dia'], ['FECHAMENTO', '🌙 No fechamento']].forEach(([v, n]) => tu.append(new Option(n, v))); tu.value = t.turno || 'DIA';
    const vis = () => { dt.parentNode.style.display = tp.value === 'dia' ? 'block' : 'none'; dsw.style.display = tp.value === 'semanal' ? 'flex' : 'none'; }; tp.addEventListener('change', vis); vis();
    const ok = el('button', 'btn pri big', 'Salvar tarefa'); ok.style.marginTop = '14px';
    ok.addEventListener('click', () => { ok.disabled = true; rodar('salvarTarefa', [S.token, $('g-loja').value, { id: t.id || '', texto: tx.value, responsavel: rp.value, tipo: tp.value, data: dt.value, dias: [...sel], turno: tu.value }], (r2) => { const d0 = $('det'); if (d0) d0.querySelector('.dhead button').click(); desenharCkEd(r2); toast(rp.value ? 'Tarefa salva e avisada 📋' : 'Tarefa salva 📋'); if ($('g-loja').value === loja) carregarCk(); }, () => { ok.disabled = false; }); });
    b.append(ok);
  });
}
$('gt-nova').addEventListener('click', () => formTarefa(null));
$('tab-gest').addEventListener('click', () => mudarAba('gest'));
$('g-loja').addEventListener('change', carregarGestao);
function carregarGestao() {
  const lj = $('g-loja').value; $('sg-pre').classList.toggle('hide', !S || S.cargo !== 'ADMIN'); $('sg-rh').classList.toggle('hide', !S || S.cargo !== 'ADMIN'); $('g-loja').parentNode.classList.toggle('hide', G_ABA === 'pre' || G_ABA === 'rh' || G_ABA === 'fin');
  if (G_ABA === 'pre') { rodar('premiosAdm', [S.token], desenharPremiosAdm); return; }
  if (G_ABA === 'rh') { rodar('rhLista', [S.token, RH_SEL], desenharRHAdm); return; }
  if (G_ABA === 'pla') { rodar('planosLoja', [S.token, lj, ''], desenharPlanos); return; }
  if (G_ABA === 'tre') { $('g-tre').replaceChildren(el('div', 'sub', 'Montando o raio-x da equipe…')); rodar('treinosEquipe', [S.token, lj], desenharTreinosEq); return; }
  if (G_ABA === 'imp') { if (!$('gi-data').value) $('gi-data').value = ontemISO(); $('gt-card').classList.toggle('hide', !S || S.cargo !== 'ADMIN'); $('imp-arq').classList.toggle('hide', !S || S.cargo !== 'ADMIN'); $('fc-rede').classList.toggle('hide', !S || S.cargo !== 'ADMIN'); carregarDS(); if (!$('fc-data').value) $('fc-data').value = ontemISO(); if (!$('gt-data').value) $('gt-data').value = ontemISO(); rodar('statusVendas', [S.token, lj], desenharStatusVendas); }
  if (G_ABA === 'met') { prepMeses(); rodar('metasDoMes', [S.token, lj, $('gm-mes').value], desenharMetasEd); rodar('distribuicaoMeta', [S.token, lj, $('gm-mes').value], desenharDistrib); }
  if (G_ABA === 'ck') rodar('checklist', [S.token, lj], desenharCkEd);
  if (G_ABA === 'bh') { BH.loja = S.cargo === 'ADMIN' ? (BH.loja || 'TODAS') : lj; rodar('bhLista', [S.token, BH.loja], desenharBH); }
  if (G_ABA === 'esc') { rodar('escala', [S.token, lj], desenharEscala); rodar('feriados', [S.token, lj], desenharFeriados); }
  if (G_ABA === 'eq') { if (!HOSPEDADO && !URL_APP) google.script.run.withSuccessHandler((u) => { URL_APP = u; }).withFailureHandler(() => {}).urlDoApp(); rodar('equipe', [S.token, lj], desenharEquipe); }
}
// ---------- 💼 FINANCEIRO (ADMIN): DRE, despesas, extrato do banco e recebíveis ----------
const FIN_LOJAS = () => (S && S.lojas && S.lojas.length ? S.lojas : ['Cerâmica', 'Via Verde', 'Cruzeiro do Sul', 'Via Norte', 'Sumaúma']);
const FIN = { sub: 'dre', loja: 'REDE', mes: '', cats: null, lojas: [], filtro: 'sem', aberto: '', multi: false, sel: new Set() };
try { const f0 = JSON.parse(sessionStorage.getItem('amorata_fin') || 'null'); if (f0) ['sub', 'loja', 'mes', 'filtro'].forEach((k) => { if (typeof f0[k] === 'string') FIN[k] = f0[k]; }); } catch (e) {}
const finMesLbl = (m) => { const n = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']; return n[+m.slice(5, 7) - 1] + '/' + m.slice(2, 4); };
const finR = (v) => v == null ? '—' : (v < 0 ? '-' : '') + BRL.format(Math.abs(v)).replace(/,\d\d$/, '').replace('R$', '').trim();
const finDest = (d) => d === 'RATEIO_VENDA' ? 'rateio pela venda' : d === 'RATEIO_IGUAL' ? 'dividido igual' : d || '';
function abrirFinanceiro() { abrirDet('💼 Financeiro', (b) => { const g = el('div'); g.id = 'g-fin'; b.append(g); carregarFin(); }); }
function carregarFin() {
  try { sessionStorage.setItem('amorata_fin', JSON.stringify({ sub: FIN.sub, loja: FIN.loja, mes: FIN.mes, filtro: FIN.filtro })); } catch (e) {}
  const b = $('g-fin'); if (!FIN.mes) { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 1); FIN.mes = d.toISOString().slice(0, 7); }
  b.replaceChildren(); const sg = el('div', 'seg fin-sg'); [['dre', '📊 DRE'], ['caixa', '💰 Caixa'], ['desp', '🧾 Despesas'], ['ext', '🏦 Extratos'], ['rec', '💳 Recebíveis'], ['arq', '✅ Arquivos']].filter((x) => FIN_NOVO || (x[0] !== 'caixa' && x[0] !== 'arq')).forEach(([k, t]) => { const x = el('button', k === FIN.sub ? 'on' : '', t); x.addEventListener('click', () => { FIN.sub = k; carregarFin(); }); sg.append(x); }); b.append(sg);
  const fx = el('div', 'fin-f'), ms = el('input'); ms.type = 'month'; ms.value = FIN.mes; ms.addEventListener('change', () => { if (ms.value) { FIN.mes = ms.value; carregarFin(); } });
  const ch = el('div', 'fin-ch'); (FIN.sub === 'desp' || FIN.sub === 'arq' ? [] : (FIN.sub === 'dre' || FIN.sub === 'caixa' ? ['REDE'] : []).concat(FIN_LOJAS())).forEach((l) => { const x = el('button', l === FIN.loja ? 'on' : '', l === 'REDE' ? 'Rede' : l); x.addEventListener('click', () => { FIN.loja = l; carregarFin(); }); ch.append(x); });
  if (FIN.sub !== 'dre' && FIN.sub !== 'desp' && FIN.sub !== 'caixa' && FIN.sub !== 'arq' && FIN.loja === 'REDE') FIN.loja = FIN_LOJAS()[0];
  [...ch.children].forEach((x) => x.classList.toggle('on', x.textContent === (FIN.loja === 'REDE' ? 'Rede' : FIN.loja)));
  fx.append(ms); b.append(fx, ch); const res = el('div'); b.append(res); res.append(el('div', 'sub', FIN.sub === 'dre' ? 'Montando a DRE (na primeira vez de cada mês o app busca as vendas no USE, pode levar até 1 minuto)…' : 'Carregando…'));
  if (FIN.sub === 'dre' && FIN.loja !== 'REDE') rodar('finDRE', [S.token, FIN.loja, FIN.mes], (r) => desenharDRE(res, r), (e) => res.replaceChildren(el('div', 'aviso-meta', '⚠️ ' + ((e && e.message) || e))));
  if (FIN.sub === 'dre' && FIN.loja === 'REDE') { // rede = soma das lojas, buscadas uma por vez (cada uma pode levar até 1 min na primeira vez do mês)
    const ls = FIN_LOJAS(), acc = []; let tot = null; const tok = FIN.mes + FIN.sub; FIN.tok = tok;
    const soma = (a, b) => { Object.keys(b).forEach((k) => { if (typeof b[k] === 'number') a[k] = (a[k] || 0) + b[k]; else if (k === 'desp' || k === 'grp') { a[k] = a[k] || {}; Object.keys(b[k] || {}).forEach((d) => { a[k][d] = (a[k][d] || 0) + b[k][d]; }); } else if (k === 'aliq') a.aliq = Object.assign(a.aliq || {}, b.aliq); else if (k === 'faltaApi') a.faltaApi = (a.faltaApi || []).concat(b.faltaApi); else if (a[k] == null) a[k] = b[k]; }); return a; };
    const prox = (i) => { if (FIN.tok !== tok || FIN.loja !== 'REDE') return; if (i >= ls.length) { tot.loja = 'REDE'; desenharDRE(res, tot); return; } res.replaceChildren(el('div', 'sub', 'Montando a DRE da rede: ' + ls[i] + ' (' + (i + 1) + '/' + ls.length + ')… na primeira vez de cada mês pode levar até 1 minuto por loja.'));
      rodar('finDRE', [S.token, ls[i], FIN.mes], (r) => { if (!tot) tot = { cols: r.cols.map(() => ({ desp: {}, grp: {}, aliq: {}, faltaApi: [] })), grupos: r.grupos, cats: r.cats, prov: { anterior: 0, mes: 0, pago: 0, saldo: 0 } }; Object.keys(tot.prov).forEach((q) => { tot.prov[q] += (r.prov || {})[q] || 0; }); r.cols.forEach((c, j) => soma(tot.cols[j], c)); prox(i + 1); }, () => { if (tot) tot.cols.forEach((c) => c.faltaApi.push(ls[i])); prox(i + 1); }); };
    prox(0); }
  if (FIN.sub === 'desp') rodar('finDespesas', [S.token, FIN.mes], (r) => desenharFinDesp(res, r));
  if (FIN.sub === 'ext') rodar('finExtrato', [S.token, FIN.loja, FIN.mes], (r) => desenharFinExt(res, r));
  if (FIN.sub === 'rec') desenharFinRec(res);
  if (FIN.sub === 'caixa') carregarCaixa(res);
  if (FIN.sub === 'arq') rodar('finArquivos', [S.token, FIN.mes], (r) => desenharArq(res, r), (e) => res.replaceChildren(el('div', 'aviso-meta', '⚠️ ' + ((e && e.message) || e))));
}
const FIN_GNOME = { pessoal: '👥 Pessoal', ocupacao: '🏬 Ocupação', comerciais: '🛍️ Comerciais', administrativas: '📊 Administrativas', impostos: '🧾 Impostos e taxas', financeiro: '📈 Financeiro', outras_receitas: '➕ Outras receitas', '': '💼 Fora do DRE (caixa)' };
function finSelConta(cats, filtro, valor) { const s = el('select'); s.append(new Option('— conta —', '')); const gs = {}; Object.keys(cats).filter(filtro).forEach((k) => { const g = cats[k][3] || ''; (gs[g] = gs[g] || []).push(k); });
  ['pessoal', 'ocupacao', 'comerciais', 'administrativas', 'impostos', 'financeiro', 'outras_receitas', ''].forEach((g) => { if (!gs[g]) return; const og = document.createElement('optgroup'); og.label = FIN_GNOME[g]; gs[g].forEach((k) => og.append(new Option(cats[k][0] + ' ' + cats[k][1], k))); s.append(og); }); s.value = valor || ''; return s; }
const FIN_PROVN = { prov13: ['🗂️', 'Provisão de 13º'], provferias: ['🗂️', 'Provisão de férias + 1/3'], provfgts: ['🗂️', 'FGTS sobre provisões'] };
function desenharDRE(res, r) {
  res.replaceChildren(); FIN.cats = r.cats; FIN.abertos = FIN.abertos || {}; const [a, p, y] = r.cols, pc = (v, base) => base ? (Math.round(v / base * 1000) / 10).toString().replace('.', ',') + '%' : '';
  const nomeC = (k) => FIN_PROVN[k] ? FIN_PROVN[k][1] : r.cats[k] ? r.cats[k][1] : k;
  const kp = el('div', 'fin-kpi'); [[finR(a.liquida), 'receita líquida', ''], [finR(a.lucroBruto), 'lucro bruto · ' + pc(a.lucroBruto, a.liquida), ''], [finR(a.resultado), 'lucro líquido · ' + pc(a.resultado, a.liquida), a.resultado >= 0 ? 'g' : 'r']].forEach(([v, l, c]) => { const k = el('div'); k.append(el('b', c, v), el('span', '', l)); kp.append(k); }); res.append(kp);
  const c = el('div', 'card'), t = el('table', 'fin-t'), hd = el('tr'); hd.append(el('th', '', ''), el('th', '', finMesLbl(a.mes)), el('th', '', finMesLbl(p.mes)), el('th', '', finMesLbl(y.mes))); t.append(hd);
  const ln = (rot, f, cls, det, base) => { const tr = el('tr', cls || ''); const td0 = el('td', '', rot); tr.append(td0); [a, p, y].forEach((col, i) => { const v = f(col), td = el('td', v < 0 ? 'neg' : ''); td.append(document.createTextNode(finR(v))); if (i === 0 && base !== false && a.bruta) td.append(el('small', '', pc(Math.abs(v), a.bruta))); tr.append(td); }); if (det) { tr.style.cursor = 'pointer'; tr.addEventListener('click', det); } t.append(tr); return tr; };
  const grupo = (g, nome, sinal) => { const ks = {}; [a, p, y].forEach((x) => Object.keys(x.desp || {}).forEach((k) => { const gg = FIN_PROVN[k] ? 'pessoal' : (r.cats[k] || [])[3]; if (gg === g && x.desp[k]) ks[k] = 1; })); if (!Object.keys(ks).length) return;
    const ab = !!FIN.abertos[g], tr = ln((ab ? '▾ ' : '▸ ') + nome, (x) => sinal * ((x.grp || {})[g] || 0), 'g', () => { FIN.abertos[g] = !ab; desenharDRE(res, r); });
    if (ab) Object.keys(ks).sort((u, v) => (FIN_PROVN[u] ? 1 : 0) - (FIN_PROVN[v] ? 1 : 0)).forEach((k) => ln(nomeC(k) + (FIN_PROVN[k] ? ' · auto' : ''), (x) => sinal * ((x.desp || {})[k] || 0), 'c', FIN_PROVN[k] ? () => toast('Provisão automática: ' + (k === 'prov13' ? '1/12 (8,33%)' : k === 'provferias' ? '1/12 + 1/3 (11,11%)' : '8% sobre as duas provisões') + ' dos salários, comissões e horas extras do mês da loja.', 6000) : () => detalheFinCat(k, nomeC(k)))); };
  ln('Receita bruta de vendas', (x) => x.bruta, 'g', () => toast('Igual ao USE › Vendas por Loja › Vendas Bruto (antes do desconto, sem juros). Venda de vale-presente não conta.', 7000));
  ln('(–) Descontos concedidos', (x) => -(x.desconto || 0), 'c'); if ([a, p, y].some((x) => x.acrescimo)) ln('(+) Juros', (x) => x.acrescimo || 0, 'c');
  ln(a.simplesEstimado ? '(–) Simples Nacional ⏳ estimado' : '(–) Simples Nacional (DAS)', (x) => -x.simples, 'c', () => toast(Object.keys(a.aliq).map((l) => l + ': ' + (a.aliq[l].das ? 'DAS pago ' + rs(Number(String(a.aliq[l].fonte).replace(/[^\d.]/g, ''))) + ' = ' : 'estimado (' + (a.aliq[l].fonte || '') + ') ') + (Math.round(a.aliq[l].pct * 10000) / 100).toString().replace('.', ',') + '% das vendas').join(' | '), 7000));
  ln('= RECEITA LÍQUIDA', (x) => x.liquida, 't');
  ln('(–) Custo da mercadoria', (x) => -(x.cmv + (x.difal || 0)), 'g'); ln('Custo das peças vendidas (USE)', (x) => -x.cmv, 'c'); if ([a, p, y].some((x) => x.difal)) ln('ICMS DIFAL (' + (a.difalPct != null && FIN.loja !== 'REDE' ? String(a.difalPct).replace('.', ',') + '% do custo' : '12% AC / 13% AM do custo') + ')', (x) => -(x.difal || 0), 'c', () => toast('DIFAL previsto = % sobre o custo das peças vendidas (o pagamento real fica no caixa). Ajuste em 🧾 Despesas › ⚙️.', 6000));
  ln('= LUCRO BRUTO', (x) => x.lucroBruto, 't');
  r.grupos.forEach(([g, n]) => grupo(g, '(–) ' + n, -1));
  if ([a, p, y].some((x) => x.entregas)) ln('(+) Taxa de entrega cobrada das clientes', (x) => x.entregas || 0, 'c', () => detalheFinCat('entrega', 'Taxa de entrega'));
  ln('= RESULTADO OPERACIONAL', (x) => x.resOper, 't');
  if ([a, p, y].some((x) => x.financeiras || x.rendimentos)) { ln('(±) Resultado financeiro', (x) => (x.rendimentos || 0) - (x.financeiras || 0), 'g'); if ([a, p, y].some((x) => x.financeiras)) ln('Juros e despesas financeiras', (x) => -(x.financeiras || 0), 'c', () => detalheFinCat('financeiras', 'Juros e despesas financeiras')); if ([a, p, y].some((x) => x.rendimentos)) ln('Rendimentos de aplicação', (x) => x.rendimentos || 0, 'c', () => detalheFinCat('rendimento', 'Rendimentos')); }
  ln('= LUCRO LÍQUIDO', (x) => x.resultado, 'r'); c.append(t); res.append(c);
  if (r.prov && (r.prov.saldo || r.prov.mes || r.prov.pago)) { const pv = el('div', 'card'); pv.append(el('b', '', '🗂️ Provisões de 13º e férias' + (FIN.loja === 'REDE' ? ' (rede)' : ' · ' + FIN.loja)));
    [['Saldo até ' + finMesLbl(finMesAnt(a.mes)), r.prov.anterior], ['(+) Provisionado em ' + finMesLbl(a.mes), r.prov.mes], ['(–) Pago em ' + finMesLbl(a.mes) + ' (13º, férias, rescisões)', -r.prov.pago], ['= Saldo para 13º e férias', r.prov.saldo]].forEach(([tx, v]) => { const it = el('div', 'fin-it'); it.append(el('span', '', tx), el('b', v < 0 ? 'neg' : '', rs(v))); pv.append(it); });
    pv.append(el('div', 'sm', '13º, férias e rescisões pagos (conta 🗂️ no extrato) saem deste saldo e não entram de novo no DRE.')); res.append(pv); }
  const av = []; if (a.folhaDupN) av.push('🔗 ' + a.folhaDupN + ' pagamento(s) de folha do extrato (' + rs(a.folhaDupV) + ': Pix de salários, FGTS, INSS) não entraram de novo, porque a folha deste mês já está lançada pelos recibos em 🧾 Despesas.'); if (a.semCatN) av.push('⚠️ ' + a.semCatN + ' saída(s) do extrato de ' + finMesLbl(a.mes) + ' ainda sem conta (' + rs(a.semCatV) + '). Enquanto não forem classificadas em 🏦 Extratos, não entram no DRE.');
  if (!Object.keys(a.desp).length) av.push('Ainda não há despesas em ' + finMesLbl(a.mes) + ': lance em 🧾 Despesas ou classifique o extrato em 🏦 Extratos.');
  if (a.semCusto) av.push(a.semCusto + ' peça(s) vendida(s) sem custo de compra no USE (ficaram com custo zero).');
  if (a.faltaApi.length) av.push('Não consegui buscar as vendas de: ' + a.faltaApi.join(', ') + '.');
  if (a.simplesEstimado) av.push('⏳ Simples estimado em ' + Object.keys(a.aliq).filter((l) => a.aliq[l].estimado).join(', ') + ': classifique o pagamento do DAS no extrato como 🏛️ DAS, com o mês de competência.');
  av.forEach((x) => res.append(el('div', 'sm', '• ' + x))); res.append(el('div', 'sm', 'Toque num grupo para abrir as contas; toque numa conta para ver os lançamentos.'));
}
const finMesAnt = (m) => { const d = new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7) - 2, 1)); return d.toISOString().slice(0, 7); };
function detalheFinCat(k, nome) {
  rodar('finDespesas', [S.token, FIN.mes], (r) => abrirDet((r.cats[k] ? r.cats[k][0] + ' ' : '') + nome + ' · ' + finMesLbl(FIN.mes), (b) => { const l = r.lista.filter((d) => d.categoria === k && (FIN.loja === 'REDE' || d.destino === FIN.loja));
    if (!l.length) b.append(el('div', 'vazio', 'Nada lançado.')); l.forEach((d) => { const it = el('div', 'fin-it'); const t = el('div'); t.append(el('b', '', d.descricao), el('small', '', (d.origem === 'extrato' ? '🏦 extrato ' + (d.data ? isoBR(d.data).slice(0, 5) : '') : d.origem === 'fixa' ? '📌 fixa' : '📝 lançada') + ' · ' + finDest(d.destino))); it.append(t, el('b', '', rs(d.valor))); b.append(it); }); }));
}
function desenharFinDesp(res, r) {
  res.replaceChildren(); FIN.cats = r.cats; const nv = el('button', 'btn pri', '＋ Lançar despesa'); nv.style.cssText = 'width:100%;margin:6px 0 6px'; nv.addEventListener('click', () => formDespesa(null, r)); res.append(nv);
  const fd = el('input'); fd.type = 'file'; fd.accept = '.pdf,application/pdf'; fd.className = 'hide'; const bd = el('button', 'btn', '📄 Ler boleto do shopping ou recibos da folha (PDF)'); bd.style.cssText = 'width:100%;margin:0 0 10px'; bd.addEventListener('click', () => fd.click());
  fd.addEventListener('change', async () => { const f = fd.files[0]; if (!f) return; let d = null; try { d = lerDocFinanceiro(await itensPDF(f)); } catch (e) { toast('Não consegui ler o PDF: ' + e.message); } fd.value = ''; if (!d || !d.linhas.length) { toast('Não reconheci este PDF. Por enquanto leio o boleto do shopping (demonstrativo de contas) e os recibos de pagamento da folha.', 6000); return; } formDoc(d, f.name, r); });
  res.append(bd, fd);
  if (r.falta.length) res.append(el('div', 'aviso-meta', '⚠️ Lançadas no mês anterior e ainda não neste: ' + r.falta.join(', ')));
  const bloco = (tit, l, edita) => { const c = el('div', 'card'); c.append(el('b', '', tit)); if (!l.length) c.append(el('div', 'sm', 'Nada aqui.')); l.forEach((d) => { const it = el('div', 'fin-it'), t = el('div'); t.append(el('b', '', d.descricao), el('small', '', (r.cats[d.categoria] ? r.cats[d.categoria][0] + ' ' : '') + finDest(d.destino) + (d.data ? ' · ' + isoBR(d.data).slice(0, 5) : ''))); it.append(t, el('b', '', rs(d.valor))); if (edita) { it.style.cursor = 'pointer'; it.addEventListener('click', () => formDespesa(d, r)); } c.append(it); }); c.append(el('div', 'fin-tot', 'Total ' + rs(l.reduce((a, d) => a + d.valor, 0)))); res.append(c); };
  const fixas = r.lista.filter((d) => d.origem === 'fixa').map((d) => Object.assign({}, d, r.fixas.find((f) => f.id === d.id) || {}, { fixa: true }));
  bloco('📌 Fixas (repetem todo mês)', fixas, true); bloco('📝 Lançadas neste mês', r.lista.filter((d) => d.origem === 'manual'), true); bloco('🏦 Do extrato (classificadas)', r.lista.filter((d) => d.origem === 'extrato' && d.categoria !== 'rendimento' && d.categoria !== 'entrega'), false);
  // empresas e DAS
  const cf = el('details', 'card'); cf.append(el('summary', '', '⚙️ Empresas, DAS e DIFAL de cada loja')); const ins = {}; FIN_LOJAS().forEach((l) => { const x = ((r.cfg || {}).lojas || {})[l] || {}, ln = el('div', 'fin-cf'), e = el('input'), d = el('input'); e.placeholder = 'Empresa (razão social)'; e.value = x.empresa || ''; d.placeholder = '% DAS'; d.inputMode = 'decimal'; d.value = x.das === '' || x.das == null ? '' : String(x.das).replace('.', ','); const f = el('input'); f.placeholder = '% DIFAL'; f.inputMode = 'decimal'; f.value = x.difal === '' || x.difal == null ? String((r.difalPad || {})[l] || (['Via Norte', 'Sumaúma'].includes(l) ? 13 : 12)) : String(x.difal).replace('.', ','); ln.append(el('b', '', l), e, d, f); ins[l] = [e, d, f]; cf.append(ln); });
  const sv = el('button', 'btn pri', 'Salvar'); sv.addEventListener('click', () => { const o = { lojas: {} }; Object.keys(ins).forEach((l) => { o.lojas[l] = { empresa: ins[l][0].value, das: ins[l][1].value.replace(',', '.'), difal: ins[l][2].value.replace(',', '.') }; }); rodar('finCfgSalvar', [S.token, o], () => toast('Salvo ✅')); });
  cf.append(el('div', 'sm', 'DAS: só se quiser fixar uma % (o normal é classificar o DAS pago no extrato). DIFAL: % sobre o custo das peças vendidas que entra na DRE (padrão: Acre 12%, Amazonas 13%).'), sv); res.append(cf);
}
function formDoc(d, nome, r) {
  abrirDet('📄 ' + d.titulo + (d.competencia ? ' · ' + finMesLbl(d.competencia) : ''), (b) => { const c = el('div', 'card'), sl = el('select'), linhas = [];
    FIN_LOJAS().forEach((l) => sl.append(new Option(l, l))); sl.value = d.loja || (FIN.loja !== 'REDE' ? FIN.loja : FIN_LOJAS()[0]);
    c.append(el('div', 'sm', d.tipo === 'folha' ? d.pessoas + ' recibo(s) lido(s) (vias repetidas contadas uma vez). O DRE usa o valor bruto (vencimentos) + FGTS do mês; os descontos (INSS, IR, VT, compras) são da funcionária.' : 'Itens do demonstrativo de contas. Confira a conta de cada linha.'), el('div', 'fin-lb', 'LOJA' + (d.loja ? ' (pelo CNPJ do documento)' : '')), sl);
    const tot = el('div', 'sm'), rec = () => { const s = linhas.reduce((a, q) => a + (Number(String(q.v.value).replace(/\./g, '').replace(',', '.')) || 0), 0); tot.textContent = 'Total lançado ' + rs(s) + (d.tipo === 'boleto' && d.total ? ' · valor do boleto ' + rs(d.total) + (Math.abs(s - d.total) > 0.01 ? ' ⚠️ não bate' : ' ✅') : ''); };
    d.linhas.forEach((x) => { const row = el('div', 'fin-it'), w = el('div'); w.style.cssText = 'flex:1;display:flex;flex-direction:column;gap:4px'; const cs = finSelConta(r.cats, (k) => r.cats[k][2] === 'dre' || k === 'uso_provisao', x.categoria), ds = el('input'), v = el('input'), mm = el('input');
      ds.value = x.descricao; v.value = String(x.valor.toFixed(2)).replace('.', ','); v.inputMode = 'decimal'; mm.type = 'month'; mm.value = x.competencia || FIN.mes; v.addEventListener('input', rec); w.append(ds, cs, v, mm); row.append(w); c.append(row); linhas.push({ c: cs, d: ds, v: v, m: mm }); });
    c.append(tot); rec();
    const ok = el('button', 'btn pri', 'Lançar no DRE'); ok.style.cssText = 'width:100%;margin-top:12px'; ok.addEventListener('click', () => { const l = linhas.map((q) => ({ categoria: q.c.value, descricao: q.d.value, valor: String(q.v.value).replace(/\./g, '').replace(',', '.'), competencia: q.m.value })).filter((q) => Number(q.valor) > 0); if (l.some((q) => !q.categoria)) { toast('Escolha a conta de todas as linhas.'); return; } ok.disabled = true;
      rodar('finDespesasLote', [S.token, sl.value, l, nome + '|' + d.competencia + '|' + d.total], (o) => { toast(o.lancadas + ' lançamentos feitos em ' + sl.value + ' ✅ · no extrato, classifique o pagamento como 🔗 "despesa já lançada"', 7000); b.closest('.tc').querySelector('.dhead button').click(); carregarFin(); }, () => { ok.disabled = false; }); });
    c.append(ok, el('div', 'sm', 'Depois, no extrato, o pagamento do boleto / dos salários / das guias vai na conta 🔗 "Pagamento de despesa já lançada", para não contar duas vezes.')); b.append(c); });
}
function formDespesa(d, r) {
  abrirDet(d ? '✏️ Despesa' : '＋ Nova despesa', (b) => { const st = { categoria: d ? d.categoria : 'pessoal', fixa: !!(d && d.fixa), destino: d ? d.destino : FIN_LOJAS()[0] };
    const c = el('div', 'card'); c.append(el('div', 'fin-lb', 'CONTA')); const cg = finSelConta(r.cats, (k) => r.cats[k][2] === 'dre' || k === 'das' || k === 'uso_provisao', d ? d.categoria : ''); cg.addEventListener('change', () => { st.categoria = cg.value; }); st.categoria = cg.value; c.append(cg);
    const ds = el('input'), vl = el('input'), mm = el('input'), sl = el('select'); ds.placeholder = 'Ex.: Aluguel, Folha de outubro'; ds.value = d ? d.descricao : ''; vl.inputMode = 'decimal'; vl.placeholder = '0,00'; vl.value = d ? String(d.valor).replace('.', ',') : ''; mm.type = 'month'; mm.value = d && d.desde ? d.desde : FIN.mes;
    FIN_LOJAS().forEach((l) => sl.append(new Option(l, l))); sl.value = FIN_LOJAS().indexOf(st.destino) >= 0 ? st.destino : (FIN.loja !== 'REDE' ? FIN.loja : FIN_LOJAS()[0]);
    const fx = el('div', 'seg'); const pf = () => { fx.replaceChildren(); [[false, 'Só este mês'], [true, 'Fixa (repete todo mês)']].forEach(([v, t]) => { const x = el('button', v === st.fixa ? 'on' : '', t); x.type = 'button'; x.addEventListener('click', () => { st.fixa = v; pf(); }); fx.append(x); }); }; pf();
    [['DESCRIÇÃO', ds], ['VALOR (R$)', vl], ['DE QUAL LOJA?', sl], [d && d.fixa ? 'DESDE O MÊS' : 'MÊS DE COMPETÊNCIA', mm], ['REPETE?', fx]].forEach(([l, i]) => { c.append(el('div', 'fin-lb', l), i); });
    const ok = el('button', 'btn pri', 'Salvar'); ok.style.cssText = 'width:100%;margin-top:12px'; ok.addEventListener('click', () => { if (!st.categoria) { toast('Escolha a conta.'); return; } ok.disabled = true; rodar('finDespesaSalvar', [S.token, { id: d && d.id, categoria: st.categoria, descricao: ds.value, valor: (vl.value.indexOf(',') >= 0 ? vl.value.replace(/\./g, '').replace(',', '.') : vl.value).replace(/[^\d.\-]/g, ''), destino: sl.value, competencia: mm.value, fixa: st.fixa, ate: d && d.ate }], () => { toast('Despesa salva ✅'); b.closest('.tc').querySelector('.dhead button').click(); carregarFin(); }, () => { ok.disabled = false; }); });
    c.append(ok); if (d) { const ap = el('button', 'btn', d.fixa ? 'Parar de repetir a partir deste mês' : 'Apagar'); ap.style.cssText = 'width:100%;margin-top:8px'; ap.addEventListener('click', () => rodar('finDespesaApagar', [S.token, d.id, FIN.mes], () => { toast('Feito'); b.closest('.tc').querySelector('.dhead button').click(); carregarFin(); })); c.append(ap); }
    b.append(c); });
}
// --- extrato OFX (lido no aparelho) ---
// texto de um PDF com posição (para ler extratos e relatórios em PDF)
async function itensPDF(f) { const lib = await carregarPdfJs(), doc = await lib.getDocument({ data: await f.arrayBuffer() }).promise, out = [];
  for (let p = 1; p <= doc.numPages; p++) { const pg = await doc.getPage(p), vh = pg.getViewport({ scale: 1 }).height, tc = await pg.getTextContent();
    tc.items.forEach((i) => { if (!i.str || !i.str.trim()) return; const hh = Math.abs(i.height || i.transform[3]) || 8; out.push({ s: i.str, x: i.transform[4], w: i.width || 0, y: vh - i.transform[5] - hh, p: p, h: hh }); }); }
  return out; }
// lê extrato bancário em PDF (itens de texto com posição: s, x, y, p, h) → { conta, linhas: [{ id, data, valor, memo }] }
function lerPDFExtrato(itens) {
  const MES = { jan: 1, fev: 2, mar: 3, abr: 4, mai: 5, jun: 6, jul: 7, ago: 8, set: 9, out: 10, nov: 11, dez: 12 };
  const ord = itens.filter((i) => String(i.s).trim()).sort((a, b) => a.p - b.p || a.y - b.y || a.x - b.x), L = [];
  ord.forEach((i) => { const u = L[L.length - 1]; if (u && u.p === i.p && Math.abs(u.y - i.y) <= Math.max(2.5, (i.h || 8) * 0.45)) u.it.push(i); else L.push({ p: i.p, y: i.y, it: [i] }); });
  const linhas = L.map((l) => { const it = l.it.sort((a, b) => a.x - b.x); let t = '', fim = null;
    it.forEach((i) => { const h = i.h || 8; if (fim != null) t += i.x - fim > h * 1.6 ? ' | ' : ' '; t += String(i.s).trim(); fim = i.x + (i.w || String(i.s).length * h * 0.5); }); return t.replace(/\s+/g, ' ').trim(); });
  const topo = linhas.slice(0, 25).join(' ') + ' ' + (linhas.join(' ').match(/nubank|nu pagamentos|cloudwalk|infinitepay|pagseguro|cora scfi|bradesco/i) || [''])[0], cm = topo.match(/Conta:?\s*([\d][\d.\-]{3,})/i);
  const banco = /pagseguro|pagbank/i.test(topo) ? 'PagBank' : /nubank|nu pagamentos/i.test(topo) ? 'Nubank' : /cora/i.test(topo) ? 'Cora' : /infinitepay|cloudwalk/i.test(topo) ? 'InfinitePay' : /bradesco/i.test(topo) ? 'Bradesco' : 'PDF';
  const reD1 = /^(\d{2})\/(\d{2})\/(\d{4})\b/, reD2 = /^(\d{1,2})\s+(jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)[a-zç]*\.?,?\s+(\d{4})\b/i;
  const reV = /([+\-−–]?) ?(?:R\$ ?)?([+\-−–]?) ?(\d{1,3}(?:\.\d{3})*,\d{2})(?!\d)/g;
  const pula = /^(\| )?(saldo|total de|valores em|emitido|extrato gerado|per[ií]odo|p[aá]g(ina)? \d|central de ajuda|ouvidoria|tem alguma|caso a solu|data\b|rendimento l[ií]quido \| [+\-])|saldo do dia|saldo (final|inicial)|saldo dispon/i;
  let dia = '', sec = 0; const out = [], vistos = {};
  linhas.forEach((t) => {
    let m = t.match(reD1), resto = t;
    if (m && /^\s*(-|a)\s+\d/.test(t.slice(m[0].length))) m = null;
    if (m) { dia = m[3] + '-' + m[2] + '-' + m[1]; resto = t.slice(m[0].length).trim(); }
    else if ((m = t.match(reD2)) && !/^\s*(-|a)\s+\d/.test(t.slice(m[0].length))) { dia = m[3] + '-' + String(MES[m[2].toLowerCase().slice(0, 3)]).padStart(2, '0') + '-' + m[1].padStart(2, '0'); resto = t.slice(m[0].length).trim(); }
    if (/total de entradas/i.test(resto)) { sec = 1; return; } if (/total de sa[ií]das/i.test(resto)) { sec = -1; return; }
    if (!dia || pula.test(resto)) return;
    const vs = [...resto.matchAll(reV)]; if (!vs.length) return; const v = vs[vs.length - 1];
    let val = Number(v[3].replace(/\./g, '').replace(',', '.')); if (!val) return;
    const neg = /[\-−–]/.test(v[1] + v[2]), pos = /\+/.test(v[1] + v[2]);
    if (neg) val = -val; else if (!pos) { if (/receb|dep[oó]sito|resgate|estorno|rendimento/i.test(resto)) {} else if (/envia|pagamento|pgto|d[eé]bito|tarifa|sa[ií]da|compra|aplica|boleto/i.test(resto)) val = -val; else if (sec) val *= sec; }
    let memo = resto.slice(0, v.index).replace(/\b\d{2}:\d{2}\b/g, ' ').replace(/[\d•.]{2,}[\/\-][\d\-•]+/g, ' ').replace(/R\$/g, ' ').replace(/\|/g, ' ').replace(/\s+/g, ' ').replace(/[\s\-–]+$/, '').trim();
    if (!memo || !/[a-zà-ú]{3}/i.test(memo)) return;
    const k = dia + '_' + val.toFixed(2) + '_' + memo.slice(0, 30); vistos[k] = (vistos[k] || 0) + 1;
    out.push({ id: 'P' + dia.replace(/-/g, '') + '_' + Math.round(Math.abs(val) * 100) + (val < 0 ? 'S' : 'E') + '_' + memo.replace(/[^\w]/g, '').slice(0, 12) + vistos[k], data: dia, valor: Math.round(val * 100) / 100, memo: memo.slice(0, 140) });
  });
  return { conta: banco + (cm ? ' ' + cm[1] : ' PDF'), linhas: out };
}
// relatório de vendas da InfinitePay em PDF → mesmas linhas do CSV (lerInfinite)
function lerPDFVendasIP(itens) {
  const MES = { jan: '01', fev: '02', mar: '03', abr: '04', mai: '05', jun: '06', jul: '07', ago: '08', set: '09', out: '10', nov: '11', dez: '12' };
  const ord = itens.filter((i) => String(i.s).trim()).sort((a, b) => a.p - b.p || a.y - b.y || a.x - b.x), L = [];
  ord.forEach((i) => { const u = L[L.length - 1]; if (u && u.p === i.p && Math.abs(u.y - i.y) <= Math.max(2.5, (i.h || 8) * 0.45)) u.it.push(i); else L.push({ p: i.p, y: i.y, h: i.h || 8, it: [i] }); });
  L.forEach((l) => { l.t = l.it.sort((a, b) => a.x - b.x).map((i) => String(i.s).trim()).join(' ').replace(/\s+/g, ' '); });
  const reSt = /\b(Aprovada|Recusada|Estornada|Cancelada|Pendente|Contestada|Chargeback)\b/, num = (s) => Number(String(s).replace(/\s/g, '').replace(/[^\d,\-]/g, '').replace(',', '.')) || 0, out = [], vistos = {};
  L.forEach((l, k) => { const st = l.t.match(reSt); if (!st || !/\d,\d{2}/.test(l.t)) return;
    const viz = (j) => L[j] && L[j].p === l.p && Math.abs(L[j].y - l.y) < l.h * 2.6 && !reSt.test(L[j].t) ? L[j].t : '';
    const bloco = [viz(k - 1), l.t, viz(k + 1)].join(' ');
    const d = bloco.match(/(\d{1,2}) (jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)[a-z]*,? (\d{4})/i), h = bloco.match(/\b(\d{2}:\d{2})\b/); if (!d) return;
    const data = d[3] + '-' + MES[d[2].toLowerCase()] + '-' + d[1].padStart(2, '0'), hora = h ? h[1] : '';
    const antes = l.t.slice(0, st.index).replace(/\d{1,2} \w{3},? \d{4}/, '').replace(/·/g, ' ').replace(/\b\d{2}:\d{2}\b/, '').trim().split(' '), ident = antes[antes.length - 1] || '';
    const vals = [...l.t.slice(st.index).matchAll(/([+\-−]?)\s*(?:R\$\s*)?([+\-−]?)\s*(\d{1,3}(?:\.\d{3})*,\d{2})/g)].map((m) => (/[\-−]/.test(m[1] + m[2]) ? -1 : 1) * num(m[3]));
    const meio = (bloco.match(/\b(Crédito|Débito|Pix|Boleto|Dinheiro)\b/) || [])[1] || (/^E\w{30,}$/.test(ident) ? 'Pix' : /^([2-9]|1\d)x$/.test((bloco.match(/\b(\d{1,2}x)\b/) || [''])[0]) ? 'Crédito' : ''), parc = (bloco.match(/\b(\d{1,2}x)\b/) || bloco.match(/À Vista/) || [''])[0], origem = (bloco.match(/Maquininha|Gestão de Cobrança|Gestão de|Link de Pagamento|Link|Online|Tap/) || [''])[0];
    const id0 = 'IPP_' + ident + '_' + data.replace(/-/g, '').slice(0, 8).replace(/^(\d{4})(\d{2})(\d{2})$/, '$1$2$3') + hora.replace(':', ''); vistos[id0] = (vistos[id0] || 0) + 1;
    out.push({ id: id0 + (vistos[id0] > 1 ? '_' + vistos[id0] : ''), data: data, hora: hora, meio: meio, bandeira: '', parcelas: parc === 'À Vista' || !parc ? 'À Vista' : parc.replace('x', ''), origem: origem.replace(/^Gestão de$/, 'Gestão de Cobrança'), status: st[1], bruto: vals[0] || 0, liquido: vals[1] || 0, taxa: Math.round(((vals[0] || 0) - (vals[1] || 0)) * 100) / 100 });
  });
  return out;
}
// boleto de shopping (demonstrativo de contas) e recibos de pagamento da folha → linhas para lançar como despesas
const FIN_CNPJ = { '60364682': 'Cerâmica', '40576004': 'Via Verde', '60248043': 'Cruzeiro do Sul', '58254416': 'Via Norte', '61528990': 'Sumaúma' };
function pdfLinhas_(itens) { const ord = itens.filter((i) => String(i.s).trim()).sort((a, b) => a.p - b.p || a.y - b.y || a.x - b.x), L = [];
  ord.forEach((i) => { const u = L[L.length - 1]; if (u && u.p === i.p && Math.abs(u.y - i.y) <= Math.max(2.5, (i.h || 8) * 0.45)) u.it.push(i); else L.push({ p: i.p, y: i.y, it: [i] }); });
  L.forEach((l) => { l.it.sort((a, b) => a.x - b.x); l.t = l.it.map((i) => String(i.s).trim()).join(' ').replace(/\s+/g, ' '); }); return L; }
const numBRp = (s) => Number(String(s).replace(/\./g, '').replace(',', '.')) || 0;
function lerDocFinanceiro(itens) {
  const L = pdfLinhas_(itens), tudo = L.map((l) => l.t).join('\n'), cn = (tudo.match(/(\d{2})\.(\d{3})\.(\d{3})\/0001-\d{2}/g) || []).map((c) => c.replace(/\D/g, '').slice(0, 8)).find((c) => FIN_CNPJ[c]);
  const loja = cn ? FIN_CNPJ[cn] : '';
  if (/DEMONSTRATIVO DE CONTAS/i.test(tudo)) { // boleto do shopping
    const mapa = [[/aluguel/i, 'aluguel'], [/fundo de promo/i, 'condominio'], [/encargo comum|condom/i, 'condominio'], [/ar condicionado|climatiza/i, 'energia'], [/energia/i, 'energia'], [/[aá]gua|esgoto/i, 'agua'], [/iptu/i, 'iptu'], [/dedetiz|limpeza|seguran|vigil/i, 'limpeza'], [/manuten|reforma|obra/i, 'manutencao'], [/internet|telefon/i, 'internet']];
    const out = []; let comp = '';
    L.forEach((l) => { if (/total|valor do documento|multa|juros|vencimento|mensagem|benefici|pagador/i.test(l.t)) return; const m = l.t.match(/^(?:(?:ALUGUEL|ENCARGOS|FUNDO DE PROMO[ÇC][ÃA]O|OUTRAS RECEITAS)\s+)?(.+?)\s+(\d{2})\/(\d{4})\s+(\d{1,3}(?:\.\d{3})*,\d{2})(?:\s|$)/i); if (!m) return;
      const desc = m[1].trim(), v = numBRp(m[4]); if (!v) return; comp = comp || m[3] + '-' + m[2]; const k = (mapa.find(([re]) => re.test(desc)) || [null, 'ocupacao'])[1]; out.push({ categoria: k, descricao: desc, valor: v, competencia: m[3] + '-' + m[2] }); });
    const tot = (tudo.match(/Valor do Documento[\s\S]{0,400}?(\d{1,3}(?:\.\d{3})*,\d{2})/i) || [])[1];
    return { tipo: 'boleto', loja: loja, competencia: comp, linhas: out, total: tot ? numBRp(tot) : out.reduce((a, x) => a + x.valor, 0), titulo: 'Boleto do shopping' };
  }
  if (/Folha Mensal|Recibo de Pagamento|Total de Vencimentos/i.test(tudo)) { // recibos da folha (cada funcionária pode vir em 2 vias)
    const MES = { janeiro: '01', fevereiro: '02', 'março': '03', marco: '03', abril: '04', maio: '05', junho: '06', julho: '07', agosto: '08', setembro: '09', outubro: '10', novembro: '11', dezembro: '12' };
    const cm = tudo.match(/(janeiro|fevereiro|mar[çc]o|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro) de (\d{4})/i), comp = cm ? cm[2] + '-' + MES[cm[1].toLowerCase()] : '';
    const vistos = {}, soma = {}, pessoas = []; let atual = null, xV = 0, xD = 0, fgtsProx = false;
    L.forEach((l, i) => { const hv = l.it.find((x) => /^Vencimentos$/i.test(String(x.s).trim())), hd = l.it.find((x) => /^Descontos$/i.test(String(x.s).trim())); if (hv && hd) { xV = hv.x + (hv.w || 0); xD = hd.x + (hd.w || 0); return; }
      const nm = l.t.match(/^(\d+)\s+([A-ZÀ-Ú][A-ZÀ-Ú .'-]{5,}?)\s+\d{6}\s+\d+\s+\d+$/); if (nm && L[i - 1] && /Nome do Funcion/i.test(L[i - 1].t)) { const k = nm[1] + nm[2]; atual = vistos[k] ? null : { nome: nm[2].trim(), v: {} }; if (atual) { vistos[k] = 1; pessoas.push(atual); } return; }
      if (!atual) return; if (/F\.?G\.?T\.?S do M[eê]s/i.test(l.t)) { fgtsProx = true; return; }
      if (fgtsProx) { fgtsProx = false; const vs = l.it.filter((x) => /^\d{1,3}(\.\d{3})*,\d{2}$/.test(String(x.s).trim())); if (vs.length >= 4) atual.fgts = numBRp(vs[3].s); return; }
      const cod = l.t.match(/^(\d{1,4})\s+(.+?)\s+[\d:.,]+\s/); if (!cod || !xV) return; const vals = l.it.filter((x) => /^\d{1,3}(\.\d{3})*,\d{2}$/.test(String(x.s).trim()));
      vals.forEach((x) => { const fim = x.x + (x.w || 0); if (Math.abs(fim - xV) < Math.abs(fim - xD) && Math.abs(fim - xV) < 40) { const d = cod[2].toUpperCase(); const k = /PRO-?LABORE/.test(d) ? 'prolabore' : /COMISS|DSR|PREMIO|PRÊMIO|BONIF/.test(d) ? 'comissoes' : /HORA EXTRA|ADICIONAL|NOTURNO/.test(d) ? 'horas_extras' : /F[EÉ]RIAS|13[ºO°]|D[EÉ]CIMO|RESCIS|AVISO PR/.test(d) ? 'uso_provisao' : 'salarios'; atual.v[k] = (atual.v[k] || 0) + numBRp(x.s); } }); });
    pessoas.forEach((p) => { Object.keys(p.v).forEach((k) => { soma[k] = (soma[k] || 0) + p.v[k]; }); if (p.fgts) soma.fgts = (soma.fgts || 0) + p.fgts; });
    const nomes = { salarios: 'Salários (folha ' + comp + ')', comissoes: 'Comissões, DSR e prêmios (folha ' + comp + ')', horas_extras: 'Horas extras e adicionais (folha ' + comp + ')', prolabore: 'Pró-labore (folha ' + comp + ')', fgts: 'FGTS do mês (folha ' + comp + ')', uso_provisao: '13º/férias/rescisão na folha ' + comp };
    const linhas = Object.keys(soma).map((k) => ({ categoria: k, descricao: nomes[k] || k, valor: Math.round(soma[k] * 100) / 100, competencia: comp }));
    return { tipo: 'folha', loja: loja, competencia: comp, linhas: linhas, pessoas: pessoas.length, total: linhas.reduce((a, x) => a + x.valor, 0), titulo: 'Recibos da folha' };
  }
  return null;
}
function lerOFX(txt) { const conta = ((txt.match(/<ACCTID>([^<\r\n]+)/) || [])[1] || '').trim(), banco = ((txt.match(/<ORG>([^<\r\n]+)/) || [])[1] || '').trim(), out = [];
  (txt.match(/<STMTTRN>[\s\S]*?<\/STMTTRN>/g) || []).forEach((t) => { const g = (k) => ((t.match(new RegExp('<' + k + '>([^<\\r\\n]*)')) || [])[1] || '').trim(); const dt = g('DTPOSTED'); if (dt.length < 8) return;
    out.push({ id: g('FITID'), data: dt.slice(0, 4) + '-' + dt.slice(4, 6) + '-' + dt.slice(6, 8), valor: Number(g('TRNAMT').replace(',', '.')), memo: g('MEMO') || g('NAME') }); });
  return { conta: (banco ? banco.split(' ')[0] + ' ' : '') + conta, linhas: out }; }
// ---------- 💰 Caixa: fluxo pelo extrato + ponte "lucro → dinheiro na conta" ----------
const FIN_NOVO = true; // liga as abas Caixa e Arquivos quando o servidor novo estiver publicado
const FIN_FXN = { vendas: 'Vendas recebidas (maquininha, Pix)', outras: 'Outras entradas', interna: 'Transferências entre contas da loja', receitas: 'Rendimentos e entregas', sem_e: 'Entradas sem categoria', fornecedor: 'Fornecedores (mercadoria)', ja_lancado: 'Boleto do shopping, folha e guias (já lançados)', das: 'DAS (Simples)', difal: 'DIFAL', retirada: 'Retiradas dos sócios', provisao: '13º, férias e rescisões', financeiras: 'Juros e empréstimos', sem_s: 'Saídas sem categoria', outros: 'Outros' };
function finSomaFluxo(a, r) { if (!a) a = { fluxo: {}, ponte: {}, dre: {}, formas: {}, real: 0, n: 0, grupos: r.grupos, cats: r.cats, mes: r.mes, loja: 'REDE' }; ['fluxo', 'ponte', 'dre', 'formas'].forEach((k) => { Object.keys(r[k] || {}).forEach((q) => { if (typeof r[k][q] === 'number') a[k][q] = (a[k][q] || 0) + r[k][q]; else if (r[k][q]) a[k][q] = r[k][q]; }); }); a.real += r.real; a.n += r.n; return a; }
function carregarCaixa(res) {
  const tok = FIN.mes + 'caixa' + FIN.loja; FIN.tok = tok; let arq = null, fx = null; const fim = () => { if (FIN.tok === tok && arq && fx) desenharCaixa(res, fx, arq); };
  rodar('finArquivos', [S.token, FIN.mes], (a) => { arq = a; fim(); }, () => { arq = { lojas: [] }; fim(); });
  if (FIN.loja !== 'REDE') { rodar('finFluxo', [S.token, FIN.loja, FIN.mes], (r) => { fx = r; fim(); }, (e) => res.replaceChildren(el('div', 'aviso-meta', '⚠️ ' + ((e && e.message) || e)))); return; }
  const ls = FIN_LOJAS(); let tot = null; const prox = (i) => { if (FIN.tok !== tok) return; if (i >= ls.length) { fx = tot; fim(); return; } res.replaceChildren(el('div', 'sub', 'Montando o caixa da rede: ' + ls[i] + ' (' + (i + 1) + '/' + ls.length + ')…'));
    rodar('finFluxo', [S.token, ls[i], FIN.mes], (r) => { tot = finSomaFluxo(tot, r); prox(i + 1); }, () => prox(i + 1)); }; prox(0);
}
function desenharCaixa(res, r, arq) {
  res.replaceChildren(); const p = r.ponte, d = r.dre, f = r.fluxo, g = (k) => f[k] || 0, ml = finMesLbl(r.mes), lojas = r.loja === 'REDE' ? FIN_LOJAS() : [r.loja];
  // aviso: extratos faltando
  const falta = []; (arq.lojas || []).filter((l) => lojas.indexOf(l.loja) >= 0).forEach((l) => { l.contas.forEach((c) => { const o = c.meses[r.mes]; if (o && o.st !== 'ok' && o.st !== 'futuro') falta.push(l.loja + ' · ' + c.nome + (o.st === 'parcial' ? ' (só até ' + isoBR(o.ate).slice(0, 5) + ')' : '')); }); });
  if (falta.length) { const a = el('div', 'aviso-meta', '⚠️ Faltam extratos de ' + ml + ': ' + falta.join(' · ') + '. Sem eles o caixa fica incompleto — veja ✅ Arquivos.'); res.append(a); }
  const k = el('div', 'fin-kpi'); [[p.lucro, 'lucro na DRE'], [r.real, 'sobrou no banco'], [r.real - p.lucro, 'diferença']].forEach(([v, t]) => { const c = el('div', 'card'); c.append(el('b', v < 0 ? 'fneg' : '', finR(v)), el('div', 'sm', t)); k.append(c); }); res.append(k);
  // ponte
  const itens = [['vendas', 'Vendas: entrou no banco × vendido no USE', 'Vendas em dinheiro que ficaram na loja (' + rs(r.formas.dinheiro || 0) + '), crediário Bemol/carnê (' + rs(r.formas.crediario || 0) + '), taxas da maquininha e vendas do fim do mês que só caem no mês seguinte.'],
    ['estoque', 'Compras de mercadoria × custo do que foi vendido', 'Pago a fornecedores ' + rs(-g('fornecedor')) + ' · custo das peças vendidas ' + rs(d.cmv || 0) + '. Quando compra mais do que vende, o dinheiro vira estoque: não é prejuízo, mas é dinheiro parado na arara.'],
    ['retirada', 'Retiradas dos sócios', 'Lucro que saiu da conta para os sócios.'],
    ['despesas', 'Despesas: mês da DRE × mês do pagamento', 'Na DRE ' + rs(d.despesas || 0) + ' · pago no extrato neste mês ' + rs(-(Object.keys(f).filter((q) => /^g_/.test(q)).reduce((a, q) => a + f[q], 0) + g('ja_lancado') + g('financeiras'))) + '. Ex.: folha de outubro paga em novembro.'],
    ['prov', 'Provisões de 13º e férias (na DRE, ainda não pagas)', 'Esse dinheiro deveria ficar guardado para o 13º e as férias.'],
    ['provPaga', '13º, férias e rescisões pagos', 'Saíram do caixa, mas já estavam nas provisões dos meses anteriores.'],
    ['simples', 'Simples: DRE × DAS pago no mês', 'Na DRE ' + rs(d.simples || 0) + (d.simplesEstimado ? ' (estimado)' : '') + ' · DAS pago ' + rs(-g('das')) + '. O DAS pago no mês costuma ser do mês anterior.'],
    ['difal', 'DIFAL: DRE × pago no mês', 'Na DRE ' + rs(d.difal || 0) + ' (% do custo vendido) · pago ' + rs(-g('difal')) + '.'],
    ['receitas', 'Rendimentos e entregas', ''],
    ['outros', 'Sem categoria e outros', 'Classifique os lançamentos sem categoria no 🏦 Extratos para este número diminuir.']].filter((x) => Math.abs(p[x[0]] || 0) >= 1).sort((a, b) => Math.abs(p[b[0]]) - Math.abs(p[a[0]]));
  const c1 = el('div', 'card fin-ponte'), mx = Math.max(1, ...itens.map((x) => Math.abs(p[x[0]])), Math.abs(p.lucro), Math.abs(r.real));
  c1.append(el('h3', '', '🔎 Para onde foi o lucro de ' + ml), el('div', 'sm', 'Começa no lucro da DRE e mostra o que aumentou (+) ou tirou (−) dinheiro da conta até chegar no que sobrou no banco.'));
  const linha = (t, v, cls, ex) => { const w = el('div', 'fp ' + (cls || '')), h = el('div', 'fp-h'); h.append(el('span', '', t), el('b', v < 0 ? 'fneg' : 'fpos', (v > 0 && cls !== 'tot' ? '+' : '') + finR(v))); const bar = el('div', 'fp-bar'), i = el('i', v < 0 ? 'n' : 'p'); i.style.width = Math.max(2, Math.abs(v) / mx * 100) + '%'; bar.append(i); w.append(h, bar); if (ex) w.append(el('div', 'sm', ex)); return w; };
  c1.append(linha('Lucro líquido na DRE', p.lucro, 'tot')); itens.forEach((x) => c1.append(linha(x[1], p[x[0]], '', x[2]))); c1.append(linha('= Sobrou no banco (movimento do mês)', r.real, 'tot'));
  const pior = itens.filter((x) => p[x[0]] < 0 && x[0] !== 'outros')[0]; if (pior && p.lucro > 0 && r.real < p.lucro) c1.append(el('div', 'fin-dica', '💡 O que mais segurou o dinheiro em ' + ml + ': ' + pior[1].split(':')[0].toLowerCase() + ' (' + finR(p[pior[0]]) + ').'));
  res.append(c1);
  // fluxo de caixa
  const c2 = el('div', 'card'), tb = el('table', 'fin-fx'); c2.append(el('h3', '', '💰 Fluxo de caixa de ' + ml), el('div', 'sm', 'O que entrou e saiu de verdade nos extratos importados (' + r.n + ' lançamentos), pela data do pagamento.'));
  const nome = (q) => FIN_FXN[q] || (/^g_/.test(q) ? 'Despesas · ' + (((r.grupos || []).find((x) => x[0] === q.slice(2)) || [0, q.slice(2)])[1]) : q);
  const bloco = (tit, ks) => { const tot = ks.reduce((a, q) => a + f[q], 0); const tr = el('tr', 'g'); tr.append(el('td', '', tit), el('td', tot < 0 ? 'fneg' : 'fpos', finR(tot))); tb.append(tr); ks.sort((a, b) => Math.abs(f[b]) - Math.abs(f[a])).forEach((q) => { const t2 = el('tr', 'c'); t2.append(el('td', '', nome(q)), el('td', f[q] < 0 ? 'fneg' : '', finR(f[q]))); tb.append(t2); }); };
  const ks = Object.keys(f).filter((q) => Math.abs(f[q]) >= 0.5); bloco('Entradas', ks.filter((q) => f[q] > 0)); bloco('Saídas', ks.filter((q) => f[q] < 0));
  const tf = el('tr', 'tot'); tf.append(el('td', '', '= Saldo do mês'), el('td', r.real < 0 ? 'fneg' : 'fpos', finR(r.real))); tb.append(tf); c2.append(tb);
  if (g('interna')) c2.append(el('div', 'sm', '🔁 Transferências entre contas da loja: quando os extratos de todas as contas estão importados, elas se anulam. Se aparecem como entrada, normalmente é o dinheiro das vendas vindo da InfinitePay.'));
  res.append(c2);
  const c3 = el('div', 'card'); c3.append(el('h3', '', '🧾 Vendas no USE por forma de pagamento'), el('div', 'sm', 'Dinheiro ' + rs(r.formas.dinheiro || 0) + ' · Pix ' + rs(r.formas.pix || 0) + ' · Cartão ' + rs(r.formas.cartao || 0) + ' · Crediário/Bemol/carnê ' + rs(r.formas.crediario || 0)), el('div', 'sm', 'O dinheiro em espécie só aparece no banco se for depositado — se ele for usado para pagar contas na loja, essas saídas não aparecem no extrato.')); res.append(c3);
}
// ---------- ✅ Arquivos: checklist automático do que já foi importado ----------
function desenharArq(res, a) {
  res.replaceChildren(); const ST = { ok: '✅', parcial: '⚠️', falta: '❌', futuro: '·', na: '—' };
  const stLoja = (l, m) => { const s = l.contas.map((c) => c.meses[m].st).filter((x) => x !== 'na'); if (!s.length) return 'falta'; if (s.every((x) => x === 'futuro')) return 'futuro'; if (s.every((x) => x === 'ok' || x === 'futuro')) return 'ok'; return s.some((x) => x === 'ok' || x === 'parcial') ? 'parcial' : 'falta'; };
  if (!FIN.arq || !a.lojas.some((l) => l.loja === FIN.arq.loja) || a.meses.indexOf(FIN.arq.m) < 0) FIN.arq = { loja: (a.lojas.find((l) => stLoja(l, a.mes) !== 'ok') || a.lojas[0]).loja, m: a.mes };
  const c = el('div', 'card'), tb = el('table', 'fin-arq'), hd = el('tr'); hd.append(el('th', '', 'Extratos')); a.meses.forEach((m) => hd.append(el('th', '', finMesLbl(m).split('/')[0]))); tb.append(hd);
  a.lojas.forEach((l) => { const tr = el('tr'); tr.append(el('td', '', l.loja)); a.meses.forEach((m) => { const td = el('td', FIN.arq.loja === l.loja && FIN.arq.m === m ? 'on' : '', ST[stLoja(l, m)]); td.addEventListener('click', () => { FIN.arq = { loja: l.loja, m: m }; desenharArq(res, a); }); tr.append(td); }); tb.append(tr); });
  c.append(el('h3', '', '✅ Checklist dos arquivos'), el('div', 'sm', 'Confere sozinho o que já foi importado em cada loja. ✅ completo · ⚠️ incompleto · ❌ não importado. Toque num quadrinho para ver o detalhe.'), tb); res.append(c);
  const l = a.lojas.find((x) => x.loja === FIN.arq.loja), m = FIN.arq.m, d = el('div', 'card fin-arqd'); d.append(el('h3', '', l.loja + ' · ' + finMesLbl(m)));
  const item = (st, t, ex) => { const x = el('div', 'fa-i'); x.append(el('span', '', ST[st] || st), el('div', '', '')); x.lastChild.append(el('b', '', t)); if (ex) x.lastChild.append(el('div', 'sm', ex)); d.append(x); };
  d.append(el('div', 'fin-lb', 'EXTRATOS DAS CONTAS')); if (!l.contas.length) d.append(el('div', 'sm', 'Nenhuma conta conhecida ainda. Importe o primeiro extrato desta loja em 🏦 Extratos.'));
  l.contas.forEach((cc) => { const o = cc.meses[m]; item(o.st, cc.nome, o.st === 'futuro' ? 'mês ainda não começou' : o.n ? isoBR(o.de).slice(0, 5) + ' a ' + isoBR(o.ate).slice(0, 5) + ' · ' + o.n + ' lançamentos' + (o.st === 'parcial' ? ' · falta o fim do mês' : '') : 'não importado'); });
  const rc = l.receb[m]; if (rc.st !== 'na') { d.append(el('div', 'fin-lb', 'VENDAS DA MAQUININHA')); item(rc.st, 'Relatório de vendas da InfinitePay', rc.n ? rc.n + ' vendas · até ' + isoBR(rc.ate).slice(0, 5) : 'não importado (💳 Recebíveis)'); }
  const dc = l.docs[m]; d.append(el('div', 'fin-lb', 'DOCUMENTOS DO MÊS'));
  if (dc.boleto !== 'na') item(dc.boleto, 'Boleto do shopping', dc.boleto === 'ok' ? 'aluguel lançado' : dc.boleto === 'futuro' ? 'ainda não chegou' : 'leia o PDF em 🧾 Despesas');
  item(dc.folha, 'Folha (recibos de pagamento)', dc.folha === 'ok' ? 'salários lançados' : dc.folha === 'futuro' ? 'mês em andamento' : 'leia o PDF dos recibos em 🧾 Despesas');
  item(dc.das, 'DAS do Simples (competência ' + finMesLbl(m) + ')', dc.das === 'ok' ? 'classificado' : dc.das === 'futuro' ? 'vence no mês seguinte' : 'classifique o pagamento do DAS no extrato do mês seguinte');
  const sc = l.semCat[m]; d.append(el('div', 'fin-lb', 'CLASSIFICAÇÃO')); item(sc ? 'parcial' : 'ok', sc ? sc + ' lançamento(s) sem categoria' : 'Tudo classificado', '');
  if (sc) { const b = el('button', 'btn pri', '🏷️ Classificar agora'); b.style.cssText = 'width:100%;margin-top:8px'; b.addEventListener('click', () => { FIN.sub = 'ext'; FIN.loja = l.loja; FIN.mes = m; FIN.filtro = 'sem'; carregarFin(); }); d.append(b); }
  res.append(d);
}
function desenharFinExt(res, r) {
  res.replaceChildren(); FIN.cats = r.cats;
  const imp = el('div', 'card'), fi = el('input'); fi.type = 'file'; fi.accept = '.ofx,.OFX,.pdf,.PDF,application/pdf'; fi.className = 'hide'; const bt = el('button', 'btn pri', '📥 Importar extrato (OFX ou PDF) de ' + FIN.loja); bt.style.width = '100%'; bt.addEventListener('click', () => fi.click());
  fi.addEventListener('change', async () => { const f = fi.files[0]; if (!f) return; let x; try { x = /\.pdf$/i.test(f.name) || f.type === 'application/pdf' ? lerPDFExtrato(await itensPDF(f)) : lerOFX(await f.text()); } catch (e) { toast('Não consegui ler este arquivo: ' + e.message); fi.value = ''; return; } if (!x.linhas.length) { toast('Não achei lançamentos neste arquivo. É o extrato do banco (OFX ou PDF)?'); fi.value = ''; return; } bt.disabled = true; bt.textContent = 'Importando ' + x.linhas.length + ' lançamentos…';
    rodar('finImportarExtrato', [S.token, FIN.loja, x.conta, f.name, x.linhas], (o) => { toast(o.novas + ' novos · ' + o.auto + ' já classificados sozinhos' + (o.duplicadas ? ' · ' + o.duplicadas + ' já existiam' : ''), 5000); carregarFin(); }, () => { bt.disabled = false; }); fi.value = ''; });
  imp.append(bt, fi, el('div', 'sm', 'Importe o extrato do banco ou da InfinitePay (OFX ou PDF), direto do celular. Cada lançamento entra uma vez só.')); res.append(imp);
  const l = r.lista, sem = l.filter((x) => !x.categoria); const fl = el('div', 'fin-ch'); [['sem', 'Sem categoria (' + sem.length + ')'], ['todos', 'Todos (' + l.length + ')']].forEach(([k, t]) => { const x = el('button', k === FIN.filtro ? 'on' : '', t); x.addEventListener('click', () => { FIN.filtro = k; FIN.sel.clear(); desenharFinExt(res, r); }); fl.append(x); });
  const mb = el('button', FIN.multi ? 'on' : '', FIN.multi ? '✖️ Sair da seleção' : '☑️ Selecionar vários'); mb.addEventListener('click', () => { FIN.multi = !FIN.multi; FIN.sel.clear(); FIN.aberto = ''; desenharFinExt(res, r); }); fl.append(mb); res.append(fl);
  const tot = (f) => l.filter((x) => x.categoria !== 'desdobrado').filter(f).reduce((a, x) => a + x.valor, 0); res.append(el('div', 'sm', 'Entradas ' + rs(tot((x) => x.valor > 0)) + ' · Saídas ' + rs(-tot((x) => x.valor < 0))));
  // filtro por conta já classificada (para achar e corrigir erros)
  { const cnt = {}; l.forEach((x) => { if (!x.categoria || x.categoria === 'desdobrado') return; const o = cnt[x.categoria] = cnt[x.categoria] || { n: 0, v: 0 }; o.n++; o.v += x.valor; });
    const auto = l.filter((x) => x.auto).length, fs = el('select'); fs.className = 'fin-fsel'; const op = (v, t) => { const o = el('option', '', t); o.value = v; fs.append(o); };
    op('', '🔎 Filtrar por conta classificada…'); if (auto) op('auto', '🤖 Classificados sozinhos pelo app (' + auto + ')');
    const ks = Object.keys(cnt).sort((a, b) => Math.abs(cnt[b].v) - Math.abs(cnt[a].v)); const grp = {}; ks.forEach((k) => { const g = (r.cats[k] && r.cats[k][3]) || 'outras'; (grp[g] = grp[g] || []).push(k); });
    const GN = { pessoal: 'Pessoal', ocupacao: 'Ocupação', comerciais: 'Comerciais', administrativas: 'Administrativas', impostos: 'Impostos', financeiro: 'Financeiro', outras_receitas: 'Outras receitas', outras: 'Caixa, transferências e outras' };
    Object.keys(GN).filter((g) => grp[g]).forEach((g) => { const og = el('optgroup'); og.label = GN[g]; grp[g].forEach((k) => { const o = el('option', '', (r.cats[k] ? r.cats[k][0] + ' ' + r.cats[k][1].split(' (')[0] : k) + ' · ' + cnt[k].n + ' · ' + rs(cnt[k].v)); o.value = 'cat:' + k; og.append(o); }); fs.append(og); });
    fs.value = /^cat:|^auto$/.test(FIN.filtro) && [...fs.options].some((o) => o.value === FIN.filtro) ? FIN.filtro : ''; if (fs.value) fs.classList.add('on');
    fs.addEventListener('change', () => { FIN.filtro = fs.value || 'todos'; FIN.sel.clear(); FIN.aberto = ''; desenharFinExt(res, r); }); res.append(fs); }
  const vis = FIN.filtro === 'sem' ? sem : FIN.filtro === 'auto' ? l.filter((x) => x.auto) : /^cat:/.test(FIN.filtro) ? l.filter((x) => x.categoria === FIN.filtro.slice(4)) : l;
  if (/^cat:|^auto$/.test(FIN.filtro) && vis.length) { const t = vis.reduce((a, x) => a + x.valor, 0); res.append(el('div', 'sm', vis.length + ' lançamento(s) nesta conta · ' + rs(t) + '. Toque num lançamento para trocar a conta, ou use ☑️ Selecionar vários para corrigir vários de uma vez.')); }
  if (!vis.length) res.append(el('div', 'vazio', FIN.filtro === 'sem' ? (l.length ? 'Tudo classificado ✅' : 'Nenhum lançamento neste mês. Importe o extrato.') : 'Nada aqui.'));
  const ids = new Set(l.map((x) => x.id)); [...FIN.sel].forEach((i) => { if (!ids.has(i)) FIN.sel.delete(i); });
  const redesenha = () => { const sc = res.closest('.tc') || document.scrollingElement, y = sc.scrollTop; desenharFinExt(res, r); requestAnimationFrame(() => { sc.scrollTop = y; }); };
  if (FIN.multi) { const vs = vis.slice(0, 400).filter((x) => x.categoria !== 'desdobrado'), todos = vs.length && vs.every((x) => FIN.sel.has(x.id)); const ba = el('div', 'fin-ch'), b1 = el('button', '', todos ? '◻️ Desmarcar todos' : '✅ Marcar todos os ' + vs.length + ' da lista');
    b1.addEventListener('click', () => { vs.forEach((x) => todos ? FIN.sel.delete(x.id) : FIN.sel.add(x.id)); redesenha(); }); ba.append(b1);
    [['📤 Só saídas', (x) => x.valor < 0], ['📥 Só entradas', (x) => x.valor > 0]].forEach(([t, f]) => { const b = el('button', '', t); b.addEventListener('click', () => { FIN.sel.clear(); vs.filter(f).forEach((x) => FIN.sel.add(x.id)); redesenha(); }); ba.append(b); });
    res.append(ba, el('div', 'sm', 'Toque nos lançamentos para marcar. Depois escolha a conta embaixo e toque em Classificar.')); }
  vis.slice(0, 400).forEach((x) => { if (FIN.multi) { if (x.categoria === 'desdobrado') return; const on = FIN.sel.has(x.id), c = el('div', 'fin-lc' + (on ? ' sel' : '')), h = el('div', 'h'), t = el('div'), ck = el('input', 'ck'); ck.type = 'checkbox'; ck.checked = on;
      t.append(el('b', '', x.memo), el('small', '', isoBR(x.data).slice(0, 5) + (x.categoria ? ' · ' + (r.cats[x.categoria] ? r.cats[x.categoria][0] + ' ' + r.cats[x.categoria][1].split(' (')[0] : x.categoria) + (x.auto ? ' · 🤖' : '') : ' · sem categoria'))); t.style.cssText = 'flex:1;min-width:0';
      const vb = el('b', x.valor < 0 ? 'fneg' : 'fpos', rs(x.valor)); vb.style.cssText = 'flex:none;white-space:nowrap'; h.append(ck, t, vb); c.append(h); h.addEventListener('click', () => { on ? FIN.sel.delete(x.id) : FIN.sel.add(x.id); redesenha(); }); res.append(c); return; }
    const c = el('div', 'fin-lc'), h = el('div', 'h'), t = el('div'); t.append(el('b', '', x.memo), el('small', '', isoBR(x.data).slice(0, 5) + (x.categoria ? ' · ' + (r.cats[x.categoria] ? r.cats[x.categoria][0] + ' ' + r.cats[x.categoria][1].split(' (')[0] : x.categoria) + '' + (x.auto ? ' · 🤖' : '') : ' · toque para classificar')));
    const vb = el('b', x.valor < 0 ? 'fneg' : 'fpos', rs(x.valor)); vb.style.cssText = 'flex:none;white-space:nowrap'; t.style.cssText = 'flex:1;min-width:0'; h.append(t, vb); c.append(h); h.addEventListener('click', () => { const sc = res.closest('.tc') || document.scrollingElement, y = sc.scrollTop; FIN.aberto = FIN.aberto === x.id ? '' : x.id; desenharFinExt(res, r); requestAnimationFrame(() => { sc.scrollTop = y; }); });
    if (FIN.aberto === x.id) c.append(painelClass(x, r, (o) => { const sc = res.closest('.tc') || document.scrollingElement, y = sc.scrollTop; (o && o.itens || []).forEach((u) => { const it = r.lista.find((z) => z.id === u.id); if (it) Object.assign(it, u); }); desenharFinExt(res, r); requestAnimationFrame(() => { sc.scrollTop = y; }); })); res.append(c); });
  if (FIN.multi && FIN.sel.size) res.append(barraLote(res, r));
}
// classificar vários lançamentos de uma vez (mesma loja)
function barraLote(res, r) {
  const sl = r.lista.filter((x) => FIN.sel.has(x.id)), sai = sl.some((x) => x.valor < 0), ent = sl.some((x) => x.valor > 0), soma = sl.reduce((a, x) => a + x.valor, 0);
  const fS = (k) => ['recebiveis', 'rendimento', 'outra_entrada', 'entrega', 'desdobrado'].indexOf(k) < 0, fE = (k) => k !== 'desdobrado' && ['fornecedor', 'retirada', 'difal', 'uso_provisao', 'das'].indexOf(k) < 0;
  const filtro = (k) => (!sai || fS(k)) && (!ent || fE(k)), b = el('div', 'fin-lote'), cs = finSelConta(r.cats, filtro, ''), mo = el('select'), mm = el('input'), ap = el('input'), lb = el('label', 'sm');
  [['', 'Mês da despesa: o mês de cada lançamento'], ['m', 'Mês da despesa: escolher um mês para todos']].forEach(([v, t]) => { const o = el('option', '', t); o.value = v; mo.append(o); }); mm.type = 'month'; mm.value = FIN.mes || (sl[0] ? sl[0].data.slice(0, 7) : ''); mm.className = 'hide'; mo.addEventListener('change', () => { mm.className = mo.value ? '' : 'hide'; });
  ap.type = 'checkbox'; ap.checked = true; lb.append(ap, document.createTextNode(' Lembrar: classificar igual os próximos parecidos desta loja'));
  const ok = el('button', 'btn pri', '✅ Classificar ' + sl.length + ' lançamento' + (sl.length > 1 ? 's' : '')), dz = el('button', 'btn', '↩️ Tirar a categoria dos ' + sl.length + ' marcados');
  const fim = (o, msg) => { (o && o.itens || []).forEach((u) => { const it = r.lista.find((z) => z.id === u.id); if (it) Object.assign(it, u); }); toast(msg); FIN.sel.clear(); FIN.multi = false; const sc = res.closest('.tc') || document.scrollingElement, y = sc.scrollTop; desenharFinExt(res, r); requestAnimationFrame(() => { sc.scrollTop = y; }); };
  ok.addEventListener('click', () => { if (!cs.value) { toast('Escolha a conta.'); return; } if (mo.value && !mm.value) { toast('Escolha o mês.'); return; } ok.disabled = dz.disabled = true; const n = sl.length;
    rodar('finClassificar', [S.token, sl.map((x) => x.id), cs.value, FIN.loja, mo.value ? mm.value : '', ap.checked], (o) => fim(o, n + ' classificado(s)' + (o.atualizados > n ? ' + ' + (o.atualizados - n) + ' parecido(s)' : '') + ' ✅'), () => { ok.disabled = dz.disabled = false; }); });
  dz.addEventListener('click', () => { ok.disabled = dz.disabled = true; rodar('finClassificar', [S.token, sl.map((x) => x.id), '', '', '', false], (o) => fim(o, 'Categoria retirada de ' + o.atualizados + ' lançamento(s)'), () => { ok.disabled = dz.disabled = false; }); });
  b.append(el('b', '', sl.length + ' marcado' + (sl.length > 1 ? 's' : '') + ' · ' + rs(soma)), cs, mo, mm, lb, ok); if (sl.some((x) => x.categoria)) b.append(dz); return b;
}
function painelClass(x, r, depois) {
  const p = el('div', 'fin-pc'), mm = el('input'), ap = el('input'), lb = el('label', 'sm');
  if (x.categoria === 'desdobrado') { p.append(el('div', 'sm', '✂️ Este lançamento foi dividido em várias contas (as partes aparecem logo abaixo, com "·").'));
    const dz = el('button', 'btn', '↩️ Desfazer a divisão'); dz.style.cssText = 'width:100%;margin-top:8px'; dz.addEventListener('click', () => { dz.disabled = true; rodar('finDesdobrar', [S.token, x.id, []], () => { toast('Divisão desfeita'); FIN.aberto = ''; carregarFin(); }, () => { dz.disabled = false; }); }); p.append(dz); return p; }
  const filtro = x.valor < 0 ? (k) => ['recebiveis', 'rendimento', 'outra_entrada', 'entrega', 'desdobrado'].indexOf(k) < 0 : (k) => k !== 'desdobrado' && ['fornecedor', 'retirada', 'difal', 'uso_provisao', 'das'].indexOf(k) < 0;
  const cs = finSelConta(r.cats, filtro, x.categoria || '');
  mm.type = 'month'; mm.value = x.competencia || x.data.slice(0, 7); ap.type = 'checkbox'; ap.checked = true; lb.append(ap, document.createTextNode(' Lembrar: classificar igual os próximos parecidos desta loja'));
  const ok = el('button', 'btn pri', 'Salvar'); ok.addEventListener('click', () => { if (!cs.value) { toast('Escolha a conta.'); return; } ok.disabled = true; rodar('finClassificar', [S.token, [x.id], cs.value, x.loja, mm.value, ap.checked], (o) => { toast(o.atualizados > 1 ? 'Classificado + ' + (o.atualizados - 1) + ' parecido(s) ✅' : 'Classificado ✅'); FIN.aberto = ''; depois(o); }, () => { ok.disabled = false; }); });
  p.append(el('div', 'sm', 'Despesa da loja ' + x.loja + ' (cada loja tem o próprio financeiro).'), el('div', 'fin-lb', 'CONTA'), cs, el('div', 'fin-lb', 'MÊS DA DESPESA (competência)'), mm, el('div', 'sm', 'Ex.: folha de outubro paga em novembro → outubro. Com "Lembrar", o app faz igual nos próximos.'), lb, ok);
  // dividir em várias contas (boleto do shopping, folha…)
  const dv = el('details'); dv.style.marginTop = '10px'; dv.append(el('summary', '', '✂️ Dividir em várias contas (boleto do shopping, folha…)')); const lin = el('div'), tot = Math.abs(x.valor), falta = el('div', 'sm'), linhas = [];
  const recalc = () => { const s = linhas.reduce((a2, q) => a2 + (Number(String(q.v.value).replace(/\./g, '').replace(',', '.')) || 0), 0); falta.textContent = 'Total ' + rs(tot) + ' · dividido ' + rs(s) + ' · falta ' + rs(Math.round((tot - s) * 100) / 100); };
  const add = () => { const row = el('div', 'fin-cf'), c2 = finSelConta(r.cats, filtro, ''), v2 = el('input'), o2 = el('input'); v2.inputMode = 'decimal'; v2.placeholder = 'valor'; o2.placeholder = 'detalhe (opcional)'; v2.addEventListener('input', recalc); row.append(c2, v2, o2); lin.append(row); linhas.push({ c: c2, v: v2, o: o2 }); recalc(); };
  const mais = el('button', 'btn', '＋ parte'); mais.addEventListener('click', add); const sv = el('button', 'btn pri', 'Salvar divisão');
  sv.addEventListener('click', () => { const partes = linhas.filter((q) => q.c.value || q.v.value).map((q) => ({ categoria: q.c.value, valor: String(q.v.value).replace(/\./g, '').replace(',', '.'), competencia: mm.value, obs: q.o.value })); if (partes.length < 2) { toast('Coloque pelo menos 2 partes.'); return; } sv.disabled = true;
    rodar('finDesdobrar', [S.token, x.id, partes], (o) => { toast('Dividido em ' + o.partes + ' contas ✅'); FIN.aberto = ''; carregarFin(); }, () => { sv.disabled = false; }); });
  dv.append(el('div', 'sm', 'Use o boleto ou o holerite para separar os valores. O mês de competência acima vale para todas as partes.'), lin, falta, mais, sv); add(); add(); p.append(dv);
  if (x.categoria) { const dz = el('button', 'btn', '↩️ Desfazer classificação'); dz.style.cssText = 'width:100%;margin-top:8px'; dz.addEventListener('click', () => { dz.disabled = true; rodar('finClassificar', [S.token, [x.id], '', '', '', false], (o) => { toast('Classificação desfeita · o app também esqueceu a regra deste tipo de lançamento'); FIN.aberto = ''; depois(o); }, () => { dz.disabled = false; }); }); p.append(dz); }
  return p;
}
// --- recebíveis (InfinitePay) + conciliação ---
function lerCSV(txt) { const L = []; let row = [], f = '', q = false; for (let i = 0; i < txt.length; i++) { const ch = txt[i]; if (q) { if (ch === '"') { if (txt[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += ch; } else if (ch === '"') q = true; else if (ch === ',' || ch === ';') { row.push(f); f = ''; } else if (ch === '\n') { row.push(f); L.push(row); row = []; f = ''; } else if (ch !== '\r') f += ch; } if (f || row.length) { row.push(f); L.push(row); } return L; }
const numBR_ = (s) => Number(String(s || '').replace(/['\s\-R$]/g, '').replace(/\./g, '').replace(',', '.')) || 0;
function lerInfinite(txt) { const L = lerCSV(txt.replace(/^﻿/, '')), h = L[0] || [], ix = (n) => h.findIndex((c) => c.trim() === n); const iD = ix('Data e hora'), iM = ix('Meio - Meio'); if (iD < 0 || iM < 0) return null;
  const g = { b: ix('Meio - Bandeira'), p: ix('Meio - Parcelas'), o: ix('Tipo - Origem'), id: ix('Identificador'), st: ix('Status'), v: ix('Valor (R$)'), l: ix('Líquido (R$)'), t: ix('Taxa Aplicada - Valor(R$)'), n: ix('NSU') };
  return L.slice(1).filter((r) => r.length > 5 && r[iD]).map((r) => { const m = r[iD].match(/(\d{2})\/(\d{2})\/(\d{4})\s+(\d{2}:\d{2})/); return m ? { id: 'IP' + (r[g.n] || '') + '_' + (r[g.id] || '') + '_' + m[3] + m[2] + m[1] + m[4].replace(':', ''), data: m[3] + '-' + m[2] + '-' + m[1], hora: m[4], meio: r[iM], bandeira: r[g.b], parcelas: r[g.p], origem: r[g.o], status: r[g.st], bruto: numBR_(r[g.v]), liquido: numBR_(r[g.l]), taxa: numBR_(r[g.t]) } : null; }).filter(Boolean); }
function desenharFinRec(res) {
  res.replaceChildren(); const imp = el('div', 'card'), fi = el('input'); fi.type = 'file'; fi.accept = '.csv,.CSV,.pdf,.PDF,application/pdf'; fi.className = 'hide'; const bt = el('button', 'btn pri', '📥 Importar recebíveis (CSV ou PDF da InfinitePay) de ' + FIN.loja); bt.style.width = '100%'; bt.addEventListener('click', () => fi.click());
  fi.addEventListener('change', async () => { const f = fi.files[0]; if (!f) return; let x; try { x = /\.pdf$/i.test(f.name) || f.type === 'application/pdf' ? lerPDFVendasIP(await itensPDF(f)) : lerInfinite(await f.text()); } catch (e) { toast('Não consegui ler este arquivo: ' + e.message); fi.value = ''; return; } if (!x || !x.length) { toast('Não reconheci este arquivo. Use o Relatório de Vendas da InfinitePay (CSV ou PDF).'); fi.value = ''; return; } bt.disabled = true; bt.textContent = 'Importando ' + x.length + ' transações…';
    rodar('finImportarReceb', [S.token, FIN.loja, f.name, x], (o) => { toast(o.novas + ' transações novas' + (o.duplicadas ? ' · ' + o.duplicadas + ' já existiam' : ''), 4000); carregarFin(); }, () => { bt.disabled = false; }); fi.value = ''; });
    imp.append(bt, fi, el('div', 'sm', 'InfinitePay: Relatório de Vendas em CSV ou PDF. Pode importar de novo sem duplicar.')); res.append(imp);
  const out = el('div'); res.append(out); out.append(el('div', 'sub', 'Conferindo com as vendas do USE…'));
  rodar('finConciliacao', [S.token, FIN.loja, FIN.mes], (r) => { out.replaceChildren(); if (r.vazio) { out.append(el('div', 'vazio', 'Nenhum recebível de ' + FIN.loja + ' em ' + finMesLbl(FIN.mes) + '. Importe o CSV da maquininha.')); return; }
    const kp = el('div', 'fin-kpi'); [[rs(r.maq.bruto).replace(/,\d\d$/, ''), 'na maquininha (' + r.maq.n + ')', ''], [rs(r.maq.taxa).replace(/,\d\d$/, ''), 'taxas · ' + (r.maq.bruto ? (Math.round(r.maq.taxa / r.maq.bruto * 10000) / 100).toString().replace('.', ',') : 0) + '%', 'r'], [Math.round(r.ok.valor / Math.max(r.maq.bruto, 1) * 100) + '%', 'conciliado', 'g']].forEach(([v, l, c]) => { const k = el('div'); k.append(el('b', c, v), el('span', '', l)); kp.append(k); }); out.append(kp);
    const c = el('div', 'card'); c.append(el('b', '', '🔎 Conciliação de ' + finMesLbl(r.mes) + (r.ate ? ' (até ' + isoBR(r.ate).slice(0, 5) + ')' : ''))); [['✅ Bateram (USE = maquininha)', r.ok.n, r.ok.valor], ['🧾 Só no USE (cartão/Pix sem transação na maquininha)', r.soUseTot.n, r.soUseTot.valor], ['💳 Só na maquininha (sem venda no USE)', r.soMaqTot.n, r.soMaqTot.valor]].forEach(([t, n, v]) => { const it = el('div', 'fin-it'); it.append(el('span', '', t + ' · ' + n), el('b', '', rs(v))); c.append(it); });
    c.append(el('div', 'sm', 'Vendas do USE no cartão e Pix: ' + rs(r.use.valor) + ' · maquininha aprovada: ' + rs(r.maq.bruto) + ' · diferença ' + rs(r.maq.bruto - r.use.valor) + '. O Pix recebido direto na conta (fora da maquininha) e a venda dividida em 2 cartões aparecem como diferença.')); out.append(c);
    // dia a dia: maquininha x USE pela data da venda (o recebimento D+1 não entra)
    if (r.dias && r.dias.length) { const dd = el('div', 'card'), tbd = el('table', 'fin-t'), h0 = el('tr'); ['Dia', 'Cartão USE', 'Cartão maq.', 'Dif.', 'Pix USE', 'Pix maq.', 'Dif.'].forEach((x) => h0.append(el('th', '', x))); tbd.append(h0);
      const nOk = r.dias.filter((d) => d.ok).length;
      dd.append(el('b', '', '📅 Dia a dia · ' + nOk + ' de ' + r.dias.length + ' dias batendo'), el('div', 'sm', 'Vendas do USE por forma de pagamento (mesma base do relatório de caixa, sem o Crediário Bemol, que não passa na maquininha) × transações da maquininha pela data da venda — o recebimento D+1 não entra. Horário da InfinitePay convertido para o fuso da loja. ✅* = bate, mas com diferença explicada (venda em 2 cartões, forma trocada, acréscimo do parcelamento, centavos). Toque no dia para ver. ⚠️ = sobrou algo sem explicação.'));
      const CASO = { troca: ['🔄', 'Forma de pagamento diferente no USE'], dividido: ['✂️', 'Venda paga em mais de uma transação'], junto: ['🧩', 'Vendas pagas juntas numa transação só'], juros: ['💳', 'Cliente pagou acréscimo do parcelamento/cobrança'], centavos: ['🪙', 'Valor digitado com centavos diferentes'], outroDia: ['📆', 'Lançado em dias diferentes'], compensa: ['⚖️', 'No total do dia se compensa (Pix arredondado ou pago em partes em outro horário)'] };
      const txtCaso = (c) => { const u = c.u.map((x) => 'venda ' + x.v + ' ' + x.m + ' ' + rs(x.val)).join(' + '), m = c.r.map((x) => x.m + (x.parc && x.parc !== 'À Vista' ? ' ' + x.parc + 'x' : '') + ' ' + rs(x.val) + (x.h ? ' às ' + x.h : '')).join(' + ');
        if (c.tipo === 'juros') return u + ' → maquininha ' + m + ' (acréscimo ' + rs(c.r[0].val - c.u[0].val) + ' pago pela cliente)';
        if (c.tipo === 'compensa') { const su = c.u.reduce((a, x) => a + x.val, 0), sm = c.r.reduce((a, x) => a + x.val, 0); return 'USE ' + rs(su) + ' (' + c.u.map((x) => x.h + ' ' + x.m + ' ' + rs(x.val)).join(', ') + ') × maquininha ' + rs(sm) + ' (' + c.r.map((x) => (x.h || 's/ hora') + ' ' + x.m + ' ' + rs(x.val)).join(', ') + ')' + (Math.abs(sm - su) >= 0.01 ? ' · diferença ' + rs(sm - su) : ''); }
        if (c.tipo === 'outroDia') return u + ' em ' + isoBR(c.d).slice(0, 5) + ' → maquininha ' + m + ' em ' + isoBR(c.r[0].data).slice(0, 5);
        return 'USE: ' + u + ' → maquininha: ' + m; };
      r.dias.forEach((d) => { const cu = d.use.c + d.use.db, cm = d.maq.c + d.maq.db, dc = Math.round((cm - cu) * 100) / 100, ok = d.ok, cs = d.casos || [];
        const tr = el('tr', ok ? '' : 'neg'); [(ok ? (cs.length ? '✅* ' : '✅ ') : '⚠️ ') + isoBR(d.d).slice(0, 5), finR(cu), finR(cm), dc ? finR(dc) : '0', finR(d.use.p), finR(d.maq.p), d.dif.p ? finR(d.dif.p) : '0'].forEach((v, i) => { const td = el('td', '', v); if (!ok && ((i === 3 && dc) || (i === 6 && d.dif.p))) td.className = 'neg'; tr.append(td); }); tbd.append(tr);
        if (ok && !cs.length) return; tr.style.cursor = 'pointer'; tr.addEventListener('click', () => { const aberto = tr.nextSibling && tr.nextSibling.classList && tr.nextSibling.classList.contains('det-dia'); if (aberto) { tr.nextSibling.remove(); return; }
          const td = el('td'); td.colSpan = 7; td.style.textAlign = 'left'; const w = el('div', 'sm');
          if (cs.length) { w.append(el('b', '', ok ? '✅ Bate — as diferenças têm explicação:' : 'Explicado (não é divergência):')); cs.forEach((c) => w.append(el('div', '', (CASO[c.tipo] || ['•'])[0] + ' ' + (CASO[c.tipo] || ['', c.tipo])[1] + ': ' + txtCaso(c)))); }
          if (d.soMaq.length) { w.append(el('b', '', '⚠️ Na maquininha e não no USE:')); d.soMaq.forEach((x) => w.append(el('div', '', '• ' + (x.h || 'sem horário') + ' · ' + x.m + (x.parc && x.parc !== 'À Vista' ? ' ' + x.parc + 'x' : '') + ' · ' + rs(x.val) + (x.origem ? ' · ' + x.origem : '')))); }
          if (d.soUse.length) { w.append(el('b', '', '⚠️ No USE e não na maquininha:')); d.soUse.forEach((x) => w.append(el('div', '', '• ' + x.h + ' · ' + x.m + ' · ' + rs(x.val) + ' · venda ' + x.v))); }
          if (d.soMaq.length && !d.soUse.length) w.append(el('div', '', '💡 Pode ser: venda não registrada no USE, recebimento de carnê/crediário no cartão ou Pix.'));
          else if (d.soUse.length && !d.soMaq.length) w.append(el('div', '', '💡 Pode ser: Pix caiu direto em outra conta (fora da InfinitePay), cartão passado em outra maquininha, ou o relatório da InfinitePay ainda não tem esse dia.'));
          td.append(w); const t2 = el('tr', 'det-dia'); t2.append(td); tr.after(t2); }); });
      dd.append(tbd); out.append(dd); }
    const tx = el('div', 'card'), tb = el('table', 'fin-t'), hd = el('tr'); ['Meio', 'Qtd', 'Vendido', 'Taxa', '%'].forEach((x) => hd.append(el('th', '', x))); tb.append(hd); r.porMeio.forEach((m) => { const tr = el('tr'); [m.k, m.n, finR(m.bruto), finR(m.taxa), String(m.pct).replace('.', ',') + '%'].forEach((v) => tr.append(el('td', '', String(v)))); tb.append(tr); }); tx.append(el('b', '', '💳 Taxa real por meio de pagamento'), tb); out.append(tx);
    const lista = (tit, l, f) => { if (!l.length) return; const d = el('details', 'card'); d.append(el('summary', '', tit + ' (' + l.length + ')')); l.forEach((x) => { const it = el('div', 'fin-it'); it.append(el('span', '', f(x)), el('b', '', rs(x.val != null ? x.val : x.bruto))); d.append(it); }); out.append(d); };
    lista('🧾 Só no USE', r.soUse, (u) => isoBR(u.d).slice(0, 5) + ' ' + u.h + ' · ' + u.m + ' · venda ' + u.v); lista('💳 Só na maquininha', r.soMaq, (x) => isoBR(x.data).slice(0, 5) + ' ' + x.hora + ' · ' + x.meio + (x.parc && x.parc !== 'À Vista' ? ' ' + x.parc + 'x' : '') + ' · ' + x.origem);
  }, (e) => out.replaceChildren(el('div', 'aviso-meta', '⚠️ ' + ((e && e.message) || e))));
}
// --- prêmios (ADM) ---
let PRE = null;
const PERIODO_TXT = { MES: 'Todo mês', UNICO: 'Uma vez só' }, PUB_TXT = { VENDEDORA: 'Consultoras', GERENTE: 'Gerentes', TODOS: 'Todas' };
function desenharPremiosAdm(r) {
  PRE = r; const g = $('g-pre'); g.replaceChildren();
  const top = el('div', 'card'); top.style.marginTop = '12px'; top.append(el('b', '', '🎁 Prêmios para a equipe'), el('div', 'sub', 'Você cria a regra; o app acompanha o progresso de cada uma e avisa quando alguém desbloqueia.'));
  const nv = el('button', 'btn pri big', '+ Novo prêmio'); nv.style.marginTop = '10px'; nv.addEventListener('click', () => editarPremio(null)); top.append(nv); g.append(top);
  const pend = r.ganhos.filter((x) => x.status !== 'ENTREGUE');
  if (pend.length) {
    g.append(el('h2', '', '📦 Para entregar (' + pend.length + ')'));
    pend.forEach((x) => { const p = r.premios.find((y) => y.id === x.premio) || {}; const d = el('div', 'pre-it ok'), tx = el('div', 'tx');
      tx.append(el('b', '', primeiroNome(x.nome) + ' · ' + x.loja), el('div', 'sub', (p.emoji || '🎁') + ' ' + (p.titulo || x.titulo) + (x.ref ? ' · ' + x.ref.slice(5, 7) + '/' + x.ref.slice(0, 4) : '') + ' · desde ' + String(x.quando).slice(0, 5)));
      const b = el('button', 'btn sm pri', '✅ Entregue'); b.addEventListener('click', () => { b.disabled = true; rodar('entregarPremio', [S.token, x.premio, x.usuario, x.ref], (y) => { toast('Marcado como entregue 🎁'); desenharPremiosAdm(y); }, () => { b.disabled = false; }); });
      d.append(el('div', 'em', p.emoji || '🎁'), tx, b); g.append(d); });
  }
  g.append(el('h2', '', 'Prêmios cadastrados'));
  if (!r.premios.length) g.append(el('div', 'vazio', 'Nenhum prêmio ainda. Que tal um 🎬 Vale cinema para quem bater 100% da meta?'));
  r.premios.forEach((p) => { const d = el('div', 'pre-it' + (p.ativo ? '' : ' lock')), tx = el('div', 'tx');
    tx.append(el('b', '', p.titulo + (p.ativo ? '' : ' (pausado)')), el('div', 'sub', p.regraTxt + ' · ' + PERIODO_TXT[p.periodo] + ' · ' + PUB_TXT[p.publico] + ' · ' + (p.lojas === 'TODAS' ? 'todas as lojas' : p.lojas) + (p.validade ? ' · até ' + isoBR(p.validade) : '')), el('div', 'pre-st', p.ganhos ? p.ganhos + (p.ganhos === 1 ? ' desbloqueio' : ' desbloqueios') : 'ninguém desbloqueou ainda'));
    const b = el('button', 'btn sm', 'Editar'); b.addEventListener('click', () => editarPremio(p)); d.append(el('div', 'em', p.emoji), tx, b); g.append(d); });
  const h = r.ganhos.filter((x) => x.status === 'ENTREGUE').slice(0, 10);
  if (h.length) { g.append(el('h2', '', 'Já entregues')); h.forEach((x) => g.append(el('div', 'sub', '✅ ' + primeiroNome(x.nome) + ' (' + x.loja + ') · ' + x.titulo + ' · ' + String(x.entregue).slice(0, 5)))); }
}
function editarPremio(p) {
  p = p || { emoji: '🎁', regra: 'meta', valor: '100', periodo: 'MES', publico: 'VENDEDORA', lojas: 'TODAS', ativo: true };
  $('sh-t').textContent = p.id ? 'Editar prêmio' : 'Novo prêmio'; $('sh-s').textContent = 'Ex.: 🎬 Vale cinema para quem bater 100% da meta no mês.';
  const o = $('sh-o'); o.replaceChildren(); const campo = (t, i) => { const w = el('div'); w.style.marginBottom = '8px'; w.append(el('div', 'sub', t), i); return w; };
  const ems = el('div', 'moods'); let em = p.emoji; ['🎁', '🎬', '💇', '💅', '🍕', '🍧', '☕', '💆', '🛍️', '💵', '🎟️', '🌹'].forEach((e) => { const b = el('button'); b.append(el('i', '', e)); if (e === em) b.classList.add('on'); b.addEventListener('click', () => { em = e; ems.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); }); ems.append(b); });
  ems.style.gridTemplateColumns = 'repeat(6,1fr)';
  const ti = el('input'); ti.placeholder = 'Ex.: Vale cinema'; ti.maxLength = 50; ti.value = p.titulo || '';
  const de = el('input'); de.placeholder = 'Detalhe (opcional): ex.: 2 ingressos + pipoca'; de.maxLength = 140; de.value = p.descricao || '';
  const rg = el('select'); Object.keys(PRE.regras).forEach((k) => rg.append(new Option(PRE.regras[k], k))); rg.value = p.regra;
  const vl = el('input'); vl.inputMode = 'numeric'; vl.value = p.regra === 'medalha' ? '' : (p.valor || '');
  const md = el('select'); PRE.medalhas.forEach((m) => md.append(new Option(m.nome + (m.gerente ? ' (gerente)' : ''), m.k))); if (p.regra === 'medalha') md.value = p.valor;
  const wVl = campo('', vl), wMd = campo('Qual medalha', md);
  const atu = () => { const r = rg.value; wVl.classList.toggle('hide', !(r === 'meta' || r === 'medalhas')); wMd.classList.toggle('hide', r !== 'medalha'); wVl.firstChild.textContent = r === 'meta' ? '% da meta (ex.: 100, 110, 120)' : 'Quantas medalhas'; if (r === 'meta' && !vl.value) vl.value = '100'; };
  rg.addEventListener('change', () => { vl.value = ''; atu(); }); atu();
  const pe = el('select'); Object.keys(PERIODO_TXT).forEach((k) => pe.append(new Option(PERIODO_TXT[k] + (k === 'MES' ? ' (renova a cada mês)' : ''), k))); pe.value = p.periodo;
  const pu = el('select'); Object.keys(PUB_TXT).forEach((k) => pu.append(new Option(PUB_TXT[k], k))); pu.value = p.publico;
  const lj = el('div'); lj.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px 12px'; const sel = p.lojas === 'TODAS' ? PRE.lojas : String(p.lojas).split(',').map((x) => x.trim());
  PRE.lojas.forEach((l) => { const w = el('label'); w.style.cssText = 'display:flex;gap:4px;align-items:center'; const c = el('input'); c.type = 'checkbox'; c.style.width = 'auto'; c.value = l; c.checked = sel.indexOf(l) >= 0; w.append(c, document.createTextNode(l)); lj.append(w); });
  const va = el('input'); va.type = 'date'; va.value = p.validade || '';
  const at = el('label'); at.style.cssText = 'display:flex;gap:8px;align-items:center;margin:6px 0'; const ac = el('input'); ac.type = 'checkbox'; ac.style.width = 'auto'; ac.checked = p.ativo !== false; at.append(ac, document.createTextNode('Prêmio ativo (desmarque para pausar)'));
  const ok = el('button', 'btn pri big', 'Salvar prêmio');
  ok.addEventListener('click', () => { const lojas = [...lj.querySelectorAll('input:checked')].map((c) => c.value); if (!lojas.length) { toast('Marque pelo menos uma loja.'); return; } ok.disabled = true;
    rodar('salvarPremio', [S.token, { id: p.id || '', titulo: ti.value, emoji: em, descricao: de.value, regra: rg.value, valor: rg.value === 'medalha' ? md.value : vl.value, periodo: pe.value, publico: pu.value, lojas: lojas, validade: va.value, ativo: ac.checked }], (r) => { fechar(); toast('Prêmio salvo 🎁 A equipe já vê no app.'); desenharPremiosAdm(r); }, () => { ok.disabled = false; }); });
  const c = el('button', 'btn big', 'Cancelar'); c.addEventListener('click', fechar);
  o.append(campo('Ícone', ems), campo('Nome do prêmio', ti), campo('Detalhe', de), campo('Regra', rg), wVl, wMd, campo('Vale', pe), campo('Para quem', pu), campo('Lojas', lj), campo('Válido até (opcional)', va), at, ok, c);
  $('sheet').classList.remove('hide');
}
// --- equipe: cadastro e senhas ---
let EQ = null;
const cargoTxt = (c) => ({ VENDEDORA: 'Consultora', GERENTE: 'Gerente', ADMIN: 'Administração', ESTOQUISTA: 'Estoquista', AUXILIAR: 'Auxiliar de vendas (só fila)' })[c] || c;
const linkApp = () => (HOSPEDADO ? location.origin + location.pathname : URL_APP || '');
function desenharEquipe(r) {
  EQ = r; const g = $('g-eq'); g.replaceChildren();
  g.append(el('div', 'sub', 'Quem entra no app. A senha provisória aparece uma vez: passe para a pessoa. No primeiro acesso ela cria a própria senha.'));
  g.firstChild.style.marginTop = '12px';
  const nv = el('button', 'btn pri', '+ Nova pessoa'); nv.style.marginTop = '10px'; nv.addEventListener('click', () => editarPessoa(null)); g.append(nv);
  // notificações: quem ainda não ativou
  const at = r.pessoas.filter((p) => p.ativo && !p.eu), sem = at.filter((p) => !p.push);
  if (at.length) {
    const nc = el('div', 'card'); nc.style.marginTop = '12px';
    nc.append(el('b', '', '🔔 Notificações ativas: ' + (at.length - sem.length) + ' de ' + at.length));
    if (!sem.length) nc.append(el('div', 'sub', 'Todas da equipe recebem os avisos no celular. 🎉'));
    else {
      const nunca = sem.filter((p) => !p.entrou), entrou = sem.filter((p) => p.entrou);
      if (entrou.length) nc.append(el('div', 'sub', 'Já entraram no app, mas sem notificação: ' + entrou.map((p) => primeiroNome(p.nome)).join(', ')));
      if (nunca.length) nc.append(el('div', 'sub', 'Ainda não entraram no app novo: ' + nunca.map((p) => primeiroNome(p.nome)).join(', ')));
      [...nc.querySelectorAll('.sub')].forEach((x) => { x.style.marginTop = '4px'; });
      const lb = el('button', 'btn pri sm', '📣 Enviar lembrete para ' + (sem.length === 1 ? primeiroNome(sem[0].nome) : 'as ' + sem.length)); lb.style.marginTop = '8px';
      lb.addEventListener('click', () => { lb.disabled = true; rodar('lembrarNotificacoes', [S.token, $('g-loja').value], (x) => { lb.textContent = '✓ Lembrete enviado para ' + x.enviados; toast('Lembrete enviado 🔔'); }, () => { lb.disabled = false; }); });
      nc.append(lb, el('div', 'sub', 'O lembrete aparece no 🔔 do app. Quem ainda não entrou no app novo só vê ao entrar — mande o link pelo WhatsApp também.'));
      nc.lastChild.style.marginTop = '6px';
    }
    g.append(nc);
  }
  if (S.cargo === 'ADMIN') { const cu = el('div'); cu.id = 'cu-box'; g.append(cu); carregarCodUse(); }
  const b = el('div'); b.style.marginTop = '10px'; g.append(b);
  if (!r.pessoas.length) b.append(el('div', 'vazio', 'Ninguém cadastrado nesta loja.'));
  r.pessoas.forEach((p) => {
    const d = el('div', 'pess eq' + (p.ativo ? '' : ' inativa')), x = el('div');
    x.append(el('b', '', p.nome), el('span', '', p.usuario + ' · ' + cargoTxt(p.cargo) + ' · ' + (p.loja === 'TODAS' ? 'todas as lojas' : p.loja || 'sem loja') + (p.ativo ? '' : ' · inativa') + (p.trocar ? ' · senha provisória' : '') + (p.ativo && !p.eu ? (p.push ? ' · 🔔 ' + p.push : ' · 🔕 sem notificação') : '')));
    const ops = el('div', 'ops');
    if (p.pode) {
      const e1 = el('button', 'btn sm', 'Editar'); e1.addEventListener('click', () => editarPessoa(p));
      const e2 = el('button', 'btn sm', 'Nova senha'); e2.addEventListener('click', () => escolher('Gerar nova senha para ' + primeiroNome(p.nome) + '?', 'A senha atual deixa de funcionar. Ela cria a própria senha no próximo acesso.', [['Gerar senha provisória', 'pri', () => { fechar(); rodar('redefinirSenha', [S.token, p.usuario], (x2) => { mostrarSenha(x2); rodar('equipe', [S.token, $('g-loja').value], desenharEquipe); }); }]]));
      ops.append(e1, e2);
    } else if (p.eu) ops.append(el('span', '', 'você'));
    d.append(x, ops); b.append(d);
  });
}
function editarPessoa(p) {
  const novo = !p; p = p || { usuario: '', nome: '', loja: $('g-loja').value, cargo: 'VENDEDORA', ativo: true };
  $('sh-t').textContent = novo ? 'Nova pessoa' : 'Editar ' + primeiroNome(p.nome);
  $('sh-s').textContent = novo ? 'Ela entra com o usuário abaixo e uma senha provisória que aparece depois de salvar.' : 'O usuário não muda. Para tirar o acesso, marque como inativa.';
  const o = $('sh-o'); o.replaceChildren();
  const campo = (t, inp) => { const w = el('div'); w.style.marginBottom = '8px'; w.append(el('div', 'sub', t), inp); return w; };
  const nm = el('input'); nm.value = p.nome; nm.maxLength = 60; nm.placeholder = 'Ex.: Maria Souza';
  const us = el('input'); us.value = p.usuario; us.maxLength = 20; us.autocapitalize = 'none'; us.placeholder = 'Ex.: maria'; if (!novo) us.disabled = true;
  if (novo) { nm.addEventListener('input', () => { if (!us.dataset.mexeu) us.value = primeiroNome(nm.value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, ''); }); us.addEventListener('input', () => { us.dataset.mexeu = '1'; }); }
  const lj = el('select'); EQ.lojas.forEach((l) => lj.append(new Option(l === 'TODAS' ? 'Todas as lojas' : l, l))); lj.value = EQ.lojas.indexOf(p.loja) >= 0 ? p.loja : EQ.lojas[0];
  const cg = el('select'); (EQ.podeCargo ? ['VENDEDORA', 'AUXILIAR', 'ESTOQUISTA', 'GERENTE', 'ADMIN'] : ['VENDEDORA', 'AUXILIAR', 'ESTOQUISTA']).forEach((c) => cg.append(new Option(cargoTxt(c), c))); cg.value = p.cargo || 'VENDEDORA'; cg.disabled = !EQ.podeCargo && p.cargo !== 'VENDEDORA' && p.cargo !== 'ESTOQUISTA' && !novo;
  const at = el('select'); at.append(new Option('Ativa: pode entrar no app', '1'), new Option('Inativa: não entra mais', '0')); at.value = p.ativo ? '1' : '0';
  const ok = el('button', 'btn pri big', novo ? 'Cadastrar' : 'Salvar');
  ok.addEventListener('click', () => { ok.disabled = true; rodar('salvarPessoa', [S.token, { novo: novo, usuario: us.value.trim().toLowerCase(), nome: nm.value, loja: lj.value, cargo: cg.value, ativo: at.value === '1', filtro: $('g-loja').value }], (x) => { desenharEquipe(x); if (x.senha) mostrarSenha(x); else { fechar(); toast('Cadastro salvo ✅'); } }, () => { ok.disabled = false; }); });
  const c = el('button', 'btn big', 'Cancelar'); c.addEventListener('click', fechar);
  o.append(campo('Nome', nm), campo('Usuário para entrar', us), campo('Loja', lj), campo('Função', cg));
  if (!novo) o.append(campo('Acesso', at));
  o.append(ok, c); $('sheet').classList.remove('hide'); setTimeout(() => nm.focus(), 60);
}
function mostrarSenha(x) {
  $('sh-t').textContent = 'Acesso de ' + primeiroNome(x.nome); $('sh-s').textContent = 'Essa senha aparece só agora. No primeiro acesso ela cria a própria senha.';
  const o = $('sh-o'); o.replaceChildren();
  const b = el('div', 'senha-box'); b.append(el('div', '', 'Usuário'), el('b', '', x.usuario), el('div', '', 'Senha provisória'), el('b', '', x.senha)); o.append(b);
  const msg = 'Olá, ' + primeiroNome(x.nome) + '! Seu acesso ao app Amorata Equipe:\nUsuário: ' + x.usuario + '\nSenha provisória: ' + x.senha + (linkApp() ? '\nLink: ' + linkApp() : '') + '\nNo primeiro acesso você cria a sua senha.';
  const cp = el('button', 'btn pri big', 'Copiar mensagem para enviar'); cp.addEventListener('click', () => { try { navigator.clipboard.writeText(msg).then(() => toast('Mensagem copiada. Cole no WhatsApp dela.'), () => toast('Não deu para copiar. Anote os dados acima.')); } catch (e) { toast('Não deu para copiar. Anote os dados acima.'); } });
  const f = el('button', 'btn big', 'Pronto'); f.addEventListener('click', fechar);
  o.append(cp, f); $('sheet').classList.remove('hide');
}
// --- importação ---
let STV = null;
function desenharStatusVendas(r) {
  STV = r; const f = $('gi-falta'); f.replaceChildren();
  const adm = S && S.cargo === 'ADMIN', imp = (d) => { if (adm) { $('gt-data').value = d; $('gt-arq').click(); } };
  if (r.faltando.length && !adm) { f.append(el('div', 'aviso-meta', '⏳ Aguardando a administração importar: ' + r.faltando.slice(-7).map(isoBR).map((x) => x.slice(0, 5)).join(', '))); }
  else if (r.faltando.length) {
    const c = el('div', 'aviso-meta'); c.append(el('b', '', '⚠️ Dias sem vendas importadas: ' + r.faltando.length), el('div', 'sub', 'Importe o relatório de cada dia. Se a loja não abriu, marque como "sem vendas".'));
    const box = el('div'); r.faltando.slice(-31).forEach((d) => { const ch = el('span', 'chip-dia', isoBR(d)); const b1 = el('button', '', 'importar'); b1.addEventListener('click', () => imp(d)); const b2 = el('button', '', 'sem vendas'); b2.addEventListener('click', () => escolher('Marcar ' + isoBR(d) + ' sem vendas?', 'Use só se a loja não vendeu nada neste dia.', [['Marcar sem vendas', '', () => { fechar(); rodar('marcarSemVendas', [S.token, $('g-loja').value, d], (r) => { desenharStatusVendas(r); carregarPendencias(); }); }]])); ch.append(b1, b2); box.append(ch); });
    c.append(box); f.append(c);
  } else if (!(r.parciais || []).length) f.append(el('div', 'motiva', '✅ Todos os dias até ontem estão importados.'));
  if ((r.parciais || []).length && adm) {
    const c = el('div', 'aviso-meta'); c.append(el('b', '', '⏳ Dias importados antes de acabar: ' + r.parciais.length), el('div', 'sub', 'O relatório foi gerado com a loja ainda aberta, então pode faltar venda. Importe de novo o dia completo — o app junta com o que já está lá.'));
    const box = el('div'); r.parciais.forEach((x) => { const ch = el('span', 'chip-dia', isoBR(x.data) + ' · ' + String(x.quando || '').slice(11, 16)); const b1 = el('button', '', 'importar de novo'); b1.addEventListener('click', () => imp(x.data)); ch.append(b1); box.append(ch); });
    c.append(box); f.append(c);
  }
  const tb = $('gi-ult'); tb.replaceChildren();
  r.ultimos.forEach((x) => { const tr = el('tr'); [isoBR(x.data) + (x.parcial ? ' ⏳' : ''), rs(x.total), rs(x.online), String(x.linhas), (x.por || '') + ' ' + String(x.quando || '').slice(0, 16)].forEach((v, i) => tr.append(el('td', i && i < 4 ? 'n' : '', v))); tb.append(tr); });
}
function lerPedidosPA(file) {
  $('gi-prev').textContent = 'Lendo o arquivo…'; $('gi-ok').classList.add('hide'); GI = null;
  const go = () => {
    const fr = new FileReader();
    fr.onload = () => {
      try {
        const wb = XLSX.read(new Uint8Array(fr.result), { type: 'array', cellDates: false });
        const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: true, defval: '' });
        // data do relatório (período do arquivo)
        const datas = [];
        rows.slice(0, 15).forEach((r) => r.forEach((v) => { String(v).replace(/(\d{2})\/(\d{2})\/(\d{4})/g, (m, d, mm, y) => { datas.push(y + '-' + mm + '-' + d); return m; }); }));
        let aviso = '';
        if (datas.length) { const u = Array.from(new Set(datas)); if (u.length === 1 || (u.length === 2 && datas.length >= 2 && u[0] === u[1])) $('gi-data').value = u[0]; else { const de = datas[0], ate = datas[1]; if (de === ate) $('gi-data').value = de; else aviso = '⚠️ O arquivo parece ter mais de um dia (' + isoBR(de) + ' a ' + isoBR(ate) + '). Exporte o relatório de um dia só.'; } }
        // cabeçalho
        let hi = -1, m = null;
        for (let i = 0; i < Math.min(rows.length, 40) && hi < 0; i++) {
          const hs = rows[i].map(nrmH); const f = (re, no) => hs.findIndex((h) => h && re.test(h) && !(no && no.test(h)));
          const vend = f(/vendedor|funcionario|nome/);
          if (vend < 0) continue;
          let valor = f(/total.*venda|venda.*total|valor total|^total$/, /%|percent/); if (valor < 0) valor = f(/valor|^vendas? \(r\$\)/, /%|percent|medio/);
          const qtd = f(/^vendas$|qtd.*venda|quant.*venda|^pedidos$|n.*vendas/, /%|percent|total|valor|item/);
          const itens = f(/^itens$|^pecas$|qtd.*ite|quant.*ite|^itens vendidos/, /%|percent|\//);
          const bonus = f(/bonus/);
          if (valor >= 0) { hi = i; m = { vend: vend, valor: valor, qtd: qtd, itens: itens, bonus: bonus, loja: f(/^loja/), cod: f(/^cod|^vendedor$/) }; }
        }
        if (hi < 0) throw new Error('Não reconheci o relatório. Confira se é o "Análise de Vendedor – Pedidos/PA" exportado em XLS.');
        const linhas = [];
        rows.slice(hi + 1).forEach((r) => {
          let nome = String(r[m.vend] || '').trim(); if (!nome || /^total/i.test(nrmH(nome))) return;
          let cod = (nome.match(/^(\d+-\d+)\s+/) || [])[1];
          if (!cod && m.loja >= 0 && m.cod >= 0 && m.cod !== m.vend) { const lj = String(r[m.loja]).match(/\d+/), cv = String(r[m.cod]).match(/\d+/); if (lj && cv) { cod = lj[0] + '-' + cv[0]; } }
          if (!cod) return;
          nome = nome.replace(/^\d+-\d+\s+/, '');
          linhas.push([cod, nome, numBR(r[m.valor]), m.bonus >= 0 ? numBR(r[m.bonus]) : 0, m.qtd >= 0 ? numBR(r[m.qtd]) : 0, m.itens >= 0 ? numBR(r[m.itens]) : 0]);
        });
        if (!linhas.length) throw new Error('Não encontrei vendedores no arquivo.');
        const nLoja = { 'Cerâmica': '1', 'Via Verde': '2', 'Cruzeiro do Sul': '3', 'Via Norte': '4', 'Sumaúma': '5' }[$('g-loja').value];
        const minhas = linhas.filter((l) => l[0].split('-')[0] === nLoja), outras = linhas.length - minhas.length;
        GI = { linhas: linhas, nome: file.name };
        const p = $('gi-prev'); p.replaceChildren();
        if (aviso) p.append(el('div', 'aviso-meta', aviso));
        if (!minhas.length) { p.append(el('div', 'aviso-meta', '⚠️ Nenhum vendedor da ' + $('g-loja').value + ' neste arquivo. Confira a loja escolhida acima.')); return; }
        const tot = minhas.reduce((s, l) => s + l[2], 0), on = minhas.filter((l) => /\sON(-?LINE)?$/i.test(l[1])).reduce((s, l) => s + l[2], 0);
        p.append(el('div', 'motiva', 'Dia ' + isoBR($('gi-data').value) + ' · ' + $('g-loja').value + ': total ' + rs(tot) + ' (online ' + rs(on) + '). Confira com o total do USE antes de confirmar.'));
        const dSel = $('gi-data').value, ja = STV && STV.loja === $('g-loja').value ? (STV.ultimos || []).find((x) => x.data === dSel && x.linhas && !/sem vendas/.test(x.arquivo || '')) : null;
        if (ja) p.append(el('div', 'aviso-meta', '🔄 O dia ' + isoBR(dSel) + ' já tem importação' + (ja.por ? ' de ' + ja.por : '') + (ja.quando ? ' às ' + String(ja.quando).slice(11, 16) : '') + ' (total ' + rs(ja.total) + '). O app vai juntar os dois arquivos sem somar em dobro: de cada vendedora fica o valor do relatório mais completo (o maior).'));
        if (dSel === new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10)) p.append(el('div', 'aviso-meta', '🕐 O dia de hoje ainda não terminou: o relatório fica parcial. Pode importar agora — amanhã o app vai lembrar de importar o dia completo, e junta os dois.'));
        $('gi-ok').textContent = ja ? 'Atualizar as vendas de ' + isoBR(dSel).slice(0, 5) : 'Confirmar importação';
        const t = el('table'); const tb = el('tbody'); minhas.forEach((l) => { const tr = el('tr'); [l[1], rs(l[2]), String(l[4]), String(l[5])].forEach((v, i) => tr.append(el('td', i ? 'n' : '', v))); tb.append(tr); });
        const th = el('thead'); const trh = el('tr'); ['Vendedor', 'Valor', 'Vendas', 'Itens'].forEach((x, i) => trh.append(el('th', i ? 'n' : '', x))); th.append(trh); t.append(th, tb); const w = el('div', 'tbl-x'); w.append(t); p.append(w);
        if (outras) p.append(el('div', 'sub', outras + ' linha(s) de outra loja serão ignoradas.'));
        $('gi-ok').classList.remove('hide');
      } catch (e) { $('gi-prev').textContent = e.message; }
    };
    fr.readAsArrayBuffer(file);
  };
  if (window.XLSX) go(); else { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'; s.onload = go; s.onerror = () => { $('gi-prev').textContent = 'Não consegui carregar o leitor de Excel. Verifique a internet.'; }; document.head.append(s); }
}
$('gi-arq').addEventListener('change', (e) => { if (e.target.files[0]) lerPedidosPA(e.target.files[0]); });
// ---------- ADMIN: um arquivo com todas as lojas ----------
const COD_LOJA = { '1': 'Cerâmica', '2': 'Via Verde', '3': 'Cruzeiro do Sul', '4': 'Via Norte', '5': 'Sumaúma' };
const TZ_LOJA = { 'Via Norte': 'America/Manaus', 'Sumaúma': 'America/Manaus' };
const fechaLoja = (lj, d) => { const wd = new Date(d + 'T12:00:00Z').getUTCDay(), shop = ['Via Verde', 'Via Norte', 'Sumaúma'].indexOf(lj) >= 0; if (shop) return wd === 0 ? '21:00' : '22:00'; if (lj === 'Cruzeiro do Sul') return wd === 6 ? '17:00' : '18:00'; if (lj === 'Cerâmica') return '17:30'; return wd === 0 ? '13:00' : '19:00'; };
// a loja ainda não fechou o dia d? (no fuso da loja)
function lojaAberta(lj, d) {
  try { const f = new Intl.DateTimeFormat('sv-SE', { timeZone: TZ_LOJA[lj] || 'America/Rio_Branco', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date()); const dia = f.slice(0, 10), hm = f.slice(11, 16); return dia < d || (dia === d && hm < fechaLoja(lj, d)); } catch (e) { return false; }
}
let GT = null;
function lerRelatorioUSE(rows) {
  const datas = []; rows.slice(0, 15).forEach((r) => r.forEach((v) => { String(v).replace(/(\d{2})\/(\d{2})\/(\d{4})/g, (m, d, mm, y) => { datas.push(y + '-' + mm + '-' + d); return m; }); }));
  let hi = -1, m = null;
  for (let i = 0; i < Math.min(rows.length, 40) && hi < 0; i++) {
    const hs = rows[i].map(nrmH); const f = (re, no) => hs.findIndex((h) => h && re.test(h) && !(no && no.test(h)));
    const vend = f(/vendedor|funcionario|nome/); if (vend < 0) continue;
    let valor = f(/total.*venda|venda.*total|valor total|^total$/, /%|percent/); if (valor < 0) valor = f(/valor|^vendas? \(r\$\)/, /%|percent|medio/);
    const qtd = f(/^vendas$|qtd.*venda|quant.*venda|^pedidos$|n.*vendas/, /%|percent|total|valor|item/), itens = f(/^itens$|^pecas$|qtd.*ite|quant.*ite|^itens vendidos/, /%|percent|\//), bonus = f(/bonus/);
    if (valor >= 0) { hi = i; m = { vend: vend, valor: valor, qtd: qtd, itens: itens, bonus: bonus, loja: f(/^loja/), cod: f(/^cod|^vendedor$/) }; }
  }
  if (hi < 0) throw new Error('Não reconheci o relatório. Confira se é o "Análise de Vendedor – Pedidos/PA".');
  const linhas = [];
  rows.slice(hi + 1).forEach((r) => {
    let nome = String(r[m.vend] || '').trim(); if (!nome || /^total/i.test(nrmH(nome))) return;
    let cod = (nome.match(/^(\d+-\d+)\s+/) || [])[1];
    if (!cod && m.loja >= 0 && m.cod >= 0 && m.cod !== m.vend) { const lj = String(r[m.loja]).match(/\d+/), cv = String(r[m.cod]).match(/\d+/); if (lj && cv) cod = lj[0] + '-' + cv[0]; }
    if (!cod) return; nome = nome.replace(/^\d+-\d+\s+/, '');
    linhas.push([cod, nome, numBR(r[m.valor]), m.bonus >= 0 ? numBR(r[m.bonus]) : 0, m.qtd >= 0 ? numBR(r[m.qtd]) : 0, m.itens >= 0 ? numBR(r[m.itens]) : 0]);
  });
  return { linhas: linhas, datas: datas };
}
function lerTodasLojas(file) {
  const p = $('gt-prev'); p.textContent = 'Lendo o arquivo…'; $('gt-ok').classList.add('hide'); GT = null;
  const go = () => { const fr = new FileReader(); fr.onload = () => {
    try {
      const wb = XLSX.read(new Uint8Array(fr.result), { type: 'array', cellDates: false });
      const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: true, defval: '' });
      const r = lerRelatorioUSE(rows); let aviso = '';
      if (r.datas.length) { const u = Array.from(new Set(r.datas)); if (u.length === 1) $('gt-data').value = u[0]; else if (r.datas[0] === r.datas[1]) $('gt-data').value = r.datas[0]; else aviso = '⚠️ O arquivo parece ter mais de um dia (' + isoBR(r.datas[0]) + ' a ' + isoBR(r.datas[1]) + '). Exporte UM dia só.'; }
      if (!r.linhas.length) throw new Error('Não encontrei vendedores no arquivo.');
      const por = {}, sem = []; r.linhas.forEach((l) => { const n = l[0].split('-')[0], lj = COD_LOJA[n]; if (!lj) { sem.push(l[1]); return; } (por[lj] = por[lj] || []).push(l); });
      GT = { linhas: r.linhas, nome: file.name, por: por };
      p.replaceChildren(); if (aviso) p.append(el('div', 'aviso-meta', aviso));
      const t = el('table'), tb = el('tbody'), th = el('thead'), trh = el('tr'); ['Loja', 'Total', 'Online', 'Vendedoras', 'Obs.'].forEach((x, i) => trh.append(el('th', i ? 'n' : '', x))); th.append(trh);
      let tg = 0; Object.keys(COD_LOJA).forEach((n) => { const lj = COD_LOJA[n], ls = por[lj] || []; const tot = ls.reduce((a, l) => a + l[2], 0), on = ls.filter((l) => /\sON(-?LINE)?$/i.test(l[1])).reduce((a, l) => a + l[2], 0); tg += tot; const tr = el('tr'); [lj, ls.length ? rs(tot) : '—', ls.length ? rs(on) : '—', ls.length ? String(ls.filter((l) => !/\sON(-?LINE)?$/i.test(l[1])).length) : 'sem vendas no arquivo', ls.length && lojaAberta(lj, $('gt-data').value) ? '⏳ parcial · aberta até ' + fechaLoja(lj, $('gt-data').value) : ''].forEach((v, i) => tr.append(el('td', i ? 'n' : '', v))); tb.append(tr); });
      const trt = el('tr'); [el('b', '', 'Total'), el('b', '', rs(tg)), '', '', ''].forEach((v, i) => { const td = el('td', i ? 'n' : ''); td.append(v); trt.append(td); }); tb.append(trt);
      t.append(th, tb); const w = el('div', 'tbl-x'); w.append(t);
      p.append(el('div', 'motiva', 'Dia ' + isoBR($('gt-data').value) + ' · confira os totais com o USE antes de importar.'), w);
      const abertas = Object.keys(por).filter((lj) => lojaAberta(lj, $('gt-data').value));
      if (abertas.length) p.append(el('div', 'aviso-meta', '⏳ ' + abertas.join(', ') + (abertas.length > 1 ? ' ainda estão abertas' : ' ainda está aberta') + ': fica marcado como PARCIAL. Depois do fechamento importe o dia de novo — o app junta e completa.'));
      if (sem.length) p.append(el('div', 'sub', sem.length + ' linha(s) sem loja reconhecida serão ignoradas: ' + sem.slice(0, 3).join(', ')));
      const n = Object.keys(por).length; $('gt-ok').textContent = 'Importar nas ' + n + ' loja' + (n > 1 ? 's' : ''); $('gt-ok').classList.toggle('hide', !n || !!aviso);
    } catch (e) { p.textContent = e.message; }
  }; fr.readAsArrayBuffer(file); };
  if (window.XLSX) go(); else { const sc = document.createElement('script'); sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'; sc.onload = go; sc.onerror = () => { p.textContent = 'Não consegui carregar o leitor de planilhas. Verifique a internet.'; }; document.head.append(sc); }
}
function carregarDS() { if (!S || S.cargo !== 'ADMIN') return; $('ds-card').classList.remove('hide'); rodar('dsStatus', [S.token], desenharDS); }
function desenharDS(r) { $('ds-auto').textContent = (r.auto ? '🟢 Sincronização automática ligada' : '⚪ Sincronização automática desligada — toque em Buscar vendas agora para ligar') + (r.ultimaSync ? ' · vendas: ' + r.ultimaSync : '') + (r.ultimoEstoque ? ' · estoque (a cada 10 min): ' + r.ultimoEstoque : ''); $('ds-off').classList.toggle('hide', !r.auto); $('ds-sit').textContent = r.temChave ? '· ' + (r.chaves > 1 ? r.chaves + ' chaves ' : 'chave ') + r.fimChave + (r.lojasApi && r.lojasApi.length ? ' · lojas: ' + r.lojasApi.join(', ') : '') + (r.ultimoTeste ? ' · último teste ' + r.ultimoTeste : '') : '· aguardando a chave'; if (r.base && !$('ds-base').value) $('ds-base').value = r.base; }
$('ds-salvar').addEventListener('click', () => { rodar('dsSalvar', [S.token, $('ds-base').value, $('ds-key').value], (r) => { $('ds-key').value = ''; desenharDS(r); toast('Configuração salva 🔌'); }); });
$('ds-sync').addEventListener('click', () => { $('ds-res').textContent = 'Buscando vendas na API…'; rodar('dsSincronizarAgora', [S.token], (r) => { desenharDS(r); $('ds-res').replaceChildren(el('div', 'motiva', '✅ ' + (r.log || 'nada a importar').split('\n').join(' · '))); toast('Vendas atualizadas pela API 🔌'); try { carregarGestao(); } catch (e) {} }, (e) => { $('ds-res').replaceChildren(el('div', 'aviso-meta', '⚠️ ' + ((e && e.message) || 'erro'))); }); });
$('ds-off').addEventListener('click', () => rodar('dsDesligar', [S.token], (r) => { desenharDS(r); toast('Sincronização automática pausada'); }));
$('ds-testar').addEventListener('click', () => { $('ds-res').textContent = 'Testando…'; rodar('dsTestar', [S.token], (r) => { const b = $('ds-res'); b.replaceChildren(el('div', r.ok ? 'motiva' : 'aviso-meta', r.msg)); if (r.amostra) { const pre = el('div', 'sub', 'Resposta: ' + r.amostra); pre.style.wordBreak = 'break-all'; b.append(pre); } carregarDS(); }, () => { $('ds-res').textContent = ''; }); });
$('fc-loja').addEventListener('click', () => fechamento($('g-loja').value, $('fc-data').value));
$('fc-rede').addEventListener('click', () => fechamento('TODAS', $('fc-data').value));
$('rp-abrir').addEventListener('click', () => abrirReposicao()); $('pd-abrir').addEventListener('click', () => abrirDescontos());
$('en-abrir').addEventListener('click', () => abrirEntradas(''));
$('tab-est').addEventListener('click', () => { $('en-card').classList.toggle('hide', !(chefe() || S.cargo === 'ESTOQUISTA')); });
$('tab-est').addEventListener('click', () => { $('rp-card').classList.toggle('hide', !!S && (S.cargo === 'VENDEDORA' || S.cargo === 'AUXILIAR')); if (!chefe()) return; const box = $('rp-prog'); if (!box) { const d = el('div'); d.id = 'rp-prog'; $('rp-card').after(d); } const b2 = $('rp-prog'); b2.replaceChildren(); cardReposicao(b2); });
$('fc-obj').addEventListener('click', () => objetivoDia($('g-loja').value, ONTEM && ONTEM.loja === $('g-loja').value ? ONTEM : null));
// ---------- vínculo código do USE → pessoa (ADMIN) ----------
function carregarCodUse() { const lj = $('g-loja').value; if (!lj || lj === 'TODAS') return; rodar('codigosUSE', [S.token, lj], desenharCodUse); }
function desenharCodUse(r) {
  const box = $('cu-box'); if (!box) return; box.replaceChildren(); const c = el('div', 'card'); c.style.marginTop = '12px'; box.append(c);
  const pend = r.linhas.filter((x) => !x.confirmado);
  c.append(el('b', '', '🔗 Códigos do USE · ' + r.loja), el('div', 'sub', 'Liga cada código do USE (loja e online) à pessoa do app. Assim metas, conferência da fila, destaques e medalhas não dependem mais do nome. ' + (pend.length ? pend.length + ' código(s) sem vínculo.' : 'Todos vinculados ✅')));
  const opts = (sel) => { const s2 = el('select'); s2.append(new Option('— escolher —', '')); r.pessoas.forEach((p) => s2.append(new Option(p.nome + (p.ativo ? '' : ' (inativa)'), p.usuario))); s2.append(new Option('Não é ninguém do app (conta da loja, ex-funcionária…)', '-')); s2.value = sel || ''; s2.style.maxWidth = '100%'; return s2; };
  const muda = {}, t = el('div'); t.style.marginTop = '8px';
  r.linhas.forEach((x) => {
    const d = el('div', 'pess eq'), inf = el('div'); inf.append(el('b', '', x.cod + ' · ' + x.nome + (x.online ? ' (online)' : '')), el('span', '', 'vendeu ' + rs(x.total) + ' · último dia ' + isoBR(x.ult) + (x.confirmado ? ' · ✅ vinculado' : x.sugestao ? ' · 💡 sugestão' : ' · ⚠️ sem vínculo')));
    const s2 = opts(x.usuario || x.sugestao || ''); if (!x.confirmado && x.sugestao) muda[x.cod] = x.sugestao;
    s2.addEventListener('change', () => { muda[x.cod] = s2.value; ok.disabled = false; });
    const w = el('div'); w.style.cssText = 'width:100%;margin-top:6px'; w.append(s2); d.style.flexWrap = 'wrap'; d.append(inf, w); t.append(d);
  });
  const ok = el('button', 'btn pri', pend.length ? '💾 Salvar vínculos (confirma as sugestões)' : '💾 Salvar alterações'); ok.style.marginTop = '10px'; ok.disabled = !Object.keys(muda).length;
  ok.addEventListener('click', () => { const pares = Object.keys(muda).map((k) => [k, muda[k]]); if (!pares.length) return; ok.disabled = true; rodar('salvarCodigosUSE', [S.token, r.loja, pares], (x) => { toast('Vínculos salvos 🔗'); desenharCodUse(x); }, () => { ok.disabled = false; }); });
  if (!r.linhas.length) t.append(el('div', 'vazio', 'Ainda não há vendas importadas desta loja.'));
  c.append(t, ok);
}
// ---------- distribuição da meta no mês (peso de cada dia) ----------
function desenharDistrib(r) {
  const c = $('gd-card'); if (!c) return; c.replaceChildren(); const SEM = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  c.append(el('b', '', '📅 3. Como a meta se divide nos dias'), el('div', 'sub', 'O objetivo de cada dia segue o movimento da loja: dias que vendem mais (sábado, Black, Natal…) recebem uma parte maior da meta. Objetivo do dia = o que falta da meta × peso do dia ÷ soma dos pesos dos dias que faltam.'));
  const sw = el('div', 'sub'); sw.style.marginTop = '8px'; sw.textContent = 'Peso de cada dia da semana (pelas vendas dos últimos 4 meses): ' + r.semana.map((w, i) => SEM[i] + ' ' + String(w).replace('.', ',')).join(' · '); c.append(sw);
  const h = el('h2'); h.append(el('span', '', '⭐ Datas especiais'), el('span', '', '')); c.append(h);
  if (!r.especiais.length) c.append(el('div', 'sub', 'Nenhuma data especial neste mês.'));
  r.especiais.forEach((e) => { const d = el('div', 'pess eq'), x = el('div'); x.append(el('b', '', e.nome + ' · ' + String(e.mult).replace('.', ',') + 'x'), el('span', '', isoBR(e.de).slice(0, 5) + (e.ate !== e.de ? ' a ' + isoBR(e.ate).slice(0, 5) : '') + (e.loja === 'TODAS' ? ' · todas as lojas' : '') + (e.abre ? ' · abre no domingo' : '') + (e.por ? ' · ' + e.por : ''))); d.append(x);
    if (r.podeEditar) { const ops = el('div', 'ops'), ed = el('button', 'btn sm', 'Editar'), ap = el('button', 'btn sm', 'Apagar'); ed.addEventListener('click', () => formEspecial(r, e)); ap.addEventListener('click', async () => { if (await confirma_('Apagar "' + e.nome + '"?')) rodar('apagarDataEspecial', [S.token, r.loja, e.id, r.mes], desenharDistrib); }); ops.append(ed, ap); d.append(ops); } c.append(d); });
  if (r.podeEditar) { const nb = el('button', 'btn sm', '+ Data especial'); nb.style.marginTop = '8px'; nb.addEventListener('click', () => formEspecial(r, null)); c.append(nb); }
  // calendário do mês
  const h2 = el('h2'); h2.append(el('span', '', 'Objetivo de cada dia' + (r.meta ? ' · meta ' + rs(r.meta) : '')), el('span', '', '')); c.append(h2);
  const g = el('div'); g.style.cssText = 'display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;font-size:11px';
  SEM.forEach((n) => { const x = el('div', 'sub', n); x.style.textAlign = 'center'; g.append(x); });
  const ini = new Date(r.mes + '-01T12:00:00Z').getUTCDay(); for (let i = 0; i < ini; i++) g.append(el('div'));
  const mx = Math.max(...r.dias.map((x) => x.pct || 0), 0.0001);
  r.dias.forEach((x) => { const b = el('div'); b.style.cssText = 'border:1px solid var(--line);border-radius:8px;padding:4px;min-height:44px;background:' + (!x.aberto ? '#f3f1ec' : x.especial ? '#fbf1e2' : 'rgba(91,74,122,' + (0.06 + 0.3 * x.pct / mx).toFixed(2) + ')');
    b.append(el('div', '', x.d.slice(8, 10) + (x.especial ? ' ⭐' : ''))); b.append(el('div', '', !x.aberto ? 'fechada' : x.valor ? Math.round(x.valor).toLocaleString('pt-BR') : (x.pct * 100).toFixed(1).replace('.', ',') + '%')); b.lastChild.style.fontWeight = '700'; g.append(b); });
  c.append(g, el('div', 'nota', 'Valores pela meta inteira do mês (antes de vender). No dia a dia o app recalcula com o que já foi vendido: se a loja vender mais num dia, o objetivo dos próximos diminui.'));
}
function formEspecial(r, e) {
  const w = el('div'); const f = (lb, inp) => { const l = el('label', 'sub', lb); l.style.cssText = 'display:block;margin-top:8px'; l.append(inp); w.append(l); return inp; };
  const nm = f('Nome', el('input')); nm.value = e ? e.nome : 'Black Friday'; const de = f('De', el('input')); de.type = 'date'; de.value = e ? e.de : ''; const ate = f('Até', el('input')); ate.type = 'date'; ate.value = e ? e.ate : '';
  const mu = f('Multiplicador (quantas vezes um dia normal vende)', el('input')); mu.inputMode = 'decimal'; mu.value = e ? String(e.mult).replace('.', ',') : '2';
  const td = el('input'); td.type = 'checkbox'; td.checked = e ? e.loja === 'TODAS' : false; const lt = el('label', 'sub'); lt.style.cssText = 'display:flex;gap:6px;align-items:center;margin-top:8px'; lt.append(td, document.createTextNode('Vale para todas as lojas')); w.append(lt);
  const ab = el('input'); ab.type = 'checkbox'; ab.checked = e ? !!e.abre : false; const la = el('label', 'sub'); la.style.cssText = 'display:flex;gap:6px;align-items:center;margin-top:8px'; la.append(ab, document.createTextNode('Abre no domingo (Cerâmica e Cruzeiro do Sul, que normalmente fecham)')); w.append(la);
  abrirDet(e ? 'Editar data especial' : 'Nova data especial', (b) => { const ok = el('button', 'btn pri big', 'Salvar'); ok.style.marginTop = '12px'; ok.addEventListener('click', () => { rodar('salvarDataEspecial', [S.token, r.loja, { id: e ? e.id : '', nome: nm.value, de: de.value, ate: ate.value || de.value, mult: mu.value, todas: td.checked, abre: ab.checked }, r.mes], (x) => { const d = $('det'); if (d) d.querySelector('.dhead button').click(); desenharDistrib(x); toast('Data especial salva ⭐'); }); }); b.append(w, ok); });
}
// ---------- objetivo do dia em imagem (manhã) ----------
function verImagem(titulo, cv, nome, nota) {
  abrirDet(titulo, (b) => {
    const img = el('img'); img.src = cv.toDataURL('image/png'); img.style.cssText = 'width:100%;max-width:420px;display:block;margin:0 auto;border-radius:14px;box-shadow:0 6px 24px rgba(0,0,0,.15)';
    const bx = el('div'); bx.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin:14px 0';
    const env = el('button', 'btn pri big', '📤 Enviar no WhatsApp'), bai = el('button', 'btn', '⬇️ Baixar imagem');
    env.addEventListener('click', () => cv.toBlob((bl) => { const f = new File([bl], nome, { type: 'image/png' }); if (navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f] }).catch(() => {}); else { baixarCv(cv, nome); toast('Imagem baixada: envie pelo WhatsApp.'); } }, 'image/png'));
    bai.addEventListener('click', () => baixarCv(cv, nome)); bx.append(env, bai); b.append(bx, img); if (nota) b.append(el('div', 'nota', nota));
  });
}
function objetivoDia(loja, on) {
  if (!loja) { toast('Escolha a loja.'); return; } toast('Montando o objetivo do dia…');
  rodar('fechamentoDia', [S.token, loja, ''], (r) => {
    const o = r.lojas[0]; if (o.objetivo == null) { toast('A meta do mês desta loja ainda não foi cadastrada.'); return; }
    const d0 = new Date(r.data + 'T12:00:00Z'); d0.setUTCDate(d0.getUTCDate() - 1); const ont = d0.toISOString().slice(0, 10);
    const fim = (y) => { const cv = cardObjetivo(o, y && y.lojas[0] && y.lojas[0].temVendas ? y.lojas[0] : null, on && !on.semDados ? focoLoja(on).filter((x) => x[0] !== '🤝').slice(0, 3) : []); verImagem('Objetivo ' + isoBR(r.data).slice(0, 5), cv, 'Objetivo ' + loja + ' ' + isoBR(r.data).slice(0, 5).replace('/', '-') + '.png', 'Toque em "Enviar no WhatsApp" e escolha o grupo da loja.'); };
    google.script.run.withSuccessHandler(fim).withFailureHandler(() => fim(null)).fechamentoDia(S.token, loja, ont);
  });
}
function cardObjetivo(o, y, foco) {
  const pes = o.metasHoje || [], n2 = (x) => x.toFixed(2).replace('.', ',');
  // indicadores para melhorar: compara ontem com a média do mês; o alvo de hoje é a média do mês (se ontem ficou abaixo) ou superar ontem
  const ind = [];
  if (y) {
    const add = (nome, ont, mes, fmt, alvoFmt) => { if (ont == null && mes == null) return; const ruim = ont != null && mes != null && ont < mes, alvo = ruim ? mes : Math.max(ont || 0, mes || 0); ind.push({ nome: nome, ont: ont != null ? fmt(ont) : '—', mes: mes != null ? fmt(mes) : '—', alvo: alvoFmt(alvo), ruim: ruim }); };
    add('Ticket médio', y.tkm, y.tkmMes, rs, (v) => 'acima de ' + rs(Math.ceil(v / 10) * 10));
    add('Peças por venda', y.pa, y.paMes, n2, (v) => 'acima de ' + n2(Math.ceil(v * 10) / 10));
    if (y.fila) add('Conversão', y.fila.conv, y.convMes, fcPct, (v) => 'acima de ' + Math.min(95, Math.ceil(v * 20) * 5) + '%');
    ind.sort((p, q) => q.ruim - p.ruim);
  }
  // dicas: motivo que mais fez perder ontem + pontos de foco da loja (sem citar ninguém)
  // as dicas mudam a cada dia (o dia escolhe qual frase de cada lista aparece), para não repetir sempre as mesmas
  const dic = []; const mt = y && y.fila && y.fila.motivo, cc = mt && typeof COACH !== 'undefined' ? COACH[mt] : null;
  const semente = Math.floor(new Date((o.data || new Date().toISOString().slice(0, 10)) + 'T12:00:00Z').getTime() / 864e5) + String(o.loja || '').length, esc = (a, k) => a[(semente + (k || 0)) % a.length];
  if (cc) { dic.push(['💡', 'Ontem a loja mais perdeu por “' + mt + '”. ' + esc(cc.d)]); const fl = (FALAS_EXTRA[mt] || []).concat(cc.f ? [cc.f] : []); if (fl.length) dic.push(['🗣️', 'Experimente falar: ' + esc(fl, 1)]); }
  (foco || []).filter((x) => ['🤝', '📉', '🚀', '💜', '💡'].indexOf(x[0]) < 0).forEach((x) => dic.push(x));
  ind.filter((x) => x.ruim).forEach((x) => { const L = DICAS_IND[x.nome]; if (L) dic.push([L.i, esc(L.d, 2)]); });
  if (dic.length < 3) dic.push(['💜', esc(DICAS, 3)]);
  const D = dic.slice(0, 3), mg = document.createElement('canvas').getContext('2d'); mg.font = '400 13px ' + FC_F;
  const nL = (t) => { let l = '', n = 0; t.split(' ').forEach((p) => { const tt = l ? l + ' ' + p : p; if (mg.measureText(tt).width > 420 && l) { n++; l = p; } else l = tt; }); return n + (l ? 1 : 0); };
  const hDi = D.map(([, t]) => Math.max(58, 22 + nL(t) * 18)), hP = pes.length ? 44 + Math.ceil(pes.length / 2) * 52 + 4 : 0, hI = ind.length ? 44 + 112 + 6 : 0, hD = 44 + hDi.reduce((a, x) => a + x + 8, 0);
  const H = 270 + hP + hI + hD + 92; const [c, g] = fcCanvas(H);
  fcTopo(g, 270, o.loja, 'Objetivo do dia · ' + fcDia(o.data));
  fcR(g, 28, 132, 484, 118, 16, 'rgba(255,255,255,.13)'); fcT(g, '🎯', 70, 210, 48, '#fff', 400, 'center');
  fcT(g, o.objDes ? '🔥 Meta desafio da loja hoje' : 'Meta da loja hoje', 128, 170, 13, 'rgba(255,255,255,.85)'); fcT(g, rs(o.objetivo), 128, 206, 32, '#fff', 800);
  fcT(g, (o.especial ? '⭐ ' + o.especial.nome + ' · ' : '') + (o.objetivoOnline ? 'dentro dele, online: ' + rs(o.objetivoOnline) : 'Bora juntas! 💜'), 128, 230, 13, 'rgba(255,255,255,.92)', 600);
  let yy = 270;
  if (hP) { fcSec(g, yy, '👩 Meta de hoje de cada uma'); pes.forEach((p, i) => { const x = 28 + (i % 2) * 247, y2 = yy + 44 + Math.floor(i / 2) * 52; fcR(g, x, y2, 237, 44, 12, p.batida ? '#e8f4ec' : '#f7f6f3'); if (p.batida || !(p.online > 0)) fcT(g, p.nome, x + 14, y2 + 28, 15, '#1f1e1d', 700); if (!p.batida && p.online > 0) { fcT(g, p.nome, x + 14, y2 + 22, 15, '#1f1e1d', 700); fcT(g, 'online ' + rs(p.online), x + 14, y2 + 38, 11, '#6b6862'); } fcT(g, p.batida ? 'mês batido 🏆' : rs(p.meta), x + 223, y2 + 28, p.batida ? 13 : 16, p.batida ? '#1e5b38' : '#6e2349', 800, 'right'); }); yy += hP; }
  if (hI) { fcSec(g, yy, '📈 Indicadores para melhorar hoje'); ind.forEach((k, i) => { const w = 154, x = 28 + i * (w + 11), y2 = yy + 44; fcR(g, x, y2, w, 104, 12, k.ruim ? '#fff4e5' : '#f7f6f3'); fcT(g, k.nome + (k.ruim ? ' ⚠️' : ' ✅'), x + 12, y2 + 22, 12, '#6b6862', 700); fcT(g, 'Ontem ' + k.ont, x + 12, y2 + 46, 13, '#1f1e1d'); fcT(g, 'Mês ' + k.mes, x + 12, y2 + 66, 13, '#6b6862'); fcT(g, k.alvo, x + 12, y2 + 92, 14, k.ruim ? '#a85d00' : '#1e7a46', 800); }); yy += hI; }
  fcSec(g, yy, '💡 Dicas para hoje'); let yd = yy + 44; D.forEach(([e, t], i) => { const h = hDi[i]; fcR(g, 28, yd, 484, h, 12, '#f6ebf0'); fcT(g, e, 46, yd + h / 2 + 7, 20); const nl = nL(t); fcWrap(g, t, 78, yd + h / 2 - (nl - 1) * 9 + 5, 420, 18, 13, '#1f1e1d'); yd += h + 8; }); yy += hD;
  fcR(g, 28, yy + 14, 484, 44, 12, '#6e2349'); fcT(g, '💜 Bora fazer acontecer, equipe!', 270, yy + 42, 15, '#fff', 800, 'center'); yy += 72;
  g.fillStyle = '#eee9e1'; g.fillRect(0, yy, 540, 1); fcT(g, 'App Amorata Equipe', 28, yy + 14, 11, '#9a968f');
  return c;
}
// ---------- fechamento do dia em imagem ----------
const FC_DS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const fcDia = (d) => FC_DS[new Date(d + 'T12:00:00Z').getUTCDay()] + ', ' + isoBR(d);
const fcPct = (x) => x == null ? '—' : Math.round(x * 100) + '%';
function fechamento(loja, d) {
  if (!loja) { toast('Escolha a loja.'); return; } toast('Montando o fechamento…');
  rodar('fechamentoDia', [S.token, loja, d || ''], (r) => {
    let cv;
    if (r.rede) cv = cardRede(r); else { const o = r.lojas[0]; if (!o.temVendas) { toast('Ainda não há vendas importadas de ' + isoBR(r.data) + ' nesta loja.'); return; } cv = cardLoja(o, r.gerado); }
    const nome = 'Fechamento ' + (r.rede ? 'Rede' : r.lojas[0].loja) + ' ' + isoBR(r.data).slice(0, 5).replace('/', '-') + '.png';
    abrirDet('Fechamento ' + isoBR(r.data).slice(0, 5), (b) => {
      const img = el('img'); img.src = cv.toDataURL('image/png'); img.style.cssText = 'width:100%;max-width:420px;display:block;margin:0 auto;border-radius:14px;box-shadow:0 6px 24px rgba(0,0,0,.15)';
      const bx = el('div'); bx.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin:14px 0';
      const env = el('button', 'btn pri big', '📤 Enviar no WhatsApp'), bai = el('button', 'btn', '⬇️ Baixar imagem');
      env.addEventListener('click', () => cv.toBlob((bl) => { const f = new File([bl], nome, { type: 'image/png' }); if (navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f] }).catch(() => {}); else { baixarCv(cv, nome); toast('Imagem baixada: envie pelo WhatsApp.'); } }, 'image/png'));
      bai.addEventListener('click', () => baixarCv(cv, nome)); bx.append(env, bai);
      b.append(bx, img, el('div', 'nota', 'Toque em "Enviar no WhatsApp" e escolha o grupo. A imagem mostra só os destaques — o resultado individual de cada vendedora fica no app, no "Meu dia" dela.'));
    });
  });
}
function baixarCv(cv, nome) { const a = document.createElement('a'); a.href = cv.toDataURL('image/png'); a.download = nome; document.body.append(a); a.click(); a.remove(); }
const FC_F = '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif';
function fcCanvas(h) { const W = 540, k = 2, c = document.createElement('canvas'); c.width = W * k; c.height = h * k; const g = c.getContext('2d'); g.scale(k, k); g.textBaseline = 'alphabetic'; g.fillStyle = '#fff'; g.fillRect(0, 0, W, h); return [c, g]; }
function fcT(g, t, x, y, sz, cor, peso, al) { g.font = (peso || 400) + ' ' + sz + 'px ' + FC_F; g.fillStyle = cor || '#1f1e1d'; g.textAlign = al || 'left'; g.fillText(t, x, y); g.textAlign = 'left'; }
function fcR(g, x, y, w, h, r, cor) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); g.fillStyle = cor; g.fill(); }
function fcWrap(g, t, x, y, w, lh, sz, cor, peso) { g.font = (peso || 400) + ' ' + sz + 'px ' + FC_F; const ps = t.split(' '); let l = '', n = 0; ps.forEach((p) => { const tt = l ? l + ' ' + p : p; if (g.measureText(tt).width > w && l) { fcT(g, l, x, y + n * lh, sz, cor, peso); n++; l = p; } else l = tt; }); if (l) { fcT(g, l, x, y + n * lh, sz, cor, peso); n++; } return n; }
function fcTopo(g, h, titulo, sub) { const gr = g.createLinearGradient(0, 0, 540, h); gr.addColorStop(0, '#6e2349'); gr.addColorStop(1, '#8a5a86'); g.fillStyle = gr; g.fillRect(0, 0, 540, h); g.font = '400 15px Georgia,"Times New Roman",serif'; g.fillStyle = 'rgba(255,255,255,.85)'; let x = 28; 'AMORATA'.split('').forEach((ch) => { g.fillText(ch, x, 46); x += g.measureText(ch).width + 4; }); fcT(g, titulo, 28, 82, 27, '#fff', 800); fcT(g, sub, 28, 106, 14, 'rgba(255,255,255,.88)'); }
function fcAnel(g, cx, cy, pct, txt) { g.lineWidth = 10; g.strokeStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.arc(cx, cy, 43, 0, Math.PI * 2); g.stroke(); g.strokeStyle = '#fff'; g.lineCap = 'round'; g.beginPath(); g.arc(cx, cy, 43, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, Math.max(0.001, pct || 0))); g.stroke(); g.lineCap = 'butt'; fcT(g, txt, cx, cy + 8, txt.length > 4 ? 20 : 24, '#fff', 800, 'center'); }
function fcSec(g, y, t) { g.fillStyle = '#eee9e1'; g.fillRect(0, y, 540, 1); fcT(g, t.toUpperCase(), 28, y + 30, 11, '#6b6862', 700); }
function fcLinha(g, y, a, b, forte) { fcT(g, a, 28, y, 15, '#1f1e1d'); fcT(g, b, 512, y, forte ? 16 : 15, '#1f1e1d', forte ? 800 : 400, 'right'); }
function fcBarra(g, y, pct, cor) { fcR(g, 28, y, 484, 8, 4, '#f6ebf0'); if (pct > 0) fcR(g, 28, y, Math.max(8, 484 * Math.min(1, pct)), 8, 4, cor || '#6e2349'); }
function cardLoja(o, gerado) {
  const temMeta = o.meta != null, F = o.fila, bat = o.bateram || [], mot = (F && F.motivos) || [];
  const hDest = (o.destaques || []).length ? 34 + o.destaques.length * 58 : 0, hBat = bat.length ? 44 + Math.ceil(bat.length / 3) * 46 + 6 : 0;
  const hFila = F ? 44 + 88 + 96 + (mot.length ? 40 : 0) + (o.confPct != null ? 28 : 0) + 10 : 0, hFoco = 44 + 76 + ((o.folgam || []).length ? 30 : 0);
  const H = 270 + (temMeta ? 140 : 0) + 230 + hBat + hDest + hFila + hFoco + 50; const [c, g] = fcCanvas(H);
  fcTopo(g, 270, o.loja, 'Fechamento · ' + fcDia(o.data) + (o.parcial ? ' · ⏳ parcial (' + (o.importado || '') + ')' : ''));
  fcR(g, 28, 132, 484, 118, 16, 'rgba(255,255,255,.13)'); fcAnel(g, 92, 191, o.pct, temMeta ? fcPct(o.pct) : '—');
  fcT(g, 'Vendido no dia', 160, 170, 13, 'rgba(255,255,255,.85)'); fcT(g, rs(o.valor), 160, 204, 30, '#fff', 800);
  fcT(g, temMeta ? 'Objetivo ' + rs(o.objetivo) + (o.valor >= o.objetivo ? ' · +' + rs(o.valor - o.objetivo) + ' ✅' : ' · faltaram ' + rs(o.objetivo - o.valor)) : 'Meta do mês não cadastrada', 160, 228, 13, 'rgba(255,255,255,.92)', 600);
  let y = 270;
  if (temMeta) { fcSec(g, y, '📅 Mês de ' + ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'][+o.data.slice(5, 7) - 1]); fcLinha(g, y + 60, 'Vendido no mês · ' + fcPct(o.mesPct), rs(o.mesVendido), true); fcBarra(g, y + 72, o.mesPct); fcLinha(g, y + 104, o.faltaMes > 0 ? 'Falta para a meta (' + rs(o.meta) + ')' : 'Meta do mês (' + rs(o.meta) + ')', o.faltaMes > 0 ? rs(o.faltaMes) : 'batida! 🎉'); fcLinha(g, y + 128, o.faltaMes > 0 ? 'Objetivo de ' + (o.proxDia ? fcDia(o.proxDia).split(',')[0] + ' (' + isoBR(o.proxDia).slice(0, 5) + ')' : 'amanhã') : '', o.faltaMes > 0 && o.porDia ? rs(o.porDia) : '', true); y += 140; }
  fcSec(g, y, '🧾 Indicadores do dia'); const kp = [
    ['Vendas · Peças', o.vendas + ' · ' + o.itens, '', ''],
    ['Ticket médio', o.tkm ? rs(o.tkm) : '—', o.tkmMes ? 'média do mês ' + rs(o.tkmMes) + (o.tkm >= o.tkmMes ? ' ✅' : ' ⚠️') : '', o.tkmMes && o.tkm >= o.tkmMes],
    ['Peças por venda (PA)', o.pa ? o.pa.toFixed(2).replace('.', ',') : '—', o.paMes ? 'média do mês ' + o.paMes.toFixed(2).replace('.', ',') + (o.pa >= o.paMes ? ' ✅' : ' ⚠️') : '', o.paMes && o.pa >= o.paMes],
    ['Online', rs(o.online), o.objetivoOnline ? fcPct(o.online / o.objetivoOnline) + ' de ' + rs(o.objetivoOnline) + (o.online >= o.objetivoOnline ? ' ✅' : ' ⚠️') : '', o.objetivoOnline && o.online >= o.objetivoOnline]];
  kp.forEach((k, i) => { const x = 28 + (i % 2) * 247, yy = y + 46 + Math.floor(i / 2) * 88; fcR(g, x, yy, 237, 78, 12, '#f7f6f3'); fcT(g, k[0], x + 12, yy + 22, 12, '#6b6862'); fcT(g, k[1], x + 12, yy + 48, 20, '#1f1e1d', 800); if (k[2]) fcT(g, k[2], x + 12, yy + 68, 12, k[3] ? '#1e7a46' : '#a85d00'); });
  y += 230;
  if (hBat) { fcSec(g, y, '🏆 Bateram a meta do dia'); bat.forEach((n, i) => { const x = 28 + (i % 3) * 163, yy = y + 44 + Math.floor(i / 3) * 46; fcR(g, x, yy, 155, 38, 19, '#e8f4ec'); fcT(g, '🎉 ' + n, x + 77, yy + 25, 14, '#1e5b38', 800, 'center'); }); y += hBat; }
  if (hDest) { fcSec(g, y, '⭐ Destaques do dia'); o.destaques.forEach((d, i) => { const yy = y + 44 + i * 58; fcR(g, 28, yy, 484, 50, 12, '#fbf1e2'); g.font = '800 15px ' + FC_F; const nw = g.measureText('⭐ ' + d.nome).width; fcT(g, '⭐ ' + d.nome, 42, yy + 31, 15, '#1f1e1d', 800); fcT(g, '— ' + d.txt, 48 + nw, yy + 31, 14, '#1f1e1d'); }); y += hDest; }
  if (F) {
    fcSec(g, y, '👥 Fila da vez');
    const kf = [['Atendimentos', String(F.at), ''], ['Conversão', fcPct(F.conv), F.v + (F.v === 1 ? ' venda' : ' vendas')]];
    kf.forEach((k, i) => { const x = 28 + i * 247, yy = y + 44; fcR(g, x, yy, 237, 78, 12, '#f7f6f3'); fcT(g, k[0], x + 12, yy + 22, 12, '#6b6862'); fcT(g, k[1], x + 12, yy + 50, 22, '#1f1e1d', 800); if (k[2]) fcT(g, k[2], x + 12, yy + 68, 12, '#6b6862'); });
    let yy = y + 132; fcR(g, 28, yy, 484, 86, 12, '#fdecea'); fcT(g, '💸 Oportunidades perdidas', 42, yy + 26, 13, '#8a2a1f', 700);
    fcT(g, String(F.perdidas || 0), 42, yy + 66, 30, '#8a2a1f', 800); g.font = '800 30px ' + FC_F; const nw = g.measureText(String(F.perdidas || 0)).width;
    fcT(g, (F.perdidas === 1 ? 'cliente saiu sem levar' : 'clientes saíram sem levar'), 50 + nw, yy + 50, 13, '#8a2a1f');
    if (F.perdidoValor) fcT(g, '≈ ' + rs(F.perdidoValor) + ' em vendas (pelo ticket médio)', 50 + nw, yy + 70, 13, '#8a2a1f', 700);
    yy += 96;
    if (mot.length) { let x = 28; g.font = '600 13px ' + FC_F; mot.forEach((m) => { const t = m.motivo + ' · ' + m.n, w = g.measureText(t).width + 24; if (x + w > 512) return; fcR(g, x, yy, w, 30, 15, '#f3efe9'); fcT(g, t, x + 12, yy + 20, 13, '#3d3a36', 600); x += w + 8; }); yy += 40; }
    if (F.trocas) { /* trocas não entram como perda */ }
    if (o.confPct != null) { fcLinha(g, yy + 18, 'Vendas registradas na fila', fcPct(o.confPct) + (o.confPct >= 0.95 ? ' ✅' : ''), true); yy += 28; }
    y += hFila;
  }
  fcSec(g, y, '👉 Amanhã'); fcR(g, 28, y + 44, 484, 66, 12, '#f6ebf0'); fcT(g, 'Foco', 42, y + 68, 12, '#6e2349', 700); fcWrap(g, o.foco ? o.foco.charAt(0).toUpperCase() + o.foco.slice(1) : 'Manter o ritmo', 42, y + 92, 456, 18, 15, '#1f1e1d', 800);
  if ((o.folgam || []).length) fcT(g, '📅 Folgam: ' + o.folgam.join(', '), 28, y + 136, 13, '#6b6862');
  y += hFoco;
  g.fillStyle = '#eee9e1'; g.fillRect(0, y, 540, 1); fcT(g, 'App Amorata Equipe · dados do USE e da fila', 28, y + 30, 11, '#9a968f'); fcT(g, String(gerado || '').slice(11, 16), 512, y + 30, 11, '#9a968f', 400, 'right');
  return c;
}
function cardRede(r) {
  const ls = r.lojas.filter((o) => o.temVendas), H = 270 + 44 + r.lojas.length * 66 + 90 + 50; const [c, g] = fcCanvas(H);
  const tot = ls.reduce((a, o) => a + o.valor, 0), obj = ls.reduce((a, o) => a + (o.objetivo || 0), 0), on = ls.reduce((a, o) => a + o.online, 0);
  fcTopo(g, 270, 'Rede · 5 lojas', 'Fechamento · ' + fcDia(r.data));
  fcR(g, 28, 132, 484, 118, 16, 'rgba(255,255,255,.13)'); fcAnel(g, 92, 191, obj ? tot / obj : 0, obj ? fcPct(tot / obj) : '—');
  fcT(g, 'Vendido no dia', 160, 170, 13, 'rgba(255,255,255,.85)'); fcT(g, rs(tot), 160, 204, 30, '#fff', 800); fcT(g, (obj ? 'Objetivo ' + rs(obj) + ' · ' : '') + 'online ' + rs(on), 160, 228, 13, 'rgba(255,255,255,.92)', 600);
  let y = 270; fcSec(g, y, '🏬 Lojas · % do objetivo do dia · mês'); y += 44;
  const ord = r.lojas.slice().sort((a, b) => (b.temVendas - a.temVendas) || ((b.pct || 0) - (a.pct || 0)));
  ord.forEach((o) => { fcT(g, o.loja + (o.parcial ? ' ⏳' : ''), 28, y + 18, 15, '#1f1e1d', 700); if (!o.temVendas) { fcT(g, 'sem vendas importadas', 512, y + 18, 13, '#9a968f', 400, 'right'); y += 66; return; }
    fcT(g, rs(o.valor), 512, y + 18, 15, '#1f1e1d', 800, 'right'); fcR(g, 28, y + 30, 330, 10, 5, '#f0ede7'); if (o.pct) fcR(g, 28, y + 30, Math.max(10, 330 * Math.min(1, o.pct)), 10, 5, o.pct >= 1 ? '#1e7a46' : '#6e2349');
    fcT(g, 'dia ' + fcPct(o.pct) + ' · mês ' + fcPct(o.mesPct), 512, y + 41, 12, '#6b6862', 400, 'right'); y += 66; });
  const best = ls.filter((o) => o.pct).sort((a, b) => b.pct - a.pct)[0];
  fcSec(g, y, '⭐ Destaque do dia'); if (best) { fcR(g, 28, y + 44, 484, 34, 12, '#fbf1e2'); fcT(g, '⭐ ' + best.loja + ' — ' + fcPct(best.pct) + ' do objetivo do dia', 42, y + 66, 14, '#1f1e1d', 700); } y += 90;
  g.fillStyle = '#eee9e1'; g.fillRect(0, y, 540, 1); fcT(g, 'App Amorata Equipe · dados do USE e da fila', 28, y + 30, 11, '#9a968f'); fcT(g, String(r.gerado || '').slice(11, 16), 512, y + 30, 11, '#9a968f', 400, 'right');
  return c;
}
$('gt-arq').addEventListener('change', (e) => { if (e.target.files[0]) lerTodasLojas(e.target.files[0]); });
$('gt-data').addEventListener('change', () => { const f = $('gt-arq').files[0]; if (f && GT) lerTodasLojas(f); });
function statusFinalTxt(r) {
  const st = r && r.status; let t = '✅ Final do dia marcado: ' + ((r && r.lojas) || []).join(', ') + '. A gerente recebe o fechamento completo.';
  if (st && st.espera) t += ' 🎉 Status das campeãs espera: ' + st.espera.join(', ') + '.'; else if (st && st.postado) { t += ' 🎉 Status das campeãs postado (' + st.nomes.join(', ') + ').'; try { carregarStatus(); } catch (e) {} } else if (st && st.postado === 0) t += ' Ninguém bateu a meta do dia.';
  return t;
}
$('gt-marcar').addEventListener('click', async () => {
  const d = $('gt-data').value || diaISO(0); if (!await confirma_('Marcar as vendas de ' + isoBR(d) + ' como o relatório FINAL do dia em todas as lojas já importadas?')) return;
  $('gt-marcar').disabled = true; $('gt-marcar-res').textContent = 'Marcando…';
  google.script.run.withSuccessHandler((r) => { $('gt-marcar').disabled = false; $('gt-marcar-res').textContent = statusFinalTxt(r); try { carregarPendencias(); } catch (e) {} })
    .withFailureHandler((e) => { $('gt-marcar').disabled = false; $('gt-marcar-res').textContent = '⚠️ ' + ((e && e.message) || 'erro'); }).marcarFinalDia(S.token, [], d);
});
$('gt-ok').addEventListener('click', () => {
  if (!GT) return; const d = $('gt-data').value; if (!d) { toast('Escolha o dia.'); return; }
  const fin = $('gt-final').checked, lojas = Object.keys(GT.por), res = [], parc = fin ? [] : lojas.filter((lj) => lojaAberta(lj, d)); let i = 0; $('gt-ok').disabled = true;
  const box = $('gt-prev'), st = el('div', 'motiva', 'Importando…'); box.prepend(st);
  const prox = () => {
    if (i >= lojas.length) { $('gt-ok').disabled = false; $('gt-ok').classList.add('hide'); $('gt-arq').value = ''; GT = null; box.replaceChildren(el('b', '', '✅ Importação do dia ' + isoBR(d))); res.forEach((x) => box.append(el('div', x.ok ? 'sub' : 'aviso-meta', x.txt))); toast('Vendas importadas ✅'); try { carregarPendencias(); carregarGestao(); } catch (e) {}
      const bx = el('div'); bx.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;margin-top:8px'; const br = el('button', 'btn pri', '🏬 Fechamento da rede'); br.addEventListener('click', () => fechamento('TODAS', d)); bx.append(br);
      lojas.forEach((lj) => { const b = el('button', 'btn', '📊 ' + lj); b.addEventListener('click', () => fechamento(lj, d)); bx.append(b); }); box.append(bx);
      $('fc-data').value = d; if (d >= ontemISO()) setTimeout(() => fechamento('TODAS', d), 600);
      if (fin && res.some((x) => x.ok)) { $('gt-final').checked = false; google.script.run.withSuccessHandler((r) => box.append(el('div', 'sub', statusFinalTxt(r)))).withFailureHandler((e) => box.append(el('div', 'aviso-meta', '⚠️ ' + ((e && e.message) || 'erro')))).marcarFinalDia(S.token, lojas, d); return; }
      if (d >= diaISO(-3) && (d < diaISO(0) || new Date().getHours() >= 22) && res.some((x) => x.ok)) { if (parc.length) box.append(el('div', 'sub', '🎉 O status das campeãs será postado quando você importar o dia completo.')); else google.script.run.withSuccessHandler((r) => { if (r && r.espera) { box.append(el('div', 'sub', '🎉 O status das campeãs sai quando todas as lojas tiverem o dia completo — falta: ' + r.espera.join(', '))); return; } if (r && r.postado) { toast('🎉 Status das campeãs postado (' + r.nomes.length + ')'); box.append(el('div', 'sub', '🎉 Status postado: ' + r.nomes.join(', '))); carregarStatus(); } else box.append(el('div', 'sub', '🎉 Ninguém bateu a meta do dia ' + isoBR(d) + ' — status não postado.')); }).withFailureHandler((e) => box.append(el('div', 'aviso-meta', '⚠️ Status: ' + ((e && e.message) || 'erro')))).postarMetaDiaAgora(S.token, d); }
      return; }
    const lj = lojas[i++]; st.textContent = 'Importando ' + lj + '… (' + i + ' de ' + lojas.length + ')';
    google.script.run.withSuccessHandler((r) => { const im = (r && r.importado) || {}; res.push({ ok: true, txt: '✅ ' + lj + ': ' + rs(im.total != null ? im.total : GT.por[lj].reduce((a, l) => a + l[2], 0)) + ' · ' + (im.linhas || 0) + ' lançamento(s)' + (parc.indexOf(lj) >= 0 ? ' · ⏳ PARCIAL (loja aberta até ' + fechaLoja(lj, d) + ')' : '') + (im.mesclagem ? ' · juntou com a importação anterior' : '') }); prox(); })
      .withFailureHandler((e) => { res.push({ ok: false, txt: '⚠️ ' + lj + ': ' + ((e && e.message) || 'erro') }); prox(); })
      .importarVendasUSE(S.token, lj, d, GT.por[lj], GT.nome, '');
  };
  prox();
});
$('gi-data').addEventListener('change', () => { const f = $('gi-arq').files[0]; if (f && GI) lerPedidosPA(f); });
function importarGI(modo, gi, d, loja) {
  $('gi-ok').disabled = true;
  rodar('importarVendasUSE', [S.token, loja, d, gi.linhas, gi.nome, modo || ''], (r) => {
    $('gi-ok').disabled = false; $('gi-ok').classList.add('hide'); $('gi-arq').value = ''; GI = null;
    const im = r.importado, mz = im.mesclagem, box = el('div');
    box.append(el('div', 'motiva', '✅ ' + isoBR(im.data) + ' ' + (mz ? 'atualizado' : 'importado') + ': ' + rs(im.total) + ' (online ' + rs(im.online) + ').'));
    if (mz) {
      const c = el('div', 'aviso-meta'), pts = [];
      if (mz.atualizadas) pts.push(mz.atualizadas + ' vendedora(s) com valor maior no arquivo novo: atualizadas');
      if (mz.novas) pts.push(mz.novas + ' vendedora(s) que não estavam antes: incluídas');
      if (mz.mantidas.length) pts.push('não vieram no arquivo novo, mantive do anterior: ' + mz.mantidas.map(primeiroNome).join(', '));
      if (mz.menores.length) pts.push('no arquivo novo estavam MENORES, mantive o valor anterior: ' + mz.menores.map(primeiroNome).join(', ') + ' (se houve troca/cancelamento, use o botão abaixo)');
      if (!pts.length) pts.push('os dois arquivos tinham os mesmos valores');
      c.append(el('b', '', '🔄 Juntei com a importação anterior (antes: ' + rs(mz.antes) + ')'));
      pts.forEach((t) => c.append(el('div', 'sub', '• ' + t)));
      if (mz.mantidas.length || mz.menores.length) {
        const b = el('button', 'btn', 'Usar só este arquivo para ' + isoBR(im.data).slice(0, 5)); b.style.marginTop = '8px';
        b.addEventListener('click', async () => { if (await confirma_('Apagar a importação anterior de ' + isoBR(im.data) + ' e ficar só com este arquivo?')) importarGI('substituir', gi, d, loja); });
        c.append(b);
      }
      box.append(c);
    }
    $('gi-prev').replaceChildren(box);
    toast(mz ? 'Vendas atualizadas! 🔄' : 'Vendas importadas! 📥'); desenharStatusVendas(r); carregarPendencias();
    const bf = el('button', 'btn pri', '📊 Gerar o fechamento para o grupo'); bf.style.marginTop = '8px'; bf.addEventListener('click', () => fechamento(loja, im.data)); box.append(bf);
    if (im.data >= ontemISO()) setTimeout(() => fechamento(loja, im.data), 600);
  }, () => { $('gi-ok').disabled = false; });
}
$('gi-ok').addEventListener('click', () => {
  if (!GI) return; const d = $('gi-data').value; if (!d) { toast('Informe o dia das vendas.'); return; }
  importarGI('', GI, d, $('g-loja').value);
});
// --- metas ---
function prepMeses() {
  const s = $('gm-mes'); if (s.options.length) return;
  const h = new Date(), lab = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  for (let k = 1; k >= -3; k--) { const d = new Date(h.getFullYear(), h.getMonth() + k, 1); const v = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); s.append(new Option(lab[d.getMonth()] + '/' + d.getFullYear() + (k === 0 ? ' (atual)' : k === 1 ? ' (próximo)' : ''), v)); }
  s.value = s.options[1].value;
  s.addEventListener('change', carregarGestao);
}
const vBR = (v) => v ? (Math.round(v * 100) / 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) : '';
function diasDe(n) { const d = GM && GM.dias ? GM.dias[String(n || '').trim().toUpperCase()] : undefined; return d == null ? null : d; }
function linhaMeta(n, mt, mo, md, part) {
  const tr = el('tr'); const ck = el('input'); ck.type = 'checkbox'; ck.checked = part !== false; ck.title = 'Participa da meta';
  const a = el('input', 'nm'); a.value = n || ''; a.placeholder = 'Nome';
  const dd = el('span', 'dias'); const atuDias = () => { const d = diasDe(a.value); dd.textContent = d == null ? '–' : d; };
  const mk = (v) => { const i = el('input'); i.inputMode = 'decimal'; i.value = vBR(v); i.addEventListener('input', somaMetas); return i; };
  const b = mk(mt), c = mk(mo), e = mk(md);
  const x = el('button', 'btn sm', '×'); x.addEventListener('click', () => { tr.remove(); dividirMetas(); });
  ck.addEventListener('change', () => { tr.classList.toggle('fora', !ck.checked); dividirMetas(); });
  a.addEventListener('change', () => { atuDias(); dividirMetas(); });
  atuDias(); tr.classList.toggle('fora', !ck.checked);
  [ck, a, dd, b, c, e, x].forEach((i) => { const td = el('td'); if (i === dd) td.className = 'n'; td.append(i); tr.append(td); }); $('gm-lin').append(tr);
}
function linhasMeta() { return [...$('gm-lin').querySelectorAll('tr')].map((tr) => { const i = tr.querySelectorAll('input'); return { tr: tr, part: i[0].checked, nome: i[1].value.trim(), meta: numBR(i[2].value), metaOn: numBR(i[3].value), metaDes: numBR(i[4].value), inp: i }; }); }
function repartir(total, pesos) {
  const soma = pesos.reduce((s, p) => s + p, 0); if (!total || !soma) return pesos.map(() => 0);
  const v = pesos.map((p) => Math.floor(total * p / soma / 10) * 10); let resto = Math.round((total - v.reduce((s, x) => s + x, 0)) * 100) / 100;
  // o resto vai para quem tem mais dias (a primeira com maior peso)
  let k = pesos.indexOf(Math.max(...pesos)); v[k] = Math.round((v[k] + resto) * 100) / 100; return v;
}
function dividirMetas(silencioso) {
  const ls = linhasMeta().filter((l) => l.part && l.nome); const tl = numBR($('gm-tl').value), to = numBR($('gm-to').value), td = numBR($('gm-td').value);
  linhasMeta().filter((l) => !l.part).forEach((l) => { l.inp[2].value = ''; l.inp[3].value = ''; l.inp[4].value = ''; });
  if (!ls.length) { somaMetas(); return; }
  let modo = $('gm-div').value, pesos = ls.map(() => 1);
  if (modo === 'escala') { const ds = ls.map((l) => diasDe(l.nome)); if (ds.every((d) => d != null && d > 0)) pesos = ds; else { modo = 'igual'; if (!silencioso && (tl || to || td)) toast('A escala do mês não está completa para todas. Dividi igual.'); } }
  const pm = repartir(tl, pesos), po = repartir(to, pesos), pd = repartir(td, pesos);
  ls.forEach((l, k) => { if (tl) l.inp[2].value = vBR(pm[k]); if (to) l.inp[3].value = vBR(po[k]); if (td) l.inp[4].value = vBR(pd[k]); });
  GM_MODO = modo; somaMetas();
}
let GM_MODO = '';
function somaMetas() {
  let t = 0, o = 0, d = 0; linhasMeta().filter((l) => l.part).forEach((l) => { t += l.meta; o += l.metaOn; d += l.metaDes; });
  const tl = numBR($('gm-tl').value), to = numBR($('gm-to').value), td = numBR($('gm-td').value), b = $('gm-soma'); b.replaceChildren();
  b.append(document.createTextNode('Soma das consultoras: ' + rs(t) + ' · online ' + rs(o) + (d ? ' · desafio ' + rs(d) : '') + (GM_MODO ? ' — dividido ' + (GM_MODO === 'escala' ? 'pelos dias da escala' : 'igual') : '')));
  const difs = []; if (tl && Math.abs(tl - t) >= 1) difs.push('meta ' + (t > tl ? '+' : '−') + rs(Math.abs(tl - t))); if (to && Math.abs(to - o) >= 1) difs.push('online ' + (o > to ? '+' : '−') + rs(Math.abs(to - o))); if (td && Math.abs(td - d) >= 1) difs.push('desafio ' + (d > td ? '+' : '−') + rs(Math.abs(td - d)));
  if (tl || to || td) { b.append(el('br')); b.append(el('span', 'gm-dif' + (difs.length ? '' : ' ok'), difs.length ? '⚠️ Diferença para o total da loja: ' + difs.join(' · ') : '✓ Bate com o total da loja')); }
}
function desenharMetasEd(r) {
  GM = r; GM_MODO = ''; $('gm-lin').replaceChildren();
  const tem = r.linhas.length; const base = tem ? r.linhas.slice() : r.equipe.map((n) => ({ nome: n, meta: 0, metaOn: 0, metaDes: 0 }));
  if (tem) r.equipe.forEach((n) => { if (!base.some((l) => l.nome.toUpperCase() === n.toUpperCase())) base.push({ nome: n, meta: 0, metaOn: 0, metaDes: 0, fora: true }); });
  base.forEach((l) => linhaMeta(l.nome, l.meta, l.metaOn, l.metaDes, !l.fora));
  $('gm-tl').value = r.total ? vBR(r.total.meta) : ''; $('gm-to').value = r.total ? vBR(r.total.metaOn) : ''; $('gm-td').value = r.total ? vBR(r.total.metaDes) : '';
  const temEsc = r.dias && Object.keys(r.dias).length; $('gm-div').value = temEsc ? 'escala' : 'igual';
  somaMetas();
  if (!tem) toast('Mês ainda sem metas. Coloque o total da loja que o app divide.');
}
['gm-tl', 'gm-to', 'gm-td'].forEach((id) => $(id).addEventListener('input', () => { clearTimeout(dividirMetas.t); dividirMetas.t = setTimeout(() => dividirMetas(true), 350); }));
['gm-tl', 'gm-to', 'gm-td'].forEach((id) => $(id).addEventListener('change', () => dividirMetas()));
$('gm-div').addEventListener('change', () => dividirMetas());
$('gm-dividir').addEventListener('click', () => { dividirMetas(); toast('Dividido ✓'); });
document.querySelectorAll('[data-des]').forEach((bt) => bt.addEventListener('click', () => { const tl = numBR($('gm-tl').value); if (!tl) { toast('Coloque primeiro a meta da loja.'); $('gm-tl').focus(); return; } $('gm-td').value = vBR(Math.round(tl * (1 + bt.dataset.des / 100) / 10) * 10); dividirMetas(); }));
$('gm-add').addEventListener('click', () => linhaMeta('', 0, 0, 0));
$('gm-copiar').addEventListener('click', () => { if (!GM || !GM.anterior.length) { toast('O mês anterior não tem metas cadastradas.'); return; } $('gm-lin').replaceChildren(); GM.anterior.forEach((l) => linhaMeta(l.nome, l.meta, l.metaOn, l.metaDes)); if (GM.totalAnterior) { $('gm-tl').value = vBR(GM.totalAnterior.meta); $('gm-to').value = vBR(GM.totalAnterior.metaOn); $('gm-td').value = vBR(GM.totalAnterior.metaDes); } somaMetas(); toast('Copiado. Ajuste e salve.'); });
$('gm-ok').addEventListener('click', () => {
  const ls = linhasMeta().filter((l) => l.part && l.nome).map((l) => ({ nome: l.nome, meta: l.meta, metaOn: l.metaOn, metaDes: l.metaDes }));
  if (!ls.length) { toast('Nenhuma consultora marcada.'); return; }
  $('gm-ok').disabled = true;
  rodar('salvarMetas', [S.token, $('g-loja').value, $('gm-mes').value, ls, numBR($('gm-tl').value), numBR($('gm-to').value), numBR($('gm-td').value)], (r) => { $('gm-ok').disabled = false; carregarPendencias(); desenharMetasEd(r); toast('Metas salvas 🎯'); }, () => { $('gm-ok').disabled = false; });
});
// --- escala ---
const DS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];
function desenharEscala(r) {
  GE = r; const box = $('ge-lin'); box.replaceChildren();
  r.pessoas.forEach((p) => {
    const c = el('div', 'pess-esc'); c.dataset.nome = p.nome; c.append(el('b', '', primeiroNome(p.nome) + (p.novo ? ' · sem escala cadastrada' : '')));
    const dias = (p.dias && p.dias.length === 7 ? p.dias : '1111110').split('');
    const ds = el('div', 'dsem'); dias.forEach((v, i) => { const b = el('button', v === '1' ? 'on' : '', DS[i]); b.title = ['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'][i]; b.addEventListener('click', () => b.classList.toggle('on')); ds.append(b); }); c.append(ds);
    const lab = el('label', 'sub'); lab.style.cssText = 'display:flex;align-items:center;gap:6px;flex-wrap:wrap'; const ck = el('input'); ck.type = 'checkbox'; ck.checked = p.domingo === 'alternado'; const ref = el('input'); ref.type = 'date'; ref.value = p.ref || ''; ref.style.marginLeft = '6px';
    lab.append(ck, document.createTextNode(' Domingos alternados — domingo trabalhado:'), ref); c.append(lab);
    box.append(c);
  });
  const sel = $('gx-nome'); sel.replaceChildren(...r.pessoas.map((p) => new Option(primeiroNome(p.nome), p.nome)));
  if (!$('gx-data').value) { const d = new Date(); $('gx-data').value = new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); }
  const xl = $('gx-lista'); xl.replaceChildren();
  if (!r.excecoes.length) xl.append(el('div', 'sub', 'Nenhuma exceção cadastrada.'));
  r.excecoes.forEach((x) => xl.append(el('span', 'chip-dia', isoBR(x.data) + ' · ' + primeiroNome(x.nome) + ': ' + x.status.toLowerCase())));
  const pr = $('ge-prox'); pr.replaceChildren();
  r.proximos.forEach((d) => { const dd = new Date(d.data + 'T12:00:00'); const w = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'][dd.getDay()]; const row = el('div', 'sub'); row.style.margin = '4px 0'; row.textContent = isoBR(d.data).slice(0, 5) + ' ' + w + ' — trabalham: ' + (d.trabalham.map(primeiroNome).join(', ') || '—') + (d.folga.length ? ' · folga: ' + d.folga.map(primeiroNome).join(', ') : ''); pr.append(row); });
}
$('ge-ok').addEventListener('click', () => {
  const ps = []; let erro = '';
  $('ge-lin').querySelectorAll('.pess-esc').forEach((c) => { const dias = Array.from(c.querySelectorAll('.dsem button')).map((b) => (b.classList.contains('on') ? '1' : '0')).join(''); const ck = c.querySelector('input[type=checkbox]').checked, ref = c.querySelector('input[type=date]').value; if (ck && !ref) erro = 'Informe o domingo trabalhado de ' + primeiroNome(c.dataset.nome) + '.'; if (ck && ref && new Date(ref + 'T12:00:00').getDay() !== 0) erro = 'A data de referência de ' + primeiroNome(c.dataset.nome) + ' precisa ser um domingo.'; ps.push({ nome: c.dataset.nome, dias: dias, domingo: ck ? 'alternado' : 'segue', ref: ref }); });
  if (erro) { toast(erro); return; }
  $('ge-ok').disabled = true;
  rodar('salvarEscala', [S.token, $('g-loja').value, ps], (r) => { $('ge-ok').disabled = false; desenharEscala(r); toast('Escala salva 🗓️'); }, () => { $('ge-ok').disabled = false; });
});
const WD = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
function rotFer(f) { return !f.decisao ? ['a confirmar', ''] : f.decisao === 'FECHA' ? ['loja fecha', 'bad'] : f.decisao === 'NAO' ? ['não é feriado aqui', 'ok'] : ['loja abre', 'ok']; }
function desenharFeriados(r) {
  $('gf-info').textContent = r.shopping ? 'Loja de shopping: abre em todos os feriados, menos 25/12 e 01/01 (já vem marcado). Se em algum feriado for diferente, é só mudar.' : 'Confirme em cada feriado se a loja abre. Com a loja fechada, ninguém trabalha nesse dia: não conta como falta, não entra no cálculo da meta por dia e não pede importação do USE.';
  const box = $('gf-lista'); box.replaceChildren(); let pend = 0;
  if (!r.lista.length) box.append(el('div', 'vazio', 'Nenhum feriado nos próximos meses.'));
  r.lista.forEach((f) => {
    const d = el('div', 'fer'), t = el('div', 't'), [rot, cls] = rotFer(f); if (!f.decisao) pend++;
    const b = el('b', '', isoBR(f.data).slice(0, 5) + ' ' + WD[new Date(f.data + 'T12:00:00').getDay()] + ' · ' + f.nome); b.append(el('span', 'st-fer ' + cls, rot)); t.append(b);
    t.append(el('span', '', f.padrao ? 'padrão de loja de shopping' : f.por ? 'confirmado por ' + f.por : f.base ? 'feriado oficial' : 'feriado da loja'));
    const bs = el('div', 'bs');
    [['ABRE', 'Abre'], ['FECHA', 'Não abre']].concat(f.base ? [['NAO', 'Não é feriado']] : [['APAGAR', 'Apagar']]).forEach(([k, txt]) => {
      const x = el('button', 'btn sm' + (f.decisao === k && !f.padrao ? ' on' : ''), txt);
      x.addEventListener('click', () => rodar('decidirFeriado', [S.token, $('g-loja').value, f.data, k, f.nome, ''], (r2) => { desenharFeriados(r2); toast('Feriado atualizado'); carregarPendencias(); rodar('escala', [S.token, $('g-loja').value], desenharEscala); }));
      bs.append(x);
    });
    d.append(t, bs); box.append(d);
  });
  $('gf-n').textContent = pend ? pend + ' a confirmar' : '';
}
$('gf-ok').addEventListener('click', () => {
  if (!$('gf-data').value || !$('gf-nome').value.trim()) { toast('Informe a data e o nome do feriado.'); return; }
  rodar('decidirFeriado', [S.token, $('g-loja').value, $('gf-data').value, $('gf-dec').value, $('gf-nome').value.trim(), ''], (r) => { $('gf-nome').value = ''; desenharFeriados(r); toast('Feriado adicionado 🎉'); rodar('escala', [S.token, $('g-loja').value], desenharEscala); });
});
$('gx-ok').addEventListener('click', () => rodar('salvarExcecao', [S.token, $('g-loja').value, $('gx-data').value, $('gx-nome').value, $('gx-st').value], (r) => { desenharEscala(r); toast('Exceção salva'); }));
// ---------- recados ----------
let REC_COM = null;
function abaMural(qual) { $('sg-mural').classList.toggle('on', qual === 'mural'); $('sg-rec').classList.toggle('on', qual === 'rec'); $('sg-cmn').classList.toggle('on', qual === 'cmn'); $('sg-con').classList.toggle('on', qual === 'con'); $('mu-area').classList.toggle('hide', qual !== 'mural'); $('rec-area').classList.toggle('hide', qual !== 'rec'); $('cmn-area').classList.toggle('hide', qual !== 'cmn'); $('con-area').classList.toggle('hide', qual !== 'con'); if (qual === 'rec') carregarRecados(); if (qual === 'cmn') carregarCmn(); if (qual === 'con') carregarConquistas(); }
$('sg-con').addEventListener('click', () => abaMural('con'));
// ---------- conquistas: medalhas em destaque ----------
let MED = null;
function gradeMedalhas(box, r) {
  box.replaceChildren();
  const ord = (l) => l.slice().sort((a, b) => (b.vezes > 0) - (a.vezes > 0) || ((b.prog ? b.prog[0] / b.prog[1] : 0) - (a.prog ? a.prog[0] / a.prog[1] : 0)));
  const vend = r.lista.filter((m) => !m.social), soc = r.lista.filter((m) => m.social);
  const lista = ord(vend).concat(soc.length ? [{ titulo: true }] : [], ord(soc));
  lista.forEach((m) => {
    if (m.titulo) { const t = el('div', 'sub', '💜 Conquistas da equipe · engajamento no app (não contam para prêmios)'); t.style.cssText = 'grid-column:1/-1;margin-top:10px'; box.append(t); return; }
    const d = el('div', 'medalha' + (m.vezes ? '' : ' off')); d.append(el('i', '', m.emoji), document.createTextNode(m.nome));
    if (m.niveis && m.vezes) d.append(el('sup', '', ['', '🥉', '🥈', '🥇'][Math.min(3, m.vezes)])); else if (m.vezes > 1) d.append(el('sup', '', '×' + m.vezes));
    if ((!m.vezes || (m.niveis && m.vezes < 3)) && m.prog) { const pb = el('div', 'pb'), i = el('i'); i.style.width = Math.min(100, m.prog[0] / m.prog[1] * 100) + '%'; pb.append(i); d.append(pb, el('small', '', m.prog[0] + '/' + m.prog[1])); }
    d.addEventListener('click', () => escolher(m.emoji + ' ' + m.nome, m.desc + (m.vezes ? ' · Você já ganhou' + (m.vezes > 1 ? ' ' + m.vezes + ' vezes' : '') + (m.quando ? ' (última: ' + m.quando.slice(0, 10) + ')' : '') : (m.prog ? ' · Seu progresso: ' + m.prog[0] + ' de ' + m.prog[1] + '.' : '') + ' Ainda não conquistada: bora!'), m.vezes ? [['📣 Compartilhar no mural ou status', 'pri', () => { fechar(); abrirCompartilhar({ emoji: m.emoji, mini: 'Minha medalha', titulo: m.nome, sub: m.desc || '', medalhas: [{ emoji: m.emoji, nome: m.nome }], texto: m.emoji + ' ' + primeiroNome(S.nome) + ' ganhou a medalha "' + m.nome + '"!' }); }]] : []));
    box.append(d);
  });
}
function chipMedalhas() {
  const t = $('t-user'); let c = $('t-med'); if (!MED || !t || !MED.lista.length) return;
  if (!c) { c = el('span', 'medchip'); c.id = 't-med'; c.addEventListener('click', () => { mudarAba('mural'); abaMural('con'); }); t.append(c); }
  c.textContent = '🏅 ' + MED.vezes;
  c.title = MED.total + ' de ' + MED.lista.length + ' medalhas';
}
function comemorar(novas) {
  if (!novas || !novas.length) return;
  if ($('caminho')) { comemorar.pend = (comemorar.pend || []).concat(novas); return; }
  try { navigator.vibrate && navigator.vibrate([100, 60, 100, 60, 400]); } catch (x) {}
  const m = novas[0], f = el('div'); f.id = 'festa';
  const cores = ['#6e2349', '#f2b01e', '#e8738a', '#1e7a46', '#7fb3e6', '#ff9f43'];
  for (let i = 0; i < 40; i++) { const c = el('i', 'cf'); c.style.left = Math.random() * 100 + '%'; c.style.background = cores[i % cores.length]; c.style.animationDuration = 2 + Math.random() * 2.5 + 's'; c.style.animationDelay = Math.random() * 0.8 + 's'; f.append(c); }
  const fc = el('div', 'fc'); fc.append(el('div', 'em', m.emoji), el('div', 'mini', novas.length > 1 ? novas.length + ' novas conquistas!' : 'Nova conquista!'), el('h3', '', m.nome), el('p', '', m.desc + (novas.length > 1 ? ' · E mais: ' + novas.slice(1).map((x) => x.emoji + ' ' + x.nome).join(', ') : '') + '.'));
  const sai = () => f.remove(); f.addEventListener('click', (ev) => { if (ev.target === f) sai(); });
  const bts = el('div'); bts.style.cssText = 'display:flex;flex-direction:column;gap:8px';
  const comp = el('button', 'btn pri big', '📣 Compartilhar com a equipe'), ok = el('button', 'btn big', 'Agora não'), ver = el('button', 'btn sm', 'Ver minhas medalhas');
  ver.style.cssText = 'margin:2px auto 0;border:0;background:none;color:var(--muted)';
  ok.addEventListener('click', sai); ver.addEventListener('click', () => { sai(); mudarAba('mural'); abaMural('con'); });
  comp.addEventListener('click', () => { sai(); abrirCompartilhar({ emoji: m.emoji, mini: m.premio ? 'Prêmio desbloqueado' : novas.length > 1 ? novas.length + ' novas conquistas' : 'Nova medalha', titulo: m.nome, sub: m.desc || '', medalhas: novas.map((x) => ({ emoji: x.emoji, nome: x.nome, premio: !!x.premio })), texto: m.emoji + ' ' + primeiroNome(S.nome) + ' ganhou a medalha "' + m.nome + '"!' }); });
  bts.append(comp, ok, ver); fc.append(bts); f.append(fc); document.body.append(f);
}
let MED_T = 0;
function checarMedalhas(cb, forcar) {
  if (!S) return;
  if (!forcar && MED && Date.now() - MED_T < 180000) { if (cb) setTimeout(() => cb(MED), 0); return; } // medalhas mudam pouco: reaproveita por 3 min (era 3–6 s no servidor a cada tela)
  google.script.run.withSuccessHandler((r) => { MED = r; MED_T = Date.now(); chipMedalhas(); desenharDiaPre(); comemorar((r.novosPremios || []).concat(r.novas || [])); if (cb) cb(r); }).withFailureHandler(() => {}).medalhas(S.token);
}
function carregarConquistas() {
  checarMedalhas((r) => { gradeMedalhas($('con-med'), r); $('con-n').textContent = r.lista.length ? r.total + ' de ' + r.lista.length : ''; $('con-med').parentNode.classList.toggle('hide', !r.lista.length); });
  rodar('conquistas', [S.token], (q) => {
    const rk = $('con-rank'); rk.replaceChildren();
    const mesL = q.ranking.filter((x) => x.mes > 0);
    if (!mesL.length) rk.append(el('div', 'vazio', 'Ninguém conquistou medalha neste mês ainda. Seja a primeira! 💪'));
    mesL.slice(0, 10).forEach((x, i) => { const d = el('div', 'rk' + (x.usuario === q.eu ? ' eu' : '')); d.append(el('div', 'po', ['🥇', '🥈', '🥉'][i] || String(i + 1)), avatar(x.foto, x.nome)); const w = el('div', 'who'); w.append(el('b', '', x.nome), el('span', '', x.loja)); const n = el('div', 'n', String(x.mes)); n.append(el('span', '', x.mes === 1 ? 'no mês' : 'no mês · ' + x.total + ' no total')); d.append(w, n); rk.append(d); });
    const rc = $('con-rec'); rc.replaceChildren();
    if (!q.recentes.length) rc.append(el('div', 'vazio', 'As conquistas da equipe aparecem aqui.'));
    q.recentes.forEach((x) => { const d = el('div', 'rk'); d.append(el('div', 'po', x.emoji), avatar(x.foto, x.nome)); const w = el('div', 'who'); w.append(el('b', '', x.nome + ' · ' + x.medalha), el('span', '', x.loja + ' · ' + x.quando)); d.append(w); rc.append(d); });
  });
}
// ---------- comunicados ----------
let CMN = [];
function carregarCmn() { if (S) google.script.run.withSuccessHandler(desenharCmn).withFailureHandler(() => {}).comunicados(S.token); }
function cartaoCmn(c, completo) {
  const d = el('div', 'cmn' + (c.lido ? ' lido' : '')); d.append(el('b', '', '📢 Comunicado · ' + c.autor + (c.loja === 'TODAS' ? ' · todas as lojas' : S.lojas.length > 1 ? ' · ' + c.loja : '')), el('p', '', c.texto), el('div', 'sub', c.quando));
  if (!c.lido) { const ok = el('button', 'btn ok sm', '✅ Li e entendi'); ok.style.marginTop = '8px'; ok.addEventListener('click', () => { const lb = el('div', 'sub', '✅ Leitura confirmada'); lb.style.marginTop = '8px'; ok.replaceWith(lb); toast('Leitura confirmada ✅'); rodar('lerComunicado', [S.token, c.id], (l) => desenharCmn(l), () => lb.replaceWith(ok)); }); d.append(ok); }
  if (completo && c.leram) {
    const lt = el('div', 'leit'); lt.append(el('span', 'ok', '✅ Leram (' + c.leram.length + '): ' + (c.leram.join(', ') || '—')), el('br'), el('span', 'no', '⏳ Faltam (' + c.faltam.length + '): ' + (c.faltam.join(', ') || 'ninguém 🎉'))); d.append(lt);
    if (c.podeEncerrar) { const en = el('button', 'btn sm', 'Encerrar comunicado'); en.style.marginTop = '8px'; en.addEventListener('click', () => rodar('encerrarComunicado', [S.token, c.id], (l) => { toast('Comunicado encerrado'); desenharCmn(l); })); d.append(en); }
  }
  return d;
}
function desenharCmn(l) {
  CMN = l || []; const top = $('cmn-top'); top.replaceChildren();
  CMN.filter((c) => !c.lido).slice(0, 2).forEach((c) => top.append(cartaoCmn(c, false)));
  $('sg-cmn').textContent = '📢 Comunicados' + (CMN.some((c) => !c.lido) ? ' •' : '');
  $('cmn-novo').classList.toggle('hide', !chefe());
  const ls = $('cmn-lista'); ls.replaceChildren();
  if (!CMN.length) ls.append(el('div', 'vazio', chefe() ? 'Nenhum comunicado ativo. Publique avisos importantes aqui: a equipe confirma a leitura.' : 'Nenhum comunicado no momento.'));
  CMN.forEach((c) => ls.append(cartaoCmn(c, true)));
}
$('sg-cmn').addEventListener('click', () => abaMural('cmn'));
$('cmn-ok').addEventListener('click', () => { $('cmn-ok').disabled = true; rodar('criarComunicado', [S.token, $('cmn-loja').value, $('cmn-txt').value], (l) => { $('cmn-ok').disabled = false; $('cmn-txt').value = ''; toast('Comunicado publicado 📢'); desenharCmn(l); }, () => { $('cmn-ok').disabled = false; }); });
$('sg-mural').addEventListener('click', () => abaMural('mural'));
$('sg-rec').addEventListener('click', () => abaMural('rec'));
function carregarRecados() {
  $('rec-conv').classList.add('hide'); $('rec-lista-box').classList.remove('hide'); REC_COM = null;
  const box = $('rec-lista'); box.replaceChildren(el('div', 'vazio', 'Carregando…'));
  rodar('recados', [S.token], (lst) => {
    box.replaceChildren(); let nl = 0;
    if (!lst.length) box.append(el('div', 'vazio', 'Nenhum recado ainda. Mande um "parabéns" para alguém da equipe! 💜'));
    lst.forEach((c) => { nl += c.naoLidos; const d = el('div', 'conv'); const w = el('div', 'who'); w.append(el('b', '', primeiroNome(c.nome) + (c.naoLidos ? ' • ' + c.naoLidos + ' nova' + (c.naoLidos > 1 ? 's' : '') : '')), el('span', '', (c.deMim ? 'Você: ' : '') + c.ultimo)); d.append(avatar(c.foto, c.nome), w); d.addEventListener('click', () => abrirConversa(c.usuario)); box.append(d); });
    $('rec-n').textContent = nl ? '(' + nl + ')' : '';
  });
}
function desenharConversa(c) {
  REC_COM = c.usuario; $('rec-lista-box').classList.add('hide'); $('rec-conv').classList.remove('hide'); $('rec-nome').textContent = primeiroNome(c.nome);
  const m = $('rec-msgs'); m.replaceChildren();
  if (!c.msgs.length) m.append(el('div', 'vazio', 'Escreva o primeiro recado para ' + primeiroNome(c.nome) + '.'));
  c.msgs.forEach((x) => { const b = el('div', 'bolha' + (x.deMim ? ' eu' : ''), x.texto); b.append(el('small', '', x.quando.slice(0, 16)));
    if (x.id) b.addEventListener('click', () => { const ops = []; if (x.deMim) ops.push(['Apagar para todos', 'bad', () => { fechar(); rodar('apagarRecado', [S.token, x.id, true], (c2) => { desenharConversa(c2); toast('Recado apagado 🗑'); }); }]);
      ops.push(['Apagar só para mim', x.deMim ? '' : 'bad', () => { fechar(); rodar('apagarRecado', [S.token, x.id, false], (c2) => { desenharConversa(c2); toast('Recado apagado 🗑'); }); }]);
      escolher('Apagar recado?', '"' + x.texto.slice(0, 60) + (x.texto.length > 60 ? '…' : '') + '"', ops); });
    m.append(b); });
  setTimeout(() => m.lastChild && m.lastChild.scrollIntoView({ block: 'end' }), 50);
}
function abrirConversa(u) { rodar('conversa', [S.token, u], desenharConversa); }
$('rec-voltar').addEventListener('click', carregarRecados);
$('rec-limpar').addEventListener('click', () => { if (!REC_COM) return; const quem = REC_COM; escolher('Apagar esta conversa?', 'Some só para você. A outra pessoa continua vendo.', [['Apagar conversa', 'bad', () => { fechar(); rodar('limparConversa', [S.token, quem], () => { carregarRecados(); toast('Conversa apagada 🗑'); }); }]]); });
const enviarRec = () => { const t = $('rec-txt').value.trim(); if (!t || !REC_COM) return; $('rec-env').disabled = true; rodar('enviarRecado', [S.token, REC_COM, t], (c) => { $('rec-env').disabled = false; $('rec-txt').value = ''; desenharConversa(c); toast('Recado enviado 💌'); }, () => { $('rec-env').disabled = false; }); };
$('rec-env').addEventListener('click', enviarRec);
$('rec-txt').addEventListener('keydown', (e) => { if (e.key === 'Enter') enviarRec(); });
$('rec-novo').addEventListener('click', () => rodar('pessoas', [S.token], (ps) => {
  $('sh-t').textContent = 'Mandar recado para…'; $('sh-s').textContent = 'Escolha a pessoa';
  const o = $('sh-o'); o.replaceChildren();
  ps.forEach((p) => { const d = el('div', 'conv'); const w = el('div', 'who'); w.append(el('b', '', primeiroNome(p.nome)), el('span', '', p.loja + (p.cargo !== 'VENDEDORA' ? ' · ' + p.cargo.toLowerCase() : ''))); d.append(avatar(p.foto, p.nome), w); d.addEventListener('click', () => { fechar(); desenharConversa({ usuario: p.usuario, nome: p.nome, msgs: [] }); abrirConversa(p.usuario); }); o.append(d); });
  const c = el('button', 'btn big', 'Cancelar'); c.addEventListener('click', fechar); o.append(c);
  $('sheet').classList.remove('hide');
}));
// ---------- avisos (sininho) ----------
let AV_N = null;
function checarAvisos() {
  if (!S) return;
  google.script.run.withSuccessHandler((n) => {
    $('sino-n').textContent = n; $('sino-n').classList.toggle('hide', !n);
    if (AV_N != null && n > AV_N) { try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (x) {} toast('🔔 Você tem novidade! Toque no sininho.'); }
    AV_N = n;
  }).withFailureHandler(() => {}).contAvisos(S.token);
}
setInterval(() => { if (!document.hidden) checarAvisos(); }, 30000);
$('b-sino').addEventListener('click', () => rodar('avisos', [S.token], (lst) => {
  AV_N = 0; $('sino-n').classList.add('hide');
  $('sh-t').textContent = 'Avisos'; $('sh-s').textContent = lst.length ? 'Toque para abrir' : '';
  const o = $('sh-o'); o.replaceChildren();
  if (!lst.length) o.append(el('div', 'vazio', 'Nenhum aviso por enquanto.'));
  lst.forEach((a) => { const d = el('div', 'aviso' + (a.lido ? '' : ' novo')); d.append(document.createTextNode(a.texto), el('span', '', a.quando)); d.addEventListener('click', () => { fechar(); if (a.tipo === 'auditoria') { abrirAuditoria(a.ref || ''); return; } if (a.tipo === 'pdesc') { abrirDescontos(a.ref || ''); return; } if (a.tipo === 'furo' || a.tipo === 'trocas') { abrirAuditoria(); return; } if (a.tipo === 'sacolas') { abrirSacolas(); return; } if (a.tipo === 'saude') { abrirCheckup(); return; } if (a.tipo === 'recordacao') { abrirPerfil(S.usuario); return; } if (a.tipo === 'produto_quente') { abrirQuentes(); return; } if (a.tipo === 'avaliacao_baixa') { if (chefe()) verResultados(); else mudarAba(casaAba_()); return; } if (a.tipo === 'reuniao' || a.tipo === 'plano' || a.tipo === 'resumo') { mudarAba(chefe() ? 'ini' : 'dia'); return; } if (a.tipo === 'premio') { if (S.cargo === 'ADMIN') { mudarAba('gest'); setTimeout(() => abaGest('pre'), 50); } else { if (S.cargo === 'VENDEDORA') mudarAba('meta'); else if (S.cargo === 'ESTOQUISTA') mudarAba('mural'); else verResultados(); setTimeout(() => $('m-pre-box').scrollIntoView({ behavior: 'smooth' }), 400); } return; } if (a.tipo === 'rh') { abrirMeuRH(); return; } if (a.tipo === 'ata') { abrirAtas(a.ref || ''); return; } if (a.tipo === 'bh' && chefe()) { mudarAba('gest'); setTimeout(() => abaGest('bh'), 50); return; } if (a.tipo === 'saida') { mudarAba('fila'); return; } if (a.tipo === 'entradas') { mudarAba('est'); setTimeout(() => abrirEntradas(a.ref || ''), 300); return; } if (a.tipo === 'repo') { mudarAba('est'); setTimeout(() => abrirReposicao(true), 300); return; } if (a.tipo === 'conferencia' && chefe()) { mudarAba('ini'); setTimeout(abrirConferencia, 600); return; } if (a.tipo === 'tarefa') { mudarAba(chefe() ? 'ini' : 'dia'); setTimeout(() => { const ck = $('ck'); if (ck) { ck.open = true; ck.scrollIntoView({ behavior: 'smooth', block: 'center' }); } }, 400); return; } if (a.tipo === 'fechamento') { const lj = (S.lojas && S.lojas[0]) || S.loja; fechamento(lj, a.ref || ''); return; } if (a.tipo === 'rhadm') { RH_SEL = a.ref || ''; mudarAba('gest'); setTimeout(() => abaGest('rh'), 50); return; } if (a.tipo === 'lembrete') { try { localStorage.removeItem('amorata_push_x'); } catch (e) {} exigirApp(false); mudarAba(chefe() ? 'ini' : 'dia'); setTimeout(() => { desenharPush(); const pc = $('push-card'); if (pc) pc.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 500); return; } if (a.tipo === 'desejo') { mudarAba(casaAba_()); setTimeout(() => { $('cart').open = true; $('cart').scrollIntoView({ behavior: 'smooth' }); }, 300); return; } mudarAba('mural'); if (a.tipo === 'recado') { abaMural('rec'); abrirConversa(a.ref); } else { if (a.ref && /mencao|comentario|conquista|curtida/.test(a.tipo)) { MU_FOCO = a.ref; $('mu-loja').value = 'TODAS'; } abaMural('mural'); } }); o.append(d); });
  const c = el('button', 'btn big', 'Fechar'); c.addEventListener('click', fechar); o.append(c);
  $('sheet').classList.remove('hide'); blocoNotif(o);
}));
// dentro do sininho: situação das notificações deste aparelho + botão para ativar
const iosVer = () => { const m = navigator.userAgent.match(/OS (\d+)[_.](\d+)/); return m ? m[1] + '.' + m[2] : ''; };
const msgIOSVelho = () => 'O iPhone só recebe notificações de app a partir do iOS 16.4' + (iosVer() ? ' (este está no iOS ' + iosVer() + ')' : '') + '. Atualize em Ajustes › Geral › Atualização de Software e depois abra o app de novo para ativar.';
async function blocoNotif(o) {
  const box = el('div', 'card'); box.style.cssText = 'margin:0 0 10px;padding:12px'; box.append(el('div', 'sub', '🔔 Verificando as notificações deste aparelho…')); o.prepend(box);
  const st = HOSPEDADO ? await pushSit() : 'oficial';
  box.replaceChildren();
  if (st === 'ok') { box.style.background = '#e9f6ee'; box.append(el('div', 'sub', '🔔 Notificações ativas neste aparelho ✅')); return; }
  box.style.background = '#fff4ec';
  if (st === 'oficial') { box.append(el('b', '', '🔕 Notificações desligadas'), el('div', 'sub', 'Abra o app pelo endereço oficial para receber os avisos no celular: ' + URL_SITE)); return; }
  if (st === 'falha') { box.append(el('b', '', '🔕 Este celular não aceitou as notificações'), el('div', 'sub', MSG_PUSH_FALHA)); const tb = el('button', 'btn pri', '🔔 Tentar de novo'); tb.style.cssText = 'margin-top:8px;width:100%'; tb.addEventListener('click', async () => { tb.disabled = true; try { await assinarPush(); toast('Notificações ativadas 🔔'); } catch (e) { toast(e.message === 'falha_servico' ? 'Ainda não deu. Siga as dicas acima.' : (e.message || 'Não consegui ativar.')); } tb.disabled = false; }); box.append(tb); return; }
  if (st === 'sem' && ehIOS() && instalado()) { box.append(el('b', '', '🔕 Este iPhone precisa de atualização'), el('div', 'sub', msgIOSVelho())); return; }
  if (st === 'sem') { box.append(el('b', '', '🔕 Notificações desligadas'), el('div', 'sub', ehIOS() && !instalado() ? 'No iPhone, primeiro coloque o app na tela inicial: Compartilhar ⬆️ › "Adicionar à Tela de Início". Depois abra pelo ícone e ative aqui.' : 'Este navegador não recebe notificações. Use o app instalado no celular.')); return; }
  if (st === 'bloqueado') { box.append(el('b', '', '🔕 Notificações bloqueadas'), el('div', 'sub', ehIOS() ? 'Abra os Ajustes do iPhone › Notificações › Amorata Equipe e ligue "Permitir Notificações".' : ehCelular() ? 'Toque no ícone ⚙️/🔒 ao lado do endereço (ou segure o ícone do app › ⓘ) › Notificações › Permitir.' : 'Clique no cadeado 🔒 ao lado do endereço › Notificações › Permitir.')); }
  else box.append(el('b', '', '🔕 Você ainda não recebe os avisos no celular'), el('div', 'sub', 'Ative para saber na hora quando for a sua vez na fila, quando chegar a peça da sua cliente e os recados da equipe.'));
  const bt = el('button', 'btn pri', st === 'bloqueado' ? 'Já liberei' : '🔔 Ativar notificações'); bt.style.cssText = 'margin-top:8px;width:100%';
  bt.addEventListener('click', async () => { bt.disabled = true; bt.textContent = 'Ativando…'; try { await assinarPush(); toast('Notificações ativadas 🔔'); try { desenharPush(); } catch (e) {} } catch (e) { toast(e.message === 'bloqueado' ? 'As notificações estão bloqueadas. Siga o passo acima.' : (e.message || 'Não consegui ativar.')); } box.remove(); blocoNotif(o); });
  box.append(bt);
}
ativarMencao($('mu-txt'));
$('mu-ok').addEventListener('click', () => {
  const tx = $('mu-txt').value.trim(); if (!tx && !MU_FOTO && !MU_VIDEO) { toast('Escreva algo ou escolha uma foto 🙂'); return; }
  $('mu-ok').disabled = true; $('mu-ok').textContent = MU_VIDEO ? 'Enviando o vídeo… (pode levar 1 minuto)' : 'Publicando…';
  rodar(MU_VIDEO ? 'postarVideo' : 'postarConquista', MU_VIDEO ? [S.token, MU_TIPO, tx, MU_VIDEO.b64, MU_VIDEO.mime, MU_VIDEO.capa, mencoesDe($('mu-txt')), BP_TIPOS[MU_TIPO] ? $('mu-res').value : ''] : [S.token, MU_TIPO, tx, MU_FOTO, mencoesDe($('mu-txt')), BP_TIPOS[MU_TIPO] ? $('mu-res').value : ''], (r) => { MU_VIDEO = null; muThumbs_();
    limparMencoes($('mu-txt'));
    $('mu-ok').disabled = false; $('mu-ok').textContent = 'Publicar no mural'; $('mu-txt').value = ''; $('mu-comp').open = false; MU_FOTO = null; MU_VIDEO = null; muThumbs_(); $('mu-foto').value = ''; $('mu-res').value = '';
    toast('Publicado! A equipe vai ver 🎉'); $('mu-loja').value = 'TODAS'; desenharMural(r);
  }, () => { $('mu-ok').disabled = false; $('mu-ok').textContent = 'Publicar no mural'; });
});
$('p-loja').addEventListener('change', carregarProdutos);
// 🔥 novidades vendendo bem (ADMIN): card no estilo da meta batida + sugestão de reposição por tamanho
function abrirQuentes() {
  abrirDet('🔥 Novidades vendendo bem', (b) => {
    const st = el('div', 'sub', 'Calculando… (busca as entradas e as vendas das últimas 3 semanas no USE)'); b.append(st);
    const pinta = (r) => {
      b.replaceChildren(); if (!r.lista.length) { b.append(el('div', 'card', '✨ Nenhuma peça nova (chegou há até 21 dias) está girando acima do normal agora. O app confere todo dia depois das 11h e avisa aqui.')); return; }
      const img = el('img'); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(r.svg); img.alt = 'Card novidades vendendo bem'; img.style.cssText = 'width:100%;max-width:420px;display:block;margin:0 auto;border-radius:18px;box-shadow:0 6px 20px rgba(0,0,0,.15)';
      const bar = el('div', 'filtros'); bar.style.cssText = 'justify-content:center;margin:12px 0';
      const sh = el('button', 'btn pri', '📤 Compartilhar imagem'); sh.addEventListener('click', () => svgParaPng_(r.svg, 'novidades-vendendo-bem.png'));
      const rf = el('button', 'btn', '↻ Recalcular agora'); rf.addEventListener('click', () => { b.replaceChildren(st); rodar('produtosQuentes', [S.token, true], pinta); });
      bar.append(sh, rf); b.append(img, bar, el('div', 'sub', 'Critério: chegou de fornecedor há até 21 dias, vendeu 6 peças ou mais e já vendeu 35% do que tinha (ou o estoque dura até 10 dias). Reposição sugerida: o suficiente para mais 3 semanas no ritmo atual. Atualizado ' + r.quando + '.'));
      r.lista.forEach((x) => { const c = el('div', 'card'); c.style.marginTop = '8px';
        c.append(el('b', '', x.nome), el('div', 'sm', 'ref ' + x.ref + ' · chegou ' + isoBR(x.chegou).slice(0, 5) + ' (' + x.dias + (x.dias === 1 ? ' dia' : ' dias') + ') · ' + x.fornecedor),
          el('div', '', '🛍️ vendeu ' + x.vendeu + ' de ' + (x.vendeu + x.estoque) + ' (' + Math.round(x.giro * 100) + '%) · 📦 estoque ' + x.estoque + (x.dura != null ? ' · dura ~' + Math.max(1, Math.round(x.dura)) + ' dias' : '')),
          el('div', 'sm', Object.keys(x.lojas).map((l) => l + ' ' + x.lojas[l]).join(' · ')));
        if (x.repor) c.append(el('div', 'aviso-meta', '💡 Repor ~' + x.repor + ' peças: ' + x.porTam.map((p) => p.t + ' ' + p.sugerir + (p.zerado ? ' (zerado)' : '')).join(' · ')));
        b.append(c); });
    };
    rodar('produtosQuentes', [S.token, false], pinta, (e) => st.textContent = '⚠️ ' + ((e && e.message) || 'erro'));
  });
}
function svgParaPng_(svg, nome) {
  const im = new Image(); im.onload = () => { const cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1920; cv.getContext('2d').drawImage(im, 0, 0, 1080, 1920);
    cv.toBlob((bl) => { if (!bl) { toast('Não deu para gerar a imagem.'); return; } const f = new File([bl], nome, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f], title: 'Novidades vendendo bem' }).catch(() => {});
      else { const a = document.createElement('a'); a.href = URL.createObjectURL(bl); a.download = nome; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000); } }, 'image/png'); };
  im.onerror = () => toast('Não deu para gerar a imagem.'); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}
// ADMIN: relação de todos os produtos vendidos no período, com filtros por tipo, marca e nome
let PV = null;
function montarVendidosAdm_() {
  let box = $('pv-box'); if (!S || S.cargo !== 'ADMIN') { if (box) box.remove(); return; } if (box) return;
  box = el('div', 'card'); box.id = 'pv-box'; box.style.marginTop = '10px'; $('p-filtro-box').after(box);
  const bq = el('button', 'btn pri', '🔥 Novidades vendendo bem'); bq.style.cssText = 'width:100%;margin-bottom:10px'; bq.addEventListener('click', abrirQuentes); box.append(bq);
  const t = el('b', '', '🧾 Todos os produtos vendidos'); box.append(t, el('div', 'sub', 'Tudo o que saiu no caixa (USE) no período, de todas as lojas ligadas à API.'));
  const f1 = el('div', 'filtros'); f1.style.marginTop = '8px';
  const per = el('select'); [['hoje', 'Hoje'], ['ontem', 'Ontem'], ['7', 'Últimos 7 dias'], ['mes', 'Mês atual'], ['mes_ant', 'Mês anterior'], ['custom', 'Personalizado…']].forEach(([v, t2]) => per.append(new Option(t2, v))); per.value = 'mes';
  const lj = el('select'); lj.append(new Option('Todas as lojas', 'TODAS')); (S.lojas && S.lojas.length > 1 ? S.lojas : ['Cerâmica', 'Via Verde', 'Cruzeiro do Sul', 'Via Norte', 'Sumaúma']).filter((l) => l !== 'TODAS').forEach((l) => lj.append(new Option(l, l)));
  f1.append(per, lj);
  const f2 = el('div', 'filtros hide'); const d1 = el('input'), d2 = el('input'); d1.type = d2.type = 'date'; f2.append(d1, d2); f2.style.marginTop = '6px';
  const f3 = el('div', 'filtros'); f3.style.marginTop = '6px'; const tp = el('select'), mc = el('select'), q = el('input'); q.placeholder = '🔎 nome ou referência'; q.type = 'search'; f3.append(tp, mc);
  const res = el('div'); res.style.marginTop = '8px';
  box.append(f1, f2, f3, q, res); q.style.marginTop = '6px'; q.style.width = '100%';
  const periodo = () => { const h = diaISO(0), m = h.slice(0, 8) + '01';
    if (per.value === 'hoje') return [h, h]; if (per.value === 'ontem') return [diaISO(-1), diaISO(-1)]; if (per.value === '7') return [diaISO(-6), h]; if (per.value === 'mes') return [m, h];
    if (per.value === 'mes_ant') { const d = new Date(m + 'T12:00:00'); d.setDate(0); const fim = d.toISOString().slice(0, 10); return [fim.slice(0, 8) + '01', fim]; }
    return [d1.value || m, d2.value || h]; };
  const opts = (sel, rot, lista, atual) => { sel.replaceChildren(new Option(rot, '')); lista.forEach((x) => sel.append(new Option(x, x))); sel.value = lista.indexOf(atual) >= 0 ? atual : ''; sel.classList.toggle('hide', !lista.length); };
  const nrm = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const desenha = () => {
    if (!PV) return; const nrm = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim(); const tq = nrm(q.value || ''), it = PV.itens.filter((x) => (!tp.value || x.tipo === tp.value) && (!mc.value || x.marca === mc.value) && (!tq || nrm(x.nome + ' ' + x.ref).indexOf(tq) >= 0));
    const tot = it.reduce((a, x) => [a[0] + x.qtde, a[1] + x.valor], [0, 0]);
    res.replaceChildren(el('div', 'sm', it.length + ' produtos · ' + tot[0] + ' peças · ' + rs(tot[1]) + (PV.semApi.length ? ' · sem API: ' + PV.semApi.join(', ') : '')));
    const sig = (l) => ({ 'Cerâmica': 'CER', 'Via Verde': 'VV', 'Cruzeiro do Sul': 'CZS', 'Via Norte': 'VN', 'Sumaúma': 'SUM' })[l] || l;
    // lista em cartões (cabe na largura do celular, sem rolar para o lado)
    const bd = el('div', 'pv-lista'); let mx = 300;
    const linha = (x) => { const c = el('div', 'pv-it'), l1 = el('div', 'pv-l1'); l1.append(el('b', '', x.nome), el('span', 'pv-q', x.qtde + (x.qtde === 1 ? ' pç' : ' pçs')));
      const det = [x.ref ? 'ref ' + x.ref : '', x.tipo, x.marca].filter(Boolean).join(' · '), tm = Object.keys(x.tams).map((t) => t + ' ' + x.tams[t]).join(' · ');
      const l3 = el('div', 'pv-l3'); l3.append(el('span', '', rs(x.valor)), el('span', '', Object.keys(x.lojas).map((l) => sig(l) + ' ' + x.lojas[l]).join(' · ')));
      c.append(l1, el('div', 'pv-l2', det + (tm ? ' · tam ' + tm : '')), l3); return c; };
    it.slice(0, mx).forEach((x) => bd.append(linha(x))); res.append(bd);
    if (it.length > mx) { const mais = el('button', 'btn sm', 'Mostrar todos (' + it.length + ')'); mais.addEventListener('click', () => { it.slice(mx).forEach((x) => bd.append(linha(x))); mais.remove(); }); res.append(mais); }
  };
  const carregar = () => { const [a, b] = periodo(); res.replaceChildren(el('div', 'sub', 'Buscando as vendas no USE… (períodos longos levam alguns segundos)'));
    rodar('produtosVendidos', [S.token, lj.value, a, b], (r) => { PV = r; r.itens.forEach((x) => { x.tipo = (String(x.nome || '').toUpperCase().split(/\s+/).find((w) => w && !/^\d+$/.test(w)) || '').replace(/[^A-ZÀ-Ú]/g, ''); }); r.tipos = [...new Set(r.itens.map((x) => x.tipo).filter(Boolean))].sort(); opts(tp, 'Todos os tipos', r.tipos, tp.value); opts(mc, 'Todas as marcas', r.marcas, mc.value); t.textContent = '🧾 Todos os produtos vendidos · ' + isoBR(r.de).slice(0, 5) + (r.de !== r.ate ? ' a ' + isoBR(r.ate).slice(0, 5) : ''); desenha(); }, (e) => res.replaceChildren(el('div', 'aviso-meta', '⚠️ ' + ((e && e.message) || 'erro')))); };
  per.addEventListener('change', () => { f2.classList.toggle('hide', per.value !== 'custom'); if (per.value !== 'custom') carregar(); });
  [d1, d2].forEach((x) => x.addEventListener('change', () => { if (d1.value && d2.value) carregar(); })); lj.addEventListener('change', carregar);
  [tp, mc].forEach((x) => x.addEventListener('change', desenha)); q.addEventListener('input', desenha);
  carregar();
}
function carregarProdutos() {
  try { montarVendidosAdm_(); } catch (e) {}
  $('p-tit').textContent = 'Carregando…';
  rodar('produtos', [S.token, $('p-loja').value], (r) => {
    const fim = (d) => (d || '').split('-').reverse().join('/');
    $('p-imp').classList.toggle('hide', !r.podeImportar);
    if (!r.de && !r.resumo.estoque) { $('p-tit').textContent = 'Ainda não há dados de produtos para esta loja.'; ['p-top', 'p-ac', 'p-par'].forEach((i) => $(i).replaceChildren()); $('p-kpis').replaceChildren(); $('p-alerta').replaceChildren(); return; }
    $('p-tit').textContent = 'Vendas de ' + fim(r.de) + ' a ' + fim(r.ate) + ' (' + r.dias + ' dias) · estoque de ' + fim(r.dataEstoque);
    const R = r.resumo, kp = (v, l) => { const d = el('div', 'kpi'); d.append(el('div', 'v', v), el('div', 'l', l)); return d; };
    $('p-kpis').replaceChildren(kp(String(R.pecas), 'peças vendidas'), kp(String(R.estoque), 'peças em estoque'), kp(R.cobertura == null ? '—' : Math.round(R.cobertura) + ' dias', 'o estoque dura'),
      kp(rs(R.estoqueCusto), 'estoque (custo)'), kp(rs(R.paradoCusto), 'parado sem venda'), kp(String(R.perdasFalta), 'perdas na fila por falta de tamanho'));
    const al = $('p-alerta'); al.replaceChildren();
    if (r.acabando.length) al.append(el('div', 'motiva', '📦 ' + r.acabando.length + ' modelos que vendem bem estão acabando. Veja abaixo e avise a compra.'));
    const linha = (tb, arr, f) => { const t = $(tb); t.replaceChildren(); if (!arr.length) { const tr = el('tr'); const td = el('td', 'vazio', 'Nada por aqui.'); td.colSpan = 4; tr.append(td); t.append(tr); } arr.forEach((x) => { const tr = el('tr'); f(x).forEach((v, i) => tr.append(el('td', i && typeof v !== 'object' && i < 3 ? 'n' : '', v))); t.append(tr); }); };
    const dura = (c) => (c == null ? '—' : c > 90 ? '90+ dias' : Math.round(c) + ' dias');
    linha('p-top', r.vendidos, (x) => [x.modelo, String(x.qtde), String(x.saldo), dura(x.cobertura)]);
    linha('p-ac', r.acabando, (x) => [x.modelo, String(x.qtde), String(x.saldo), x.faltam.join(', ') || '—']);
    linha('p-par', r.parados, (x) => [x.modelo, String(x.saldo), rs(x.estCusto)]);
    $('p-ac-n').textContent = r.acabando.length || '';
    $('p-nota').textContent = '"Dura" = estoque ÷ média vendida por dia. Acabando = vendeu 3+ peças e dura menos de 14 dias. ' + (r.atualizado ? 'Última importação: ' + r.atualizado + '.' : '');
  });
}
// importação de arquivos exportados do USE (lido no próprio celular/computador)
let IMP = null;
const COLS = {
  vendas_produto: [['modelo', /descri|produto|refer/], ['tamanho', /^tam|grade/], ['qtde', /qtd|quant/], ['valor', /total|valor|vend|pre[cç]o/], ['custo', /custo|compra/]],
  estoque: [['modelo', /descri|produto|refer/], ['tamanho', /^tam|grade/], ['saldo', /saldo|estoque|qtd|quant/], ['custo', /custo|compra/]],
  descontos: [['loja', /loja/], ['vendido', /total|valor|vend/], ['desconto', /desc/], ['custo', /custo|compra/]],
};
const nrmH = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const numBR = (v) => { if (typeof v === 'number') return v; const s = String(v || '').replace(/[R$\s]/g, ''); return Number(s.indexOf(',') >= 0 || /^\d{1,3}(\.\d{3})+$/.test(s) ? s.replace(/\./g, '').replace(',', '.') : s) || 0; };
function lerArquivo(file) {
  $('imp-prev').textContent = 'Lendo o arquivo…'; $('imp-ok').classList.add('hide'); IMP = null;
  const go = () => {
    const fr = new FileReader();
    fr.onload = () => {
      try {
        const wb = XLSX.read(new Uint8Array(fr.result), { type: 'array' });
        const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: true, defval: '' });
        const tipo = $('imp-tipo').value, cols = COLS[tipo];
        let hi = -1, map = null;
        for (let i = 0; i < Math.min(rows.length, 30) && hi < 0; i++) {
          const hs = rows[i].map(nrmH); const m = {};
          cols.forEach(([k, re]) => { const j = hs.findIndex((h, jj) => h && re.test(h) && !Object.values(m).includes(jj) && (k === 'desconto' ? !/descri/.test(h) : !/desconto/.test(h))); if (j >= 0) m[k] = j; });
          if (Object.keys(m).length >= cols.length - 1 && m[cols[0][0]] != null) { hi = i; map = m; }
        }
        if (hi < 0) throw new Error('Não reconheci as colunas. Confira se escolheu o tipo certo de arquivo.');
        const linhas = rows.slice(hi + 1).filter((r) => String(r[map[cols[0][0]]] || '').trim() && !/^total/i.test(String(r[map[cols[0][0]]]))).map((r) => cols.map(([k], i) => (i === 0 || (tipo !== 'descontos' && i === 1) ? String(r[map[k]] == null ? '' : r[map[k]]).trim() : numBR(r[map[k]]))));
        IMP = { tipo: tipo, linhas: linhas, nome: file.name };
        $('imp-prev').innerHTML = '';
        $('imp-prev').append(el('div', '', linhas.length + ' linhas encontradas. Colunas: ' + cols.map(([k]) => k + (map[k] == null ? ' (não encontrada)' : ' = "' + rows[hi][map[k]] + '"')).join(', ')));
        linhas.slice(0, 3).forEach((l) => $('imp-prev').append(el('div', '', '• ' + l.join(' | '))));
        $('imp-ok').classList.remove('hide');
      } catch (e) { $('imp-prev').textContent = e.message; }
    };
    fr.readAsArrayBuffer(file);
  };
  if (window.XLSX) go(); else { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'; s.onload = go; s.onerror = () => { $('imp-prev').textContent = 'Não consegui carregar o leitor de Excel. Verifique a internet.'; }; document.head.append(s); }
}
$('imp-arq').addEventListener('change', (e) => { if (e.target.files[0]) lerArquivo(e.target.files[0]); });
$('imp-tipo').addEventListener('change', () => { const f = $('imp-arq').files[0]; if (f) lerArquivo(f); });
$('imp-ok').addEventListener('click', () => {
  if (!IMP) return; $('imp-ok').disabled = true; $('imp-prev').textContent = 'Enviando…';
  rodar('importar', [S.token, IMP.tipo, $('imp-loja').value, IMP.linhas, $('imp-de').value.trim(), $('imp-ate').value.trim(), IMP.nome], (r) => {
    $('imp-ok').disabled = false; $('imp-ok').classList.add('hide'); $('imp-arq').value = ''; IMP = null;
    $('imp-prev').textContent = '✅ ' + r.linhas + ' linhas importadas para ' + r.loja + '.'; toast('Dados atualizados!'); carregarProdutos();
  }, (e) => { $('imp-ok').disabled = false; $('imp-prev').textContent = '⚠️ Não importou: ' + amigavel((e && e.message) || String(e)); });
});
$('i-loja').addEventListener('change', carregarInicio); prepPer('i', carregarInicio);
$('tab-meta').addEventListener('click', () => mudarAba('meta'));
$('m-loja').addEventListener('change', carregarMetas); prepPer('m', carregarMetas);
$('tab-fila').addEventListener('click', () => mudarAba('fila'));
$('tab-rel').addEventListener('click', () => mudarAba('rel'));
prepPer('f', carregarRel);
$('f-loja').addEventListener('change', carregarRel);
// ---------- números que cabem na caixa ----------
function caber() {
  document.querySelectorAll('.kpi .v, .meta-card .big').forEach((e) => {
    if (!e.clientWidth) return;
    e.style.fontSize = '';
    let fs = parseFloat(getComputedStyle(e).fontSize), n = 0;
    while (e.scrollWidth > e.clientWidth + 1 && fs > 12 && n++ < 30) { fs -= 1; e.style.fontSize = fs + 'px'; }
  });
}
let _cb = 0; const pedirCaber = () => { cancelAnimationFrame(_cb); _cb = requestAnimationFrame(caber); };
new MutationObserver(pedirCaber).observe(document.body, { childList: true, subtree: true, characterData: true });
window.addEventListener('resize', pedirCaber);

// ---------- modo tablet ----------
let T = null, TE = null, tOcup = false, tPoll = null, tPollX = null, wake = null;
try { T = JSON.parse(localStorage.getItem('amorata_tablet') || 'null'); } catch (e) {}
function trodar(fn, args, ok) {
  google.script.run.withSuccessHandler(ok).withFailureHandler((e) => {
    const m = (e && e.message) || String(e); tOcup = false; try { regFim_(); } catch (x) {}
    if (/TABLET_INVALIDO/.test(m)) { tabletDesligar(true); toast('O modo tablet foi desligado. A gerente precisa entrar e ligar de novo.'); return; }
    if (/FORA_DA_VEZ/.test(m)) { try { toast('A fila mudou agora há pouco. Confira de quem é a vez e toque de novo.'); } catch (x) {} return; }
    toast(m);
  })[fn].apply(null, args);
}
function ligarTablet() {
  escolher('Usar como tablet da loja', 'Este aparelho vai ficar fixo na loja ' + loja + ', mostrando a fila para todas. Cada consultora toca no próprio nome para entrar na fila, atender e encerrar. Ele continua conectado sem precisar de senha até alguém tocar em "Sair do tablet".', [
    ['Ligar modo tablet', 'pri', () => { fechar(); rodar('criarTablet', [S.token, loja], (t) => {
      T = t; try { localStorage.setItem('amorata_tablet', JSON.stringify(T)); localStorage.removeItem('amorata_fila'); } catch (e) {}
      S = null; clearInterval(timerPoll); abrirTablet();
    }); }],
  ]);
}
function abrirTablet() {
  document.body.classList.remove('fila-v');
  document.body.classList.add('tab-on');
  $('v-login').classList.add('hide'); $('v-app').classList.add('hide'); $('v-tab').classList.remove('hide');
  $('tb-logo').src = document.querySelector('#v-login img').src;
  $('tb-loja').textContent = T.loja;
  tAtualizar(); tExtras(); tRelogio(); trodar('tabletChecklist', [T.chave], tCk);
  clearInterval(tPoll); tPoll = setInterval(() => { if (!document.hidden) tAtualizar(); }, 5000);
  clearInterval(tPollX); tPollX = setInterval(() => { if (!document.hidden) tExtras(); }, 180000);
  manterAceso();
}
async function manterAceso() { try { if ('wakeLock' in navigator && !wake) { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => { wake = null; }); } } catch (e) {} }
function tabletDesligar(semServidor) {
  const k = T && T.chave; T = null; TE = null; clearInterval(tPoll); clearInterval(tPollX);
  try { localStorage.removeItem('amorata_tablet'); } catch (e) {}
  if (k && !semServidor) google.script.run.withFailureHandler(() => {}).sairTablet(k);
  document.body.classList.remove('tab-on'); $('v-tab').classList.add('hide'); $('v-login').classList.remove('hide');
}
function tAtualizar() { if (!T || tOcup) return; trodar('tabletEstado', [T.chave], tDesenhar); }
function tExtras() { if (T) trodar('tabletExtras', [T.chave], tDesenharX); }
function tFazer(tipo, p, dados, msg) {
  if (tOcup) { try { navigator.vibrate && navigator.vibrate(20); } catch (e) {} return; } // toque duplo no tablet não cria outro atendimento
  tOcup = true; fechar(); regAviso_((REG_TXT[tipo] || 'Registrando…').replace('…', '') + ' · ' + primeiroNome(p.nome) + '…');
  trodar('tabletAcao', [T.chave, tipo, p.usuario, dados || {}], (e) => { tOcup = false; tDesenhar(e); regAviso_(e && e.repetido ? '✅ Já estava registrado' : '✅ Pronto!', true); const t = typeof msg === 'function' ? msg(e) : msg; if (t) toast(t); });
}
const tMotivo = (lista, titulo, sub, fn) => escolher(titulo, sub, T.motivos[lista].map((m) => [m, '', () => fn(m)]));
function tAtender(p, i) {
  if (i === 0) tFazer('atender', p, null, 'Bom atendimento, ' + primeiroNome(p.nome) + '! 😊');
  else tMotivo('foraDaVez', 'Atender fora da vez', primeiroNome(p.nome) + ' não é a próxima. Qual o motivo?', (m) => tFazer('atender', p, { motivo: m }));
}
function tNaoVendeu(p, ci) { tMotivo('perda', 'Por que não vendeu?', primeiroNome(p.nome) + ' · escolha o principal motivo', (m) => perguntarProduto(m, (prod) => tFazer('encerrar', p, { vendeu: false, motivo: m, produto: prod, cli: ci || 0 }, () => { setTimeout(() => coachPerda(m, prod, p.nome, true), 250); return ''; }))); }
function tPausa(p) { tMotivo('pausa', 'Sair da fila', 'Motivo da pausa de ' + primeiroNome(p.nome), (m) => tFazer('pausa', p, { motivo: m })); }
function tNome(n) {
  const todos = TE ? [].concat(TE.fila, TE.atendendo, TE.fora, TE.folga || []).map((x) => x.nome) : [];
  const pr = primeiroNome(n), w = String(n || '').trim().split(/\s+/);
  return todos.filter((x) => primeiroNome(x) === pr).length > 1 && w[1] ? pr + ' ' + w[1].charAt(0) + w[1].slice(1).toLowerCase() : pr;
}
function tCard(p, cls, extra, ops) {
  const r = el('div', 'tp' + (cls ? ' ' + cls : ''));
  if (p.pos) r.append(el('div', 'pos', String(p.pos)));
  r.append(avatar(p.foto, p.nome));
  const w = el('div', 'who'); w.append(el('b', '', tNome(p.nome))); if (extra) w.append(extra); if (p.med) (extra || w).append(el('span', 'medc', '🏅 ' + p.med)); r.append(w);
  const o = el('div', 'ops'); ops.forEach((x) => o.append(x)); r.append(o);
  return r;
}
const tbt = (txt, cls, fn) => { const b = el('button', 'btn ' + (cls || ''), txt); b.addEventListener('click', fn); return b; };
function bip() {
  try { const A = window.AudioContext || window.webkitAudioContext; bip.c = bip.c || new A(); const c = bip.c; if (c.state === 'suspended') c.resume();
    [0, 0.25].forEach((t) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = 880; o.connect(g); g.connect(c.destination); g.gain.setValueAtTime(0.0001, c.currentTime + t); g.gain.exponentialRampToValueAtTime(0.3, c.currentTime + t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + t + 0.2); o.start(c.currentTime + t); o.stop(c.currentTime + t + 0.22); });
  } catch (x) {}
}
function tDesenhar(e) {
  tirarSplash();
  const vezAnt = tDesenhar.vez, vez = e.fila[0] ? e.fila[0].usuario : null; tDesenhar.vez = vez;
  const mudou = vez && vezAnt !== undefined && vez !== vezAnt;
  if (mudou) bip();
  TE = e; skew = e.agora - Date.now();
  $('tb-loja').textContent = T.loja + (e.feriado ? ' · 🎉 ' + e.feriado.nome : '');
  const lf = $('tb-fila'); lf.replaceChildren(); $('tb-nf').textContent = e.fila.length || '';
  if (!e.fila.length) lf.append(el('div', 'vazio', 'Ninguém na fila. Toque em "Entrar na fila" ao lado.'));
  e.fila.forEach((p, i) => {
    const x = el('span', '', i === 0 ? 'é a vez dela · esperando ' + espera(agora() - p.desde) : 'esperando ' + espera(agora() - p.desde));
    lf.append(tCard(p, i === 0 ? 'vez' + (mudou ? ' novo' : '') : '', x, [tbt(i === 0 ? 'Atender' : 'Fora da vez', i === 0 ? 'ok' : '', () => tAtender(p, i)), tbt('Pausa', '', () => tPausa(p))]));
  });
  const la = $('tb-at'); la.replaceChildren(); $('tb-na').textContent = e.atendendo.length || '';
  if (!e.atendendo.length) la.append(el('div', 'vazio', 'Ninguém atendendo.'));
  e.atendendo.forEach((p) => {
    const x = el('span'); const t = el('span', 'timer', mmss(agora() - p.inicio)); t.dataset.ini = p.inicio; x.append(t);
    if (p.foraDaVez) x.append(el('span', 'badge', 'fora da vez'));
    if (nCli(p) > 1) x.append(el('span', 'badge', '👥 ' + nCli(p) + ' clientes'));
    const eng = tbt('↺', '', () => nCli(p) > 1 ? qualCli(p, 'Abri por engano', (i) => tFazer('cancelar', p, { cli: i }, 'Cliente retirada')) : escolher('Comecei por engano', primeiroNome(p.nome) + ' volta para a primeira posição da fila.', [['Voltar para a vez', 'pri', () => tFazer('cancelar', p)]])); eng.title = 'Comecei por engano';
    const mais = tbt('👥+', '', () => tFazer('mais', p, null, '👥 ' + primeiroNome(p.nome) + ' está com mais uma cliente')); mais.title = 'Outra cliente ao mesmo tempo';
    la.append(tCard(p, '', x, [tbt('Vendeu', 'ok', () => qualCli(p, 'Vendeu para qual cliente?', (i) => tFazer('encerrar', p, { vendeu: true, cli: i }, 'Venda registrada! 🎉 Parabéns, ' + primeiroNome(p.nome) + '!'))), tbt('Não vendeu', 'bad', () => qualCli(p, 'Qual cliente não comprou?', (i) => tNaoVendeu(p, i))), mais, eng]));
  });
  const lo = $('tb-fora'); lo.replaceChildren(); $('tb-no').textContent = e.fora.length || '';
  if (!e.fora.length) lo.append(el('div', 'vazio', 'Todas na fila ou atendendo.'));
  e.fora.forEach((p) => lo.append(tCard(p, '', el('span', '', p.motivo ? p.motivo + ' · há ' + espera(agora() - p.desde) : 'ainda não entrou'), [tbt('Entrar na fila', 'pri', () => tFazer('entrar', p, null, primeiroNome(p.nome) + ' entrou na fila!'))])));
  const fg = (e.folga || []); $('tb-folga-box').classList.toggle('hide', !fg.length); $('tb-nfg').textContent = fg.length || '';
  const lg = $('tb-folga'); lg.replaceChildren();
  fg.forEach((p) => lg.append(tCard(p, '', el('span', '', p.motivo), [tbt('Vai trabalhar', '', () => escolher('Incluir na fila', primeiroNome(p.nome) + ' está como ' + p.motivo + '. Vai trabalhar hoje?', [['Sim, pôr na fila', 'pri', () => tFazer('entrar', p, null, primeiroNome(p.nome) + ' entrou na fila!')]]))])));
  const h = e.hoje; $('tb-hk').textContent = h.loja.at ? (h.loja.rs ? rs(h.loja.rs) + ' · ' : '') + h.loja.v + (h.loja.v === 1 ? ' venda' : ' vendas') : ''; tMetaDia();
  const rk = $('tbx-rank'); rk.replaceChildren();
  if (!h.ranking.length) rk.append(el('div', 'vazio', 'Nenhum atendimento encerrado hoje.'));
  h.ranking.slice(0, 8).forEach((r, i) => { const l = el('div', 'l'); l.append(el('span', '', (i < 3 ? ['🥇', '🥈', '🥉'][i] + ' ' : (i + 1) + 'º ') + primeiroNome(r.nome)), el('b', '', (r.rs ? rs(r.rs) + ' · ' : '') + r.v + ' de ' + r.at)); rk.append(l); });
  $('tb-sync').textContent = 'Tablet da loja · atualiza sozinho a cada 5 segundos · ' + new Date().toLocaleTimeString('pt-BR');
}
function tMetaDia() {
  const b = $('tb-dia'); if (!b) return; const md = tDesenharX.md, feito = TE && TE.hoje.loja.rs || 0;
  b.replaceChildren(); if (!md) return;
  b.append(el('div', 'sub', '📅 Meta de hoje da loja: ' + rs(md) + (feito ? ' · registrado ' + rs(feito) : '')));
  if (feito) { const pr = el('div', 'prog'); const i = el('i', feito >= md ? 'ok' : ''); i.style.width = Math.min(100, feito / md * 100) + '%'; pr.append(i); b.append(pr); }
}
function tDesenharX(x) {
  const mb = $('tb-meta'); mb.replaceChildren();
  if (x.meta && x.meta.meta) {
    cartaoMeta.restam = x.meta.restam; cartaoMeta.encerrado = false;
    const k = cartaoMeta(x.meta, 'Meta da loja · ' + (x.titulo || 'mês atual')); k.classList.add('tmeta'); k.style.marginTop = '0';
    { const hr = el('div'); hr.style.cssText = 'display:flex;justify-content:center;margin:6px 0 10px'; hr.append(ring(x.meta.pct, 150, COR[x.meta.fechaPct != null ? nivelCor(x.meta.fechaPct, x.meta.pct) : x.meta.pct >= 1 ? 'g' : 'n'])); hr.querySelector('b').style.fontSize = '30px'; k.insertBefore(hr, k.children[1]); }
    if (x.meta.metaOnline) { const d = el('div', 'sub', '🛍️ Online: ' + rs(x.meta.online) + ' de ' + rs(x.meta.metaOnline) + ' (' + pc(x.meta.online / x.meta.metaOnline) + ')'); d.style.marginTop = '8px'; k.append(d); }
    tDesenharX.md = x.meta.falta > 0 && x.meta.porDia ? x.meta.porDia : null; const dd = el('div'); dd.id = 'tb-dia'; dd.style.marginTop = '8px'; k.append(dd);
    const n = el('div', 'nota', 'Vendas do USE até ontem · ' + x.quando); k.append(n); setTimeout(tMetaDia, 0);
    mb.append(k);
  } else { const k = el('div', 'card'); k.append(el('div', 'sub', 'Meta da loja'), el('div', 'vazio', 'Meta do mês ainda não cadastrada.')); mb.append(k); }
  const eq = $('tb-eq'); eq.replaceChildren();
  if (!x.equipe.length) eq.append(el('div', 'vazio', 'Sem metas individuais no mês.'));
  if (x.equipe.length) { const lp = linhasPct(x.equipe.slice().sort((a, b) => (b.pct || 0) - (a.pct || 0)).map((c, i) => ({ rot: (['🥇', '🥈', '🥉'][i] || '') + ' ' + primeiroNome(c.nome) + (c.pct >= 1 ? ' 🏆' : ''), pct: c.pct, cor: c.pct >= 1 ? 'g' : 'n' }))); lp.classList.add('tv-eq'); eq.append(lp); }
  const ds = $('tb-des'); ds.replaceChildren();
  x.desafios.forEach((d) => { const b = el('div', 'tmini'); b.style.marginTop = '12px'; b.append(el('div', 'sub', '🎯 Desafio: ' + d.titulo + ' · até ' + d.fim));
    d.ranking.forEach((r, i) => { const l = el('div', 'l'); l.append(el('span', '', ['🥇', '🥈', '🥉'][i] + ' ' + primeiroNome(r.nome)), el('b', '', r.qtd + ' / ' + d.alvo + ' ' + d.unidade)); b.append(l); }); ds.append(b); });
  const mu = $('tb-mur'); mu.replaceChildren();
  if (x.mural.length) { const b = el('div', 'tmini'); b.style.marginTop = '12px'; b.append(el('div', 'sub', '💜 Últimas do mural'));
    x.mural.slice(0, 3).forEach((p) => { const l = el('div', 'l'); l.append(el('span', '', p.tipo + ' · ' + primeiroNome(p.nome)), el('b', '', p.curtidas ? '❤️ ' + p.curtidas : '')); b.append(l); }); mu.append(b); }
}
const tRelogio = () => { if (T) $('tb-hora').textContent = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); };
setInterval(tRelogio, 1000);
$('tab-liga').addEventListener('click', ligarTablet);
$('b-atu').addEventListener('click', atualizarApp);
// ⟳ puxar a tela para baixo para atualizar (celular): só quando a tela está no topo e não há janela aberta
(function () {
  const ind = el('div', 'ptr'); ind.append(el('span', 'ic', '⟳'), el('span', 'tx', 'Puxe para atualizar')); document.body.append(ind);
  const LIM = 80; let y0 = null, dy = 0, ativo = false;
  const alvo = () => document.querySelector('.wrap');
  const bloqueado = () => !document.body.classList.contains('logado') || $('det') || document.body.classList.contains('sheet-on') || document.querySelector('#sheet:not(.hide), .tour-on, #reg-ov:not(.hide)');
  const topo = () => { const w = alvo(); return (!w || w.scrollTop <= 0) && (document.scrollingElement || document.documentElement).scrollTop <= 0; };
  const pinta = () => { const d = Math.min(dy, LIM * 1.6); ind.style.transform = 'translate(-50%,' + (d * 0.7 - 50) + 'px)'; ind.style.opacity = Math.min(1, d / LIM); ind.querySelector('.ic').style.transform = 'rotate(' + d * 3 + 'deg)'; ind.classList.toggle('pronto', dy >= LIM); ind.querySelector('.tx').textContent = dy >= LIM ? 'Solte para atualizar' : 'Puxe para atualizar'; };
  document.addEventListener('touchstart', (e) => { if (e.touches.length !== 1 || bloqueado() || !topo()) { y0 = null; return; } y0 = e.touches[0].clientY; dy = 0; ativo = false; }, { passive: true });
  document.addEventListener('touchmove', (e) => { if (y0 == null) return; const d = e.touches[0].clientY - y0; if (d <= 0 || !topo()) { if (ativo) { dy = 0; pinta(); } ativo = false; return; } ativo = true; dy = d; pinta(); }, { passive: true });
  document.addEventListener('touchend', () => { if (y0 == null) return; y0 = null; if (ativo && dy >= LIM) { ind.classList.add('girando'); ind.querySelector('.tx').textContent = 'Atualizando…'; ind.style.transform = 'translate(-50%,10px)'; ind.style.opacity = 1; if (navigator.vibrate) try { navigator.vibrate(15); } catch (x) {} atualizarApp(); return; } dy = 0; ativo = false; ind.style.transform = ''; ind.style.opacity = 0; }, { passive: true });
})();
$('tb-atu').addEventListener('click', atualizarApp);
$('tb-sair').addEventListener('click', () => escolher('Sair do modo tablet', 'O aparelho volta para a tela de login. Para ligar de novo, a gerente entra com o usuário dela.', [['Sair do tablet', 'bad', () => { fechar(); tabletDesligar(false); }]]));
function tCk(r) {
  const ts = r.tarefas || [], f = ts.filter((x) => x.feito).length;
  $('tb-ck').textContent = '📋 ' + f + '/' + ts.length;
  if ($('sheet').classList.contains('hide') || !tCk.aberto) return;
  $('sh-t').textContent = 'Tarefas de hoje'; $('sh-s').textContent = ts.length ? 'Toque na tarefa para marcar' : 'Nenhuma tarefa para hoje.'; $('sh-o').replaceChildren(); $('sh-o').classList.add('ck-l');
  listaTarefas($('sh-o'), r, (id, feito) => trodar('tabletMarcarTarefa', [T.chave, id, feito], tCk));
  const c = el('button', 'btn big', 'Fechar'); c.addEventListener('click', () => { tCk.aberto = false; fechar(); }); $('sh-o').append(c);
}
$('tb-ck').addEventListener('click', () => { tCk.aberto = true; $('sheet').classList.remove('hide'); trodar('tabletChecklist', [T.chave], tCk); });
$('tb-tela').addEventListener('click', () => { try { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); } catch (e) {} });
document.addEventListener('visibilitychange', () => { if (!document.hidden && T) { tAtualizar(); manterAceso(); } });
(() => {
  const I = {
    ini: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/>',
    fila: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c2 .8 3.2 2.5 3.5 5.2"/>',
    meta: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>',
    mural: '<path d="M4 5h16v11H9l-5 4z"/>',
    est: '<path d="M3 7h18v13H3z"/><path d="M8 7V4h8v3M3 12h18"/>',
    apr: '<path d="M4 19.5V5a2.5 2.5 0 0 1 2.5-2.5H20v17H6.5A2.5 2.5 0 0 0 4 22z"/>',
    gest: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
    prod: '<path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z"/><path d="M3 7.5 12 12l9-4.5M12 12v9"/>',
    rel: '<path d="M5 20V11M11 20V5M17 20v-6M3 20h18"/>',
    atu: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>',
    sino: '<path d="M6 16v-5a6 6 0 1 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    ajuda: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.4c-.7.3-1 .9-1 1.7"/><circle cx="12" cy="17" r=".6"/>',
    sair: '<path d="M14 4h5v16h-5"/><path d="M10 8l-4 4 4 4M6 12h10"/>',
    dia: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/>',
    res: '<path d="M4 20V11M10 20V5M16 20v-6M21 20H3"/><path d="M4 8l6-4 6 5 5-4"/>',
    rh: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    aj: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17h.01"/>',
    sd: '<path d="M3 12h4l2-5 4 10 2-5h6"/>',
    pv: '<path d="M6 7h12l-1 13H7z"/><path d="M9 7a3 3 0 0 1 6 0"/>',
    pde: '<path d="M8 4h8v4a4 4 0 0 1-8 0z"/><path d="M8 6H5c0 2 1.3 3.5 3 4M16 6h3c0 2-1.3 3.5-3 4M12 12v4M9 20h6M10 16h4v4h-4z"/>',
    fin: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M8 6V4h8v2M3 11h18M12 10v3"/>',
    aud: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21M8 10.5l2 2 3.5-4"/>',
    alr: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/>',
    forn: '<path d="M3 21V9l6 3V9l6 3V5l6 3v13z"/>',
    cv: '<path d="M4 20h16M6 16l4-5 3 3 5-7"/><circle cx="18" cy="7" r="1.5"/>',
    sac: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
    cli: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
    apar: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 0 0 18z" fill="currentColor"/>',
    avat: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.5 4.2-7 8-7s7 2.5 8 7"/><path d="M15 3.5l2-1.5M19 6l2-.5"/>',
    eu: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>',
    ctl: '<path d="M12 3 4 6v6c0 4.5 3.4 8.2 8 9 4.6-.8 8-4.5 8-9V6z"/>',
    cb: '<circle cx="12" cy="12" r="9"/><path d="M15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .8-3 2s1.3 1.7 3 2 3 .9 3 2-1.3 2-3 2c-1.4 0-2.6-.6-3-1.6M12 6.5V8M12 16v1.5"/>',
  };
  const svg = (k) => { const d = document.createElement('span'); d.innerHTML = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + (I[k] || I.ini) + '</svg>'; return d.firstChild; };
  window.icoSvg = svg;
  ['ini', 'fila', 'meta', 'mural', 'est', 'apr', 'gest', 'prod', 'rel'].forEach((k) => { const t = $('tab-' + k); if (t) t.prepend(svg(k)); });
  [['b-atu', 'atu'], ['b-sino', 'sino'], ['b-ajuda', 'ajuda'], ['tb-atu', 'atu']].forEach(([id, k]) => { const b = $(id); if (!b) return; const tn = [...b.childNodes].find((n) => n.nodeType === 3); if (tn) tn.replaceWith(svg(k)); b.classList.add('ico'); });
  const bs = $('b-sair'); if (bs) { bs.replaceChildren(svg('sair')); bs.title = 'Sair'; bs.classList.add('ico'); }
  const lg = $('v-login').querySelector('img'); if (lg && $('sp-logo')) $('sp-logo').src = lg.src;
  if (HOSPEDADO && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  if (HOSPEDADO && 'serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', (ev) => { if (ev.data && ev.data.tipo === 'nova-versao') { versaoNova(); return; } });
  if (HOSPEDADO && 'serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', (ev) => { if (!ev.data || !S || $('caminho')) return; if (ev.data.tipo === 'abrir-avisos') $('b-sino').click(); else if (ev.data.tipo === 'abrir-mural') { fechar(); irParaPost(ev.data.post); } });
  if (/[?&]avisos=1/.test(location.search)) setTimeout(() => { if (S && !$('caminho')) $('b-sino').click(); }, 3000);
  { const mp = location.search.match(/[?&]mural=([\w-]+)/); if (mp) { const pid = mp[1] === '1' ? '' : mp[1]; const tenta = (n) => { if (S && !$('caminho')) irParaPost(pid); else if (n < 40) setTimeout(() => tenta(n + 1), 1500); }; setTimeout(() => tenta(0), 2000); try { history.replaceState(null, '', location.pathname); } catch (e) {} } }
})();
if (T && T.chave) abrirTablet(); else if (S && S.token) abrir(); else setTimeout(tirarSplash, 250);
setTimeout(tirarSplash, 6000);

// ---------- 🔄 puxar para atualizar: recarrega só a tela aberta (não volta para o início) ----------
let DET_PEND = null;
['abrirFinanceiro', 'abrirIndicadores', 'abrirAvaliacoes', 'abrirConferencia', 'abrirReferencias', 'abrirMeuRH', 'abrirCheckup', 'abrirReuniao', 'abrirReposicao', 'abrirEntradas', 'abrirHistoricoFila', 'abrirEstoqueFila', 'abrirMetaFila', 'abrirAcompanhamento', 'abrirPerfil', 'abrirFicha', 'abrirFechamento', 'abrirCashback', 'abrirPde'].forEach((n) => {
  const f = window[n]; if (typeof f !== 'function') return; window[n] = function () { const a = [].slice.call(arguments); let ok = true; try { JSON.stringify(a); } catch (e) { ok = false; } DET_PEND = { n: n, a: ok && a.every((x) => x == null || typeof x !== 'object' || Array.isArray(x)) ? a : [], t: Date.now() }; return f.apply(this, arguments); };
});
function atualizarTela() {
  if (!S) return; const ds = document.querySelectorAll('#det'), w = ds[ds.length - 1];
  if (w) { if (w._reabrir && typeof window[w._reabrir.n] === 'function') { const r = w._reabrir, sc = w.scrollTop; w.querySelector('.dhead button').click(); window[r.n].apply(null, r.a || []); } else if (w._refazer) w._refazer(); toast('Atualizado ✅'); return; }
  try { atualizar(); } catch (e) {} const a = aba; aba0_ = a; mudarAba(a); toast('Atualizado ✅');
}
(function () {
  const ind = el('div', 'ptr'); ind.innerHTML = '<span>↓</span>'; document.body.append(ind); let y0 = null, dy = 0, alvo = null;
  const cont = () => { const ds = document.querySelectorAll('#det'); if (ds.length) return ds[ds.length - 1]; if (document.querySelector('.sheet-bg, #rh, #rhv, #gate, #tour')) return null; return document.querySelector('.wrap') && getComputedStyle(document.querySelector('.wrap')).overflowY === 'auto' ? document.querySelector('.wrap') : document.scrollingElement; };
  document.addEventListener('touchstart', (e) => { y0 = null; if (!S || e.touches.length !== 1 || $('v-app').classList.contains('hide')) return; const t = e.target; if (t.closest && t.closest('input, textarea, select, .sheet, .fin-lote, [data-noptr]')) return; alvo = cont(); if (!alvo || alvo.scrollTop > 0) return; y0 = e.touches[0].clientY; dy = 0; }, { passive: true });
  document.addEventListener('touchmove', (e) => { if (y0 === null) return; if (alvo.scrollTop > 0) { y0 = null; ind.className = 'ptr'; return; } dy = e.touches[0].clientY - y0; if (dy <= 0) { ind.className = 'ptr'; return; } const d = Math.min(dy, 140); ind.style.transform = 'translate(-50%,' + (d * 0.6 - 50) + 'px)'; ind.className = 'ptr on' + (dy > 90 ? ' pronto' : ''); }, { passive: true });
  document.addEventListener('touchend', () => { if (y0 === null) return; const ok = dy > 90; y0 = null; ind.style.transform = ''; ind.className = 'ptr' + (ok ? ' gira' : ''); if (ok) { atualizarTela(); setTimeout(() => { ind.className = 'ptr'; }, 900); } }, { passive: true });
})();
