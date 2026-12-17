const STORAGE_KEY = 'poupamais_data_v1';

let state = {
  user: null,
  transactions: [],
  goals: [],
  privacy: false
};

let homeChart = null;
let analyticsChart = null;

// Dados de exemplo iniciais
const DEMO_TRANSACTIONS = [
  { id: 1, type: 'deposit', title: 'Depósito Inicial via Pix', category: 'Depósito', amount: 14850.00, date: getTodayISO() },
  { id: 2, type: 'deposit', title: 'Rendimento Diário Auto', category: 'Depósito', amount: 142.30, date: getTodayISO() },
  { id: 3, type: 'expense', title: 'Supermercado Extra', category: 'Alimentação', amount: 655.00, date: getTodayISO() },
  { id: 4, type: 'expense', title: 'Aluguel', category: 'Moradia', amount: 820.00, date: getTodayISO() },
  { id: 5, type: 'expense', title: 'Combustível / Uber', category: 'Transporte', amount: 328.00, date: getTodayISO() },
  { id: 6, type: 'expense', title: 'Cinema e Streaming', category: 'Lazer', amount: 280.00, date: getTodayISO() },
  { id: 7, type: 'expense', title: 'Farmácia', category: 'Saúde', amount: 257.00, date: getTodayISO() }
];

const DEMO_GOALS = [
  { id: 1, name: 'Reserva de Emergência', current: 8200, target: 10000 },
  { id: 2, name: 'Viagem de Férias', current: 3500, target: 5000 },
  { id: 3, name: 'Carro Novo', current: 11250, target: 25000 }
];

function getTodayISO() {
  return new Date().toISOString().split('T')[0];
}

function formatBRL(val) {
  return val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function loadState() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    state = JSON.parse(saved);
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

// Inicialização
document.addEventListener('DOMContentLoaded', () => {
  lucide.createIcons();
  document.getElementById('txDate').value = getTodayISO();
  loadState();

  if (!state.user) {
    document.getElementById('profileModal').classList.add('show');
  } else {
    renderAll();
  }

  setupEvents();
});

function setupEvents() {
  // Toggle Privacidade
  document.getElementById('btnTogglePrivacy').addEventListener('click', () => {
    state.privacy = !state.privacy;
    document.body.classList.toggle('privacy-mode', state.privacy);
  });

  // Abrir Perfil
  document.getElementById('btnOpenProfile').addEventListener('click', () => {
    if (state.user) {
      document.getElementById('userNameInput').value = state.user.name;
      document.getElementById('userBudgetInput').value = state.user.budget;
      document.getElementById('seedDataOption').style.display = 'none';
      document.getElementById('profileModalTitle').textContent = 'Editar Perfil';
    }
    document.getElementById('profileModal').classList.add('show');
  });

  // Salvar Perfil / Cadastro
  document.getElementById('profileForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('userNameInput').value.trim();
    const budget = parseFloat(document.getElementById('userBudgetInput').value) || 3500;
    const isNew = !state.user;

    state.user = { name, budget };

    if (isNew && document.getElementById('useDemoData').checked) {
      state.transactions = [...DEMO_TRANSACTIONS];
      state.goals = [...DEMO_GOALS];
    }

    saveState();
    closeModal('profileModal');
    renderAll();
  });

  // Zerar App
  document.getElementById('btnResetApp').addEventListener('click', () => {
    if (confirm('Deseja realmente apagar todos os dados?')) {
      localStorage.removeItem(STORAGE_KEY);
      location.reload();
    }
  });

  // Alternar tipo Depósito / Gasto
  document.getElementById('optDeposit').addEventListener('click', () => setTxType('deposit'));
  document.getElementById('optExpense').addEventListener('click', () => setTxType('expense'));

  // Salvar Transação
  document.getElementById('transactionForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const type = document.getElementById('txType').value;
    const amount = parseFloat(document.getElementById('txAmount').value);
    const title = document.getElementById('txTitle').value.trim();
    const category = document.getElementById('txCategory').value;
    const date = document.getElementById('txDate').value;

    state.transactions.unshift({
      id: Date.now(),
      type,
      title,
      category,
      amount,
      date
    });

    saveState();
    e.target.reset();
    document.getElementById('txDate').value = getTodayISO();
    setTxType('deposit');
    renderAll();
    switchTab('home');
  });

  // Filtro de Extrato
  document.getElementById('filterType').addEventListener('change', renderStatement);

  // Exportar CSV
  document.getElementById('btnExportCSV').addEventListener('click', exportCSV);

  // Abrir Modal de Nova Meta
  document.getElementById('btnAddGoal').addEventListener('click', () => {
    document.getElementById('goalModal').classList.add('show');
  });

  // Salvar Nova Meta
  document.getElementById('goalForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('goalName').value.trim();
    const target = parseFloat(document.getElementById('goalTarget').value);
    const current = parseFloat(document.getElementById('goalCurrent').value) || 0;

    state.goals.push({ id: Date.now(), name, current, target });
    saveState();
    e.target.reset();
    closeModal('goalModal');
    renderAll();
  });
}

