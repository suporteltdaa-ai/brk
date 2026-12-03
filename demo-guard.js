(function () {
  'use strict';
  function two(value) { return String(value).padStart(2, '0'); }
  function randomAmount() { return Math.round((89 + Math.random() * 361) * 100) / 100; }
  function createSyntheticConsultation() {
    var today = new Date();
    var offset = Math.floor(Math.random() * 10);
    var due = new Date(today.getFullYear(), today.getMonth() - offset + 1, 0);
    var invoice = {
      referencia: two(due.getMonth() + 1) + '/' + due.getFullYear(),
      vencimento: two(due.getDate()) + '/' + two(due.getMonth() + 1) + '/' + due.getFullYear(),
      valor: randomAmount(), codigoBarras: '', endereco: 'ENDERECO SINTETICO - HOMOLOGACAO'
    };
    return {
      modo: 'cdc', cidade: 'Cidade de homologacao', cpf: '', cdc: '000000', telefone: '',
      dados: { nome: 'CLIENTE HOMOLOGACAO', tx_token: '', unidades: [{
        nomeCliente: 'CLIENTE HOMOLOGACAO', cdc: '000000',
        endereco: 'ENDERECO SINTETICO - HOMOLOGACAO', faturas: [invoice]
      }] }
    };
  }
  function createSyntheticPayment(consultation) {
    var invoice = consultation.dados.unidades[0].faturas[0];
    return {
      valor: invoice.valor, faturas: [invoice], titular: 'CLIENTE HOMOLOGACAO',
      modo: 'cdc', cidade: consultation.cidade, cpf: '', cdc: '000000', telefone: '',
      tx_token: '', pedido_id: 'HML-' + Date.now()
    };
  }
  window.DEMO_PAYMENT_CONFIG = Object.freeze({
    enabled: false,
    provider: null,
    pixKey: null,
    merchantName: null,
    merchantCity: null
  });
  function blockedResponse() {
    return Promise.resolve(new Response(JSON.stringify({
      success: false, demo: true, error: 'Recurso desativado na homologacao local'
    }), { status: 403, headers: { 'Content-Type': 'application/json' } }));
  }

  // Bloqueia toda saida de dados desta copia.
  window.fetch = blockedResponse;
  navigator.sendBeacon = function () { return false; };
  window.WebSocket = function () { throw new Error('Rede desativada na homologacao local'); };
  window.EventSource = function () { throw new Error('Rede desativada na homologacao local'); };
  window.XMLHttpRequest = function () { throw new Error('Rede desativada na homologacao local'); };
  try {
    Object.defineProperty(window, '__PIX_CONFIG', { configurable: false, get: function () { return {}; }, set: function () {} });
    Object.defineProperty(window, 'PIX_GUARD_TOKEN', { configurable: false, get: function () { return ''; }, set: function () {} });
  } catch (_) {}
  window.pixGerarRobusto = function () {
    return Promise.resolve({ success: false, demo: true, error: 'PIX desativado na homologacao local' });
  };
  window.pixNotifyAction = function () {};

  var path = location.pathname.replace(/\/+$/, '');
  if (/\/faturas(?:\.html)?$/.test(path)) {
    if (!sessionStorage.getItem('brk_consulta')) {
      sessionStorage.setItem('brk_consulta', JSON.stringify(createSyntheticConsultation()));
    }
    localStorage.removeItem('brk_consulta');
  }
  if (/\/pagamento(?:\.html)?$/.test(path)) {
    if (!sessionStorage.getItem('brk_pagamento')) {
      var fallbackConsultation = createSyntheticConsultation();
      sessionStorage.setItem('brk_pagamento', JSON.stringify(createSyntheticPayment(fallbackConsultation)));
    }
    localStorage.removeItem('brk_pagamento');
  }
  function addBanner() {
    return;
  }
  function enableDemoButton() {
    var button = document.getElementById('btn');
    if (!button) return;
    button.disabled = false;
    button.classList.add('ok');
    button.textContent = 'Continuar';
    new MutationObserver(function () {
      var overlay = document.getElementById('loadingOvl');
      if (button.disabled && !(overlay && overlay.classList.contains('on'))) button.disabled = false;
    }).observe(button, { attributes: true, attributeFilter: ['disabled'] });
  }
  function showDemoPayment() {
    var card = document.getElementById('card');
    if (!card) return;
    var payment = {};
    try { payment = JSON.parse(sessionStorage.getItem('brk_pagamento') || '{}'); } catch (_) {}
    var invoice = payment.faturas && payment.faturas[0] ? payment.faturas[0] : {};
    var amount = Number(payment.valor || invoice.valor || 89);
    var amountText = amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    var reference = invoice.referencia || 'Mes sintetico';
    try {
      var adminPayments = JSON.parse(localStorage.getItem('hml_payments') || '[]');
      var paymentId = payment.pedido_id || ('HML-JORNADA-' + reference.replace(/\D/g, '') + '-' + Math.round(amount * 100));
      if (!adminPayments.some(function (item) { return item.id === paymentId; })) {
        adminPayments.unshift({
          id: paymentId,
          client: 'Cliente da jornada local',
          ref: reference,
          amount: amount,
          status: 'pending',
          created: new Date().toISOString()
        });
        localStorage.setItem('hml_payments', JSON.stringify(adminPayments));
      }
    } catch (_) {}
    card.innerHTML = '<div class="demo-payment-card"><h2>QR de homologacao</h2>' +
      '<p>Este QR codifica somente uma mensagem de homologacao e <strong>nao e um Pix</strong>.</p>' +
      '<div class="demo-qr-shell"><img src="/assets/demo-qr.svg" alt="QR Code de homologacao sem pagamento"></div>' +
      '<p>Fatura sintetica: <strong>' + reference + '</strong></p>' +
      '<p>Valor ficticio: <strong>' + amountText + '</strong></p>' +
      '<div class="demo-config-status"><strong>Configuracao bancaria:</strong> nao configurada<br>' +
      '<strong>Chave Pix:</strong> ausente<br><strong>Processamento:</strong> desativado</div>' +
      '<button type="button" class="demo-disabled-button" disabled>Pagamento indisponivel</button></div>';
  }
  document.addEventListener('submit', function (event) {
    if (event.target && event.target.id === 'f') {
      event.preventDefault();
      event.stopImmediatePropagation();
      var consultation = createSyntheticConsultation();
      sessionStorage.setItem('brk_consulta', JSON.stringify(consultation));
      sessionStorage.removeItem('brk_pagamento');
      localStorage.removeItem('brk_consulta');
      localStorage.removeItem('brk_pagamento');
      var overlay = document.getElementById('loadingOvl');
      var bar = document.getElementById('loadingBar');
      var seconds = document.getElementById('loadingSec');
      var message = document.getElementById('loadingMsg');
      var button = document.getElementById('btn');
      if (overlay) overlay.classList.add('on');
      if (message) message.textContent = 'Procurando faturas em aberto...';
      if (button) { button.disabled = true; button.textContent = 'Consultando...'; }
      var started = Date.now();
      var progressTimer = setInterval(function () {
        var elapsed = (Date.now() - started) / 1000;
        if (seconds) seconds.textContent = elapsed.toFixed(1) + 's';
        if (bar) bar.style.width = Math.min(96, elapsed / 2.4 * 100) + '%';
      }, 100);
      setTimeout(function () {
        clearInterval(progressTimer);
        if (bar) bar.style.width = '100%';
        if (message) message.textContent = 'Fatura encontrada.';
        setTimeout(function () { location.href = '/brk/jr2ws/faturas.html'; }, 280);
      }, 2400);
    }
  }, true);
  document.addEventListener('DOMContentLoaded', function () {
    addBanner();
    enableDemoButton();
    if (/\/pagamento(?:\.html)?$/.test(path)) showDemoPayment();
  });
  window.addEventListener('load', function () {
    addBanner();
    if (/\/pagamento(?:\.html)?$/.test(path)) {
      showDemoPayment(); setTimeout(showDemoPayment, 250); setTimeout(showDemoPayment, 1000);
    }
  });
})();
