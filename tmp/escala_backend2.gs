// ---------- 📄 escala em PDF (gerência) e PDF assinado sem depender de acesso ao Drive ----------
const hhmmE_ = (x) => ('0' + Math.floor(x / 60)).slice(-2) + ':' + ('0' + (x % 60)).slice(-2);
const mnE_ = (s) => { const m = /^(\d{1,2}):(\d{2})/.exec(String(s || '')); return m ? +m[1] * 60 + +m[2] : null; };
// horários completos por pessoa e dia da semana, com o intervalo (colunas almoco e intervalo da aba Horarios); o que a gerência gravou vale mais que o espelho
function horariosCompletos_() {
  const c = CacheService.getScriptCache(), hit = c.get('hor_cmp1'); if (hit) return JSON.parse(hit);
  const v = aba_('Horarios', ['usuario', 'loja', 'dow', 'entrada', 'saida', 'fonte', 'ref', 'atualizado', 'almoco', 'intervalo']).getDataRange().getDisplayValues().slice(1), o = {};
  v.forEach((r) => {
    const u = String(r[0]).trim().toLowerCase(); if (!u || r[2] === '') return; const dw = +r[2], at = (o[u] = o[u] || {})[dw];
    if (at && at.fonte === 'gerente' && r[5] !== 'gerente') return;
    const a = mnE_(r[8]);
    o[u][dw] = { entrada: r[3], saida: r[4], fonte: r[5], almoco: a == null ? '' : hhmmE_(a), intervalo: +r[9] || 0 };
  });
  c.put('hor_cmp1', JSON.stringify(o), 300); return o;
}
function pdfB64_(html, nome) { const b = Utilities.newBlob(html, 'text/html', 'x.html').getAs('application/pdf').setName(nome); return { nome: nome, b64: Utilities.base64Encode(b.getBytes()) }; }
function gerarPdfEscala(token, lojaSel, mes) {
  const r = escalaEquipeMes(token, lojaSel, mes), ps = r.pessoas; if (!ps.length) throw new Error('Ninguém com escala cadastrada nesta loja.');
  const esc = (t) => String(t == null ? '' : t).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
  const DSE = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'], mesBR = r.mes.slice(5, 7) + '/' + r.mes.slice(0, 4);
  const tot = ps.map(() => ({ d: 0, m: 0 }));
  const lin = ps[0].dias.map((d0, i) => {
    const dw = new Date(d0.data + 'T12:00:00Z').getUTCDay();
    const cel = ps.map((p, j) => {
      const d = p.dias[i];
      if (d.status === 'TRABALHA') {
        const e = mnE_(d.entrada), s = mnE_(d.saida), iv = +d.intervalo || 0; tot[j].d++; if (e != null && s != null) tot[j].m += s - e - iv;
        return '<td>' + esc(d.entrada) + '–' + esc(d.saida) + (d.almoco && iv ? '<br><span class="iv">int. ' + esc(d.almoco) + ' · ' + iv + ' min</span>' : '') + '</td>';
      }
      return '<td class="fo">' + esc(d.status ? d.status.charAt(0) + d.status.slice(1).toLowerCase() : '—') + '</td>';
    }).join('');
    return '<tr class="' + (dw === 0 ? 'dom' : '') + '"><td><b>' + d0.data.slice(8, 10) + '/' + d0.data.slice(5, 7) + '</b> ' + DSE[dw] + (d0.feriado ? '<br><span class="iv">' + esc(d0.feriado) + '</span>' : '') + '</td>' + cel + '</tr>';
  }).join('');
  const rod = '<tr class="tot"><td>Dias · horas</td>' + tot.map((t) => '<td>' + t.d + ' dias · ' + Math.floor(t.m / 60) + 'h' + ('0' + (t.m % 60)).slice(-2) + '</td>').join('') + '</tr>';
  const gerado = Utilities.formatDate(new Date(), TZ[r.loja] || 'America/Rio_Branco', 'dd/MM/yyyy HH:mm');
  const html = '<html><head><style>body{font-family:Arial,sans-serif;font-size:10px;color:#222}h1{font-size:16px;margin:0 0 2px;color:#9c1b55}table{border-collapse:collapse;width:100%}th,td{border:1px solid #ccc;padding:3px 4px;text-align:center;vertical-align:top}th{background:#9c1b55;color:#fff}td:first-child{text-align:left;white-space:nowrap}.fo{background:#eef6ee;color:#1e7a46;font-weight:bold}.dom td{background:#f4f4f4}.iv{font-size:8px;color:#666}.tot td{font-weight:bold;background:#fde8f0}</style></head><body>' +
    '<h1>Escala de trabalho · ' + esc(r.loja) + ' · ' + mesBR + '</h1><div style="margin-bottom:6px">Horários de entrada e saída, intervalo (int.) e folgas de cada pessoa. Gerado no app Amorata Equipe em ' + gerado + '.</div>' +
    '<table><tr><th>Dia</th>' + ps.map((p) => '<th>' + esc(primeiroNomeS_(p.nome)) + '</th>').join('') + '</tr>' + lin + rod + '</table>' +
    '<p style="margin-top:14px">' + ps.map((p) => esc(primeiroNomeS_(p.nome)) + ': ' + (p.assinatura.status === 'ASSINADA' ? 'assinou no app em ' + esc(p.assinatura.quando) : p.assinatura.status === 'ALTERADA' ? 'escala mudou depois da assinatura' : 'ainda não assinou')).join(' · ') + '</p></body></html>';
  return pdfB64_(html, 'Escala ' + r.loja + ' ' + mesBR.replace('/', '-') + '.pdf');
}
// PDF assinado: a própria pessoa ou a gerência da loja
function baixarEscalaAssinada(token, id) {
  const u = sessao_(token), r = escAba_().getDataRange().getDisplayValues().slice(1).find((x) => x[0] === String(id || ''));
  if (!r) throw new Error('Documento não encontrado.');
  if (r[3] !== u.usuario && !(chefe_(u) && pode_(u, r[2]))) throw new Error('Sem acesso a este documento.');
  const f = DriveApp.getFileById(r[7]); return { nome: f.getName(), b64: Utilities.base64Encode(f.getBlob().getBytes()) };
}

