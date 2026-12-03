(function () {
  'use strict';
  const root = document.getElementById('yuan-mix-calculator');
  if (!root) return;
  const el = key => root.querySelector('#yuan-calc-' + key);
  // Artmug prices verified 2026-12-03. The owner confirmed a 5,000 KRW
  // credit-waiver minimum, matching this page's written policy.
  // Options not listed on Artmug retain the reference calculator's rates.
  const rates = {
    prices: [[4900, 7900, 14900], [4900, 6900, 11900], [6900, 9900, 19900]],
    multipliers: [1, 1.2, 1.5, 2], tune: 3000, overlength: 3000,
    precision: [0, 5000, 9000, 17000], rush: [0, 5000, 10000, 15000],
    revision: 3000, replacementBase: 2000, replacementPer10: 1500,
    credit: [0.5, 5000], portfolio: [0.75, 5000], both: [1, 7000]
  };
  const services = ['기본 튠', '믹싱 + 마스터링', '풀 패키지'];
  const lengths = ['싸비치기', '1절치기', '완곡'];
  const scopes = ['개인·X', '유튜브', '스트리밍', '상업·발매'];
  const state = {service: 2, length: 2, scope: 0, tune: 0, overlength: 0,
    precision: 0, rush: 0, credit: false, portfolio: false,
    discountType: 0, discount: 0, revision: 0, replace: 0};
  const won = n => n.toLocaleString('ko-KR') + '원';
  const round = n => Math.ceil((n - 1e-9) / 100) * 100;

  function calculate() {
    const base = rates.prices[state.service][state.length];
    const tune = state.tune * rates.tune;
    const precision = rates.precision[state.precision];
    const over = state.length === 2 ? state.overlength * rates.overlength : 0;
    const subtotal = base + tune + precision + over;
    const applied = round(subtotal * rates.multipliers[state.scope]);
    const discounted = round(Math.max(0, state.discountType === 0
      ? applied * (1 - state.discount / 100) : applied - state.discount));
    let rights = 0;
    if (state.credit || state.portfolio) {
      const rate = state.credit && state.portfolio ? rates.both
        : state.credit ? rates.credit : rates.portfolio;
      rights = round(Math.max(base * rate[0], rate[1]));
    }
    const rush = state.rush === 1 ? rates.rush[1]
      : state.rush === 2 ? rates.rush[state.length === 2 ? 3 : 2] : 0;
    const revision = Math.ceil(Math.max(0, state.revision - 7) / 7) * rates.revision;
    const replace = state.replace > 0
      ? rates.replacementBase + Math.ceil(state.replace / 10) * rates.replacementPer10 : 0;
    const newOrder = discounted + rights + rush;
    return {base, tune, precision, over, subtotal, applied, discounted, rights,
      rush, revision, replace, newOrder, total: newOrder + revision + replace};
  }

  function choices(id, key, labels, details) {
    const group = el(id);
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', {service: '작업 종류', length: '곡 분량', scope: '이용 범위'}[key]);
    labels.forEach((label, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.calcKey = key;
      button.dataset.calcValue = i;
      button.textContent = label;
      if (details) {
        const small = document.createElement('small');
        small.textContent = details[i];
        button.appendChild(small);
      }
      group.appendChild(button);
    });
  }
  choices('services', 'service', services);
  choices('lengths', 'length', lengths, ['40초 이내', '1분 30초 이내', '3분 30초 이내']);
  choices('scopes', 'scope', scopes, ['개인 소장·X 업로드 · ×1.0', '일반 유튜브 업로드 · ×1.2',
    '수익 창출·방송·후원 · ×1.5', '음원 유통·판매·협찬 · ×2.0']);

  function render() {
    root.querySelectorAll('[data-calc-key]').forEach(button => {
      button.setAttribute('aria-pressed', String(state[button.dataset.calcKey] === Number(button.dataset.calcValue)));
    });
    el('overlength-row').hidden = state.length !== 2;
    el('overlength').disabled = state.length !== 2;
    el('rush').options[2].textContent = '당일 · ' + won(rates.rush[state.length === 2 ? 3 : 2]);
    const c = calculate();
    el('total').textContent = won(c.total);
    const rows = [
      [lengths[state.length] + ' · ' + services[state.service], won(c.base)],
      ...(c.tune ? [['추가 튠 · ' + state.tune + ' × 30초', won(c.tune)]] : []),
      ...(c.over ? [['완곡 길이 초과 · ' + state.overlength + ' × 30초', won(c.over)]] : []),
      ...(c.precision ? [['정밀 튠 · ' + [0, 15, 30, 60][state.precision] + '분', won(c.precision)]] : []),
      ['작업 소계', won(c.subtotal)],
      ['이용 범위 · ' + scopes[state.scope], '×' + rates.multipliers[state.scope]],
      ['이용 범위 적용 금액', won(c.applied)],
      ...(state.discount ? [['이벤트 할인', '−' + won(c.applied - c.discounted)]] : []),
      ...(c.rights ? [[state.credit && state.portfolio ? '크레딧 면제 + 포트폴리오 비공개'
        : state.credit ? '크레딧 표기 면제' : '포트폴리오 비공개', won(c.rights)]] : []),
      ...(c.rush ? [[state.rush === 1 ? '24시간 급행' : '당일 급행', won(c.rush)]] : []),
      ...(c.revision ? [['추가 수정 · ' + Math.ceil((state.revision - 7) / 7) + ' × 7항목', won(c.revision)]] : []),
      ...(c.replace ? [['녹음본 교체 · ' + state.replace + '초', won(c.replace)]] : []),
      ['총 예상 금액', won(c.total)]
    ];
    const fragment = document.createDocumentFragment();
    rows.forEach(([label, amount]) => {
      const row = document.createElement('div');
      row.className = 'yuan-calc-line';
      const name = document.createElement('span');
      const price = document.createElement('strong');
      name.textContent = label;
      price.textContent = amount;
      row.append(name, price);
      fragment.appendChild(row);
    });
    el('breakdown').replaceChildren(fragment);
    el('replacement-notice').hidden = !(c.replace > 0 && c.replace >= c.newOrder);
  }

  root.addEventListener('click', event => {
    const button = event.target.closest('[data-calc-key]');
    if (!button || !root.contains(button)) return;
    state[button.dataset.calcKey] = Number(button.dataset.calcValue);
    render();
  });
  function update(event) {
    const input = event.target;
    const key = input.dataset.calcInput;
    if (!key) return;
    if (input.type === 'checkbox') state[key] = input.checked;
    else {
      const max = input.max ? Number(input.max) : input.tagName === 'SELECT' ? input.options.length - 1 : 10000;
      const parsed = Number(input.value);
      state[key] = Math.min(max, Math.max(0, Number.isFinite(parsed) ? Math.floor(parsed) : 0));
      if (event.type === 'change' || (input.value !== '' && Number(input.value) !== state[key])) input.value = state[key];
    }
    if (key === 'discountType') {
      state.discount = 0;
      el('discount').value = 0;
      el('discount').max = state.discountType === 0 ? 100 : 1000000000;
      el('discount-label').textContent = state.discountType === 0 ? '할인율 (%)' : '할인 금액 (원)';
    }
    render();
  }
  root.addEventListener('input', update);
  root.addEventListener('change', update);
  render();
  el('controls').hidden = false;
})();
