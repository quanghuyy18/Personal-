// reports.js - Monthly Expense & Income Report

document.addEventListener('DOMContentLoaded', () => {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    document.getElementById('reportMonth').value = `${yyyy}-${mm}`;
    loadMonthlyReport();
});

async function loadMonthlyReport() {
    const monthVal = document.getElementById('reportMonth').value;
    const tableBody = document.getElementById('reportTableBody');
    tableBody.innerHTML = `<tr><td colspan="3" class="empty-state">Đang tải dữ liệu...</td></tr>`;

    try {
        const groupsRes = await fetch('/api/groups');
        const groups = groupsRes.ok ? await groupsRes.json() : [];

        let allExpenses = [];
        for (const group of groups) {
            const res = await fetch(`/api/expenses?groupId=${encodeURIComponent(group.id)}`);
            if (res.ok) {
                const items = await res.json();
                allExpenses = allExpenses.concat(items);
            }
        }

        const filtered = monthVal
            ? allExpenses.filter(e => {
                const d = new Date(e.date);
                const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
                return ym === monthVal;
            })
            : allExpenses;

        filtered.sort((a, b) => new Date(b.date) - new Date(a.date));

        const totalExpense = filtered.reduce((sum, e) => sum + (e.amount || 0), 0);
        document.getElementById('monthlyExpenseTotal').textContent = formatMoney(totalExpense);
        document.getElementById('monthlyExpenseCount').textContent = String(filtered.length);

        let incomes = [];
        try {
            incomes = JSON.parse(localStorage.getItem('personal_incomes_v1') || '[]');
        } catch {
            incomes = [];
        }
        const monthIncomes = monthVal ? incomes.filter(i => i.date && i.date.startsWith(monthVal)) : incomes;
        const totalIncome = monthIncomes.reduce((sum, i) => sum + (i.amount || 0), 0);
        document.getElementById('monthlyIncomeTotal').textContent = formatMoney(totalIncome);

        if (filtered.length === 0) {
            tableBody.innerHTML = `<tr><td colspan="3" class="empty-state">Không có khoản chi nào trong tháng này.</td></tr>`;
            return;
        }

        tableBody.innerHTML = filtered.map(exp => `
            <tr>
                <td>${escapeHtml(new Date(exp.date).toLocaleDateString('vi-VN'))}</td>
                <td class="expense-title">${escapeHtml(exp.title)}</td>
                <td><span class="amount-expense">${formatMoney(exp.amount)}</span></td>
            </tr>
        `).join('');
    } catch (error) {
        console.error('Error loading monthly report:', error);
        tableBody.innerHTML = `<tr><td colspan="3" class="empty-state" style="color: var(--danger);">Lỗi tải báo cáo!</td></tr>`;
    }
}