// ---------- ⏰ lembretes da escala: entrada, intervalo, saída e folga de amanhã (roda a cada 10 min) ----------
function lembretesEscalaGatilho_() {
  const c = CacheService.getScriptCache(); if (c.get('lemb_gat')) return; c.put('lemb_gat', '1', 21600);
  try { if (!ScriptApp.getProjectTriggers().some((g) => g.getHandlerFunction() === 'lembretesEscala')) ScriptApp.newTrigger('lembretesEscala').timeBased().everyMinutes(10).create(); } catch (e) {}
}
function lembretesEscala() {
  const H = horariosCompletos_(), cache = CacheService.getScriptCache(), cals = {}, JAN = 12, DSE = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  usuarios_().filter((x) => x.ativo && x.cargo !== 'ADMIN').forEach((x) => {
    try {
      const loja = x.loja && x.loja !== 'TODAS' ? x.loja : '', tz = TZ[loja] || 'America/Rio_Branco', agora = new Date();
      const d = Utilities.formatDate(agora, tz, 'yyyy-MM-dd'), nm = +Utilities.formatDate(agora, tz, 'H') * 60 + +Utilities.formatDate(agora, tz, 'm');
      const dw = new Date(d + 'T12:00:00Z').getUTCDay(), h = (H[x.usuario] || {})[dw];
      let p = null;
      if (loja) { if (!(loja in cals)) { try { cals[loja] = calendarios_(loja); } catch (e) { cals[loja] = null; } } if (cals[loja]) p = cals[loja].pessoas.find((q) => similaridade_(q.nome, x.nome) >= 2) || null; }
      const trabHoje = p && p.cobre[d] ? !!p.trab[d] : !!(h && h.entrada);
      const manda = (ev, alvo, txt, sino) => {
        if (alvo == null || nm < alvo || nm >= alvo + JAN) return; const k = 'lb_' + x.usuario + d + ev; if (cache.get(k)) return; cache.put(k, '1', 21600);
        if (sino) avisar_(x.usuario, 'escala', txt, d, ''); else enviarPush_(x.usuario, txt, 'escala', '');
      };
      if (trabHoje && h) {
        const e = mnE_(h.entrada), s = mnE_(h.saida), a = mnE_(h.almoco), iv = +h.intervalo || 0;
        if (e != null) manda('e', e - 15, '⏰ Bom dia, ' + primeiroNomeS_(x.nome) + '! Sua entrada hoje é às ' + hhmmE_(e) + '.');
        if (a != null && iv) { manda('a', a, '🍽️ Hora do seu intervalo: das ' + hhmmE_(a) + ' às ' + hhmmE_(a + iv) + ' (' + iv + ' min).'); manda('v', a + iv - 5, '⏳ Seu intervalo termina às ' + hhmmE_(a + iv) + '.'); }
        if (s != null) manda('s', s, '👋 Seu horário de saída é às ' + hhmmE_(s) + '. Bom descanso!');
      }
      if (p) {
        const am = somaDia_(d, 1), dwA = new Date(am + 'T12:00:00Z').getUTCDay();
        if (p.cobre[am] && !p.trab[am] && (dwA !== 0 || p.trab[somaDia_(am, -7)])) {
          const st = String(p.st[am] || 'FOLGA').toUpperCase(), dt = DSE[dwA] + ', ' + am.slice(8, 10) + '/' + am.slice(5, 7);
          manda('f', 19 * 60, st === 'FERIADO' ? '🎉 Amanhã (' + dt + ') é feriado e a loja fecha. Bom descanso!' : st === 'FOLGA' ? '🌴 Amanhã (' + dt + ') é a sua folga. Bom descanso!' : '📌 Amanhã (' + dt + ') você está fora da escala: ' + st.toLowerCase() + '.', true);
        }
      }
    } catch (e) {}
  });
}
