// app.js - Personal Expense Tracking

const apiUrl = "/api/expenses";
let personalGroupId = "";
let personalUserId = "";
let expensesById = {};

document.addEventListener('DOMContentLoaded', async () => {
    await ensurePersonalContext();
    await loadExpenses();
});

async function ensurePersonalContext() {
    try {
        const [groupsRes, usersRes] = await Promise.all([
            fetch('/api/groups'),
            fetch('/api/users')
        ]);

        const groups = groupsRes.ok ? await groupsRes.json() : [];
        const users = usersRes.ok ? await usersRes.json() : [];

        if (groups.length > 0) {
            const personal = groups.find(g => g.code === 'PERSONAL') || groups[0];
            personalGroupId = personal.id;
        } else {
            const createGroupRes = await fetch('/api/groups', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    code: 'PERSONAL',
                    name: 'Chi tiêu cá nhân',
                    description: 'Quỹ chi tiêu cá nhân mặc định',
                    amount: 0,
                    contributorId: null
                })
            });
            if (createGroupRes.ok) {
                personalGroupId = await createGroupRes.json();
            }
        }

        if (users.length > 0) {
            personalUserId = users[0].id;
        } else {
            const createUserRes = await fetch('/api/users', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: 'Cá nhân',
                    phoneNumber: null
                })
            });
            if (createUserRes.ok) {
                personalUserId = await createUserRes.json();
            }
        }
    } catch (error) {
        console.error('Error initializing personal context:', error);
    }
}

async function loadExpenses() {
    const tableBody = document.getElementById('expenseTableBody');

    if (!personalGroupId) {
        tableBody.innerHTML = `<tr><td colspan="3" class="empty-state">Chưa có chi tiêu nào. Hãy bấm "+ Thêm Chi Tiêu" để bắt đầu.</td></tr>`;
        return;
    }

    const date = document.getElementById('expenseDate').value;
    tableBody.innerHTML = `<tr><td colspan="3" class="empty-state">Đang tải dữ liệu...</td></tr>`;

    let url = `${apiUrl}?groupId=${encodeURIComponent(personalGroupId)}`;
    if (date) {
        url += `&date=${encodeURIComponent(date)}`;
    }

    try {
        const response = await fetch(url);
        if (!response.ok) throw new Error('Network response was not ok');
        const data = await response.json();
        renderExpenses(data);
    } catch (error) {
        console.error('Error fetching expenses:', error);
        tableBody.innerHTML = `<tr><td colspan="3" class="empty-state" style="color: var(--danger);">Lỗi tải dữ liệu từ server!</td></tr>`;
    }
}

function formatExpenseTitle(rawTitle) {
    try {
        const items = JSON.parse(rawTitle);
        if (Array.isArray(items) && items.length > 0) {
            return items.map(i => `${escapeHtml(i.name)} (${formatMoney(i.price)})`).join(', ');
        }
    } catch {
        // Plain text title
    }
    return escapeHtml(rawTitle);
}