function setTxType(type) {
  document.getElementById('txType').value = type;
  document.getElementById('optDeposit').classList.toggle('active', type === 'deposit');
  document.getElementById('optExpense').classList.toggle('active', type === 'expense');
}

function openQuickModal(kind) {
  switchTab('deposit');
  if (kind === 'pix') {
    setTxType('deposit');
    document.getElementById('txTitle').value = 'Depósito via Pix';
    document.getElementById('txCategory').value = 'Depósito';
  } else {
    setTxType('expense');
    document.getElementById('txTitle').value = '';
    document.getElementById('txCategory').value = 'Alimentação';
  }
}

function switchTab(tabName) {
  document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));

  document.getElementById(`tab-${tabName}`).classList.add('active');
  document.querySelector(`.nav-item[data-tab="${tabName}"]`).classList.add('active');

  if (tabName === 'analytics' || tabName === 'home') {
    renderCharts();
  }
}

function closeModal(id) {
  document.getElementById(id).classList.remove('show');
}

function calculateTotals() {
  let deposits = 0;
  let expenses = 0;
  const byCategory = {};

  state.transactions.forEach(t => {
    if (t.type === 'deposit') {
      deposits += t.amount;
    } else {
      expenses += t.amount;
      byCategory[t.category] = (byCategory[t.category] || 0) + t.amount;
    }
  });

  const balance = deposits - expenses;
  const yieldEst = balance > 0 ? balance * 0.0085 : 0; // Estimativa mensal ~0,85%
  return { deposits, expenses, balance, yieldEst, byCategory };
}

function renderAll() {
  if (!state.user) return;
  document.getElementById('headerGreeting').textContent = `Olá, ${state.user.name}`;
  document.getElementById('avatarInitial').textContent = state.user.name.charAt(0).toUpperCase();

  const { deposits, expenses, balance, yieldEst, byCategory } = calculateTotals();
  const budget = state.user.budget || 3500;
  const pct = Math.min(100, Math.round((expenses / budget) * 100));

  document.getElementById('totalBalance').textContent = formatBRL(balance);
  document.getElementById('monthYield').textContent = `+${formatBRL(yieldEst)}`;
  document.getElementById('homeSpentValue').textContent = formatBRL(expenses);
  document.getElementById('homeBudgetValue').textContent = formatBRL(budget);

  const bar = document.getElementById('homeBudgetBar');
  bar.style.width = `${pct}%`;
  bar.style.background = expenses > budget ? '#EF4444' : '#1EB980';

  const statusText = expenses > budget
    ? `Orçamento excedido em ${formatBRL(expenses - budget)}`
    : `Dentro do orçamento - Sobrando ${formatBRL(budget - expenses)}`;
  document.getElementById('homeBudgetStatus').textContent = statusText;

  document.getElementById('statDeposits').textContent = `+${formatBRL(deposits)}`;
  document.getElementById('statExpenses').textContent = `-${formatBRL(expenses)}`;
  document.getElementById('analyticsTotalExpenses').textContent = formatBRL(expenses);
  document.getElementById('analyticsBudgetPill').textContent = expenses > budget ? 'Acima do orçamento' : 'Dentro do orçamento';

  renderGoals();
  renderStatement();
  renderCategories(byCategory);
  renderCharts();
  lucide.createIcons();
}

function renderGoals() {
  const homeList = document.getElementById('homeGoalsList');
  const fullList = document.getElementById('goalsFullList');

  if (state.goals.length === 0) {
    homeList.innerHTML = '<p style="font-size:0.85rem;color:#64748B;">Nenhuma meta criada ainda.</p>';
    fullList.innerHTML = '<div class="card"><p style="color:#64748B;">Clique em "+ Nova Meta" para começar.</p></div>';
    return;
  }

  homeList.innerHTML = state.goals.map(g => {
    const pct = Math.min(100, Math.round((g.current / g.target) * 100));
    return `
      <div class="goal-mini-card">
        <div class="goal-mini-top">
          <span class="goal-pct-badge">${pct}%</span>
        </div>
        <h4>${g.name}</h4>
        <p class="privacy-target">${formatBRL(g.current)}</p>
        <p class="privacy-target">de ${formatBRL(g.target)}</p>
      </div>
    `;
  }).join('');

  fullList.innerHTML = state.goals.map(g => {
    const pct = Math.min(100, Math.round((g.current / g.target) * 100));
    return `
      <div class="goal-full-card">
        <div class="goal-full-header">
          <strong>${g.name}</strong>
          <span class="goal-pct-badge">${pct}%</span>
        </div>
        <p class="tx-meta privacy-target">${formatBRL(g.current)} de ${formatBRL(g.target)}</p>
        <div class="progress-bar-bg">
          <div class="progress-bar-fill" style="width:${pct}%"></div>
        </div>
        <div class="goal-full-actions">
          <button class="btn-sm-primary" onclick="addGoalDeposit(${g.id})">+ Guardar Valor</button>
          <button class="btn-danger-outline" style="padding:5px 10px;font-size:0.75rem;" onclick="deleteGoal(${g.id})">Excluir</button>
        </div>
      </div>
    `;
  }).join('');
}

