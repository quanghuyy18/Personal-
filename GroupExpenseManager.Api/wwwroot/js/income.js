// income.js - Personal Income Tracking (stored in localStorage for instant personal use)

const STORAGE_KEY = 'personal_incomes_v1';

document.addEventListener('DOMContentLoaded', () => {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    document.getElementById('incomeMonth').value = `${yyyy}-${mm}`;
    renderIncomes();
});

function getIncomes() {
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    } catch {
        return [];
    }
}

function setIncomes(list) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

function renderIncomes() {
    const monthFilter = document.getElementById('incomeMonth').value;
    const tableBody = document.getElementById('incomeTableBody');
    let list = getIncomes();

    if (monthFilter) {
        list = list.filter(item => item.date && item.date.startsWith(monthFilter));
    }

    list.sort((a, b) => new Date(b.date) - new Date(a.date));

    if (list.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="3" class="empty-state">Chưa có khoản thu nhập nào trong tháng này.</td></tr>`;
        return;
    }

    tableBody.innerHTML = list.map(item => `
        <tr>
            <td>
                <div class="expense-title">${escapeHtml(item.title)}</div>
                <div class="expense-meta">
                    <i class="fa-regular fa-calendar"></i> ${escapeHtml(new Date(item.date).toLocaleDateString('vi-VN'))}
                </div>
            </td>
            <td><span class="amount">+${formatMoney(item.amount)}</span></td>
            <td>
                <button class="btn btn-icon btn-icon-delete" onclick="deleteIncome('${escapeHtml(item.id)}')" title="Xóa">
                    <i class="fa-solid fa-trash"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

function openModal() {
    document.getElementById('incomeDate').value = new Date().toISOString().split('T')[0];
    document.getElementById('incomeTitle').value = '';
    document.getElementById('incomeAmount').value = '';
    document.getElementById('incomeModal').style.display = 'flex';
}

function closeModal() {
    document.getElementById('incomeModal').style.display = 'none';
}

function saveIncome() {
    const date = document.getElementById('incomeDate').value;
    const title = document.getElementById('incomeTitle').value.trim();
    const amount = parseFloat(document.getElementById('incomeAmount').value);

    if (!title || isNaN(amount) || amount <= 0) {
        alert('Vui lòng nhập nguồn thu nhập và số tiền lớn hơn 0!');
        return;
    }

    const list = getIncomes();
    list.push({
        id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
        date: date || new Date().toISOString().split('T')[0],
        title,
        amount
    });
    setIncomes(list);
    closeModal();
    renderIncomes();
}

function deleteIncome(id) {
    if (!confirm('Bạn có chắc chắn muốn xóa khoản thu nhập này?')) return;
    const list = getIncomes().filter(x => x.id !== id);
    setIncomes(list);
    renderIncomes();
}