function renderExpenses(expenses) {
    const tableBody = document.getElementById('expenseTableBody');
    expensesById = {};

    if (!expenses || expenses.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="3" class="empty-state">Không có chi tiêu nào trong khoảng thời gian này.</td></tr>`;
        return;
    }

    expenses.sort((a, b) => new Date(b.date) - new Date(a.date));
    expenses.forEach(exp => { expensesById[exp.id] = exp; });

    tableBody.innerHTML = expenses.map(exp => {
        const dateTimeStr = new Date(exp.date).toLocaleString('vi-VN', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        });

        return `
            <tr>
                <td>
                    <div class="expense-title">${formatExpenseTitle(exp.title)}</div>
                    <div class="expense-meta">
                        <i class="fa-regular fa-clock"></i> ${escapeHtml(dateTimeStr)}
                    </div>
                </td>
                <td>
                    <span class="amount-expense">${formatMoney(exp.amount)}</span>
                </td>
                <td>
                    <div style="display: flex; gap: 8px;">
                        <button class="btn btn-icon btn-icon-edit" onclick="openEditModal('${escapeHtml(exp.id)}')" title="Chỉnh sửa">
                            <i class="fa-solid fa-pen"></i>
                        </button>
                        <button class="btn btn-icon btn-icon-delete" onclick="deleteExpense('${escapeHtml(exp.id)}')" title="Xóa">
                            <i class="fa-solid fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

function openModal() {
    document.getElementById('modalTitle').innerText = 'Thêm Chi Tiêu Mới';
    document.getElementById('expenseId').value = '';
    const filterDate = document.getElementById('expenseDate').value;
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('modalExpenseDate').value = filterDate || today;
    document.getElementById('expenseTitle').value = '';
    document.getElementById('expenseAmount').value = '';
    document.getElementById('expenseModal').style.display = 'flex';
}

function openEditModal(id) {
    const exp = expensesById[id];
    if (!exp) return;

    document.getElementById('modalTitle').innerText = 'Chỉnh Sửa Chi Tiêu';
    document.getElementById('expenseId').value = exp.id;
    document.getElementById('modalExpenseDate').value = new Date(exp.date).toISOString().split('T')[0];

    let plainTitle = exp.title;
    try {
        const items = JSON.parse(exp.title);
        if (Array.isArray(items) && items.length > 0) {
            plainTitle = items.map(i => i.name).join(', ');
        }
    } catch {
        // Keep plain title
    }

    document.getElementById('expenseTitle').value = plainTitle;
    document.getElementById('expenseAmount').value = exp.amount;
    document.getElementById('expenseModal').style.display = 'flex';
}

function closeModal() {
    document.getElementById('expenseModal').style.display = 'none';
}

async function saveExpense() {
    if (!personalGroupId || !personalUserId) {
        await ensurePersonalContext();
    }

    const id = document.getElementById('expenseId').value;
    const date = document.getElementById('modalExpenseDate').value;
    const title = document.getElementById('expenseTitle').value.trim();
    const amount = parseFloat(document.getElementById('expenseAmount').value);

    if (!title || isNaN(amount) || amount <= 0) {
        alert('Vui lòng nhập tên khoản chi và số tiền lớn hơn 0!');
        return;
    }

    const now = new Date();
    let selectedDate;
    if (date) {
        const [year, month, day] = date.split('-').map(Number);
        selectedDate = new Date(year, month - 1, day, now.getHours(), now.getMinutes(), now.getSeconds());
    } else {
        selectedDate = now;
    }

    const tzoffset = selectedDate.getTimezoneOffset() * 60000;
    const localDateStr = (new Date(selectedDate - tzoffset)).toISOString().slice(0, -1);

    const splits = [{ userId: personalUserId, owedAmount: amount }];

    const method = id ? 'PUT' : 'POST';
    const url = id ? `${apiUrl}/${encodeURIComponent(id)}` : apiUrl;
    const dto = id
        ? { title, amount, date: localDateStr, paidById: personalUserId, splits }
        : { title, amount, date: localDateStr, groupId: personalGroupId, paidById: personalUserId, splits };

    try {
        const response = await fetch(url, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(dto)
        });

        if (response.ok) {
            closeModal();
            await loadExpenses();
        } else {
            alert(await extractErrorMessage(response, 'Lưu thất bại!'));
        }
    } catch (error) {
        console.error('Error saving expense:', error);
    }
}

async function deleteExpense(id) {
    if (!confirm('Bạn có chắc chắn muốn xóa khoản chi này?')) return;

    try {
        const response = await fetch(`${apiUrl}/${encodeURIComponent(id)}`, { method: 'DELETE' });
        if (response.ok) {
            await loadExpenses();
        } else {
            alert(await extractErrorMessage(response, 'Xóa thất bại!'));
        }
    } catch (error) {
        console.error('Error deleting expense:', error);
    }
}