function addGoalDeposit(id) {
  const val = parseFloat(prompt('Quanto deseja guardar nessa meta? (R$)'));
  if (!val || val <= 0) return;
  const g = state.goals.find(item => item.id === id);
  if (g) {
    g.current += val;
    saveState();
    renderAll();
  }
}

function deleteGoal(id) {
  if (!confirm('Excluir esta meta?')) return;
  state.goals = state.goals.filter(item => item.id !== id);
  saveState();
  renderAll();
}

function renderStatement() {
  const filter = document.getElementById('filterType').value;
  const list = document.getElementById('statementList');

  const filtered = state.transactions.filter(t => filter === 'all' || t.type === filter);
  if (filtered.length === 0) {
    list.innerHTML = '<div class="card"><p style="color:#64748B;text-align:center;">Nenhum lançamento encontrado.</p></div>';
    return;
  }

  list.innerHTML = filtered.map(t => `
    <div class="tx-item">
      <div class="tx-left">
        <div class="tx-icon ${t.type}">
          <i data-lucide="${t.type === 'deposit' ? 'arrow-up-right' : 'arrow-down-left'}"></i>
        </div>
        <div>
          <div class="tx-title">${t.title}</div>
          <div class="tx-meta">${t.category} • ${t.date.split('-').reverse().join('/')}</div>
        </div>
      </div>
      <div class="tx-right">
        <span class="tx-amount ${t.type === 'deposit' ? 'text-green' : 'text-red'} privacy-target">
          ${t.type === 'deposit' ? '+' : '-'} ${formatBRL(t.amount)}
        </span>
        <button class="btn-del-tx" onclick="deleteTx(${t.id})">Excluir</button>
      </div>
    </div>
  `).join('');

  lucide.createIcons();
}

function deleteTx(id) {
  if (!confirm('Remover este lançamento?')) return;
  state.transactions = state.transactions.filter(t => t.id !== id);
  saveState();
  renderAll();
}

function renderCategories(byCategory) {
  const grid = document.getElementById('categoriesGrid');
  const entries = Object.entries(byCategory);
  if (entries.length === 0) {
    grid.innerHTML = '<p style="color:#64748B;font-size:0.85rem;">Sem gastos registrados.</p>';
    return;
  }
  grid.innerHTML = entries.map(([cat, val]) => `
    <div class="cat-card">
      <span>${cat}</span>
      <strong class="privacy-target">${formatBRL(val)}</strong>
    </div>
  `).join('');
}

function renderCharts() {
  const { byCategory } = calculateTotals();
  const labels = Object.keys(byCategory);
  const data = Object.values(byCategory);
  const colors = ['#0D3B56', '#EF4444', '#F59E0B', '#7C3AED', '#1EB980', '#3B82F6'];

  const chartData = labels.length ? data : [1];
  const chartLabels = labels.length ? labels : ['Sem gastos'];
  const chartColors = labels.length ? colors.slice(0, labels.length) : ['#E2E8F0'];

  const homeCtx = document.getElementById('homeDonutChart').getContext('2d');
  if (homeChart) homeChart.destroy();
  homeChart = new Chart(homeCtx, {
    type: 'doughnut',
    data: { labels: chartLabels, datasets: [{ data: chartData, backgroundColor: chartColors, borderWidth: 0 }] },
    options: { cutout: '68%', plugins: { legend: { display: false } } }
  });

  const analyticsCtx = document.getElementById('analyticsDonutChart').getContext('2d');
  if (analyticsChart) analyticsChart.destroy();
  analyticsChart = new Chart(analyticsCtx, {
    type: 'doughnut',
    data: { labels: chartLabels, datasets: [{ data: chartData, backgroundColor: chartColors, borderWidth: 2 }] },
    options: { cutout: '60%', plugins: { legend: { position: 'bottom' } } }
  });
}

function exportCSV() {
  let csv = 'Data,Tipo,Categoria,Descricao,Valor\n';
  state.transactions.forEach(t => {
    csv += `${t.date},${t.type},${t.category},"${t.title}",${t.amount}\n`;
  });
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'extrato-poupamais.csv';
  link.click();
}
