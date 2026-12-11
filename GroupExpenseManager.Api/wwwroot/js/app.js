// app.js

let currentGroupId = "";
const apiUrl = "/api/expenses";
let currentItems = [];

document.addEventListener('DOMContentLoaded', () => {
    loadGroups();
    loadUsersForSelect();
    loadUsersForCheckboxes();
});

function loadGroups() {
    fetch('/api/groups')
        .then(response => {
            if (!response.ok) throw new Error('Failed to load groups');
            return response.json();
        })
        .then(data => {
            renderGroups(data);
            if (data.length > 0) {
                currentGroupId = data[0].id;
                loadExpenses();
            } else {
                currentGroupId = "";
                document.getElementById('expenseTableBody').innerHTML = `<tr><td colspan="5" style="text-align: center; color: var(--text-muted);">Vui lòng tạo nhóm trước.</td></tr>`;
            }
        })
        .catch(error => {
            console.error('Error fetching groups:', error);
            document.getElementById('groupList').innerHTML = `<li class="category-item">Lỗi tải nhóm</li>`;
        });
}

function renderGroups(groups) {
    const groupList = document.getElementById('groupList');
    if (!groups || groups.length === 0) {
        groupList.innerHTML = `<li class="category-item active">Chưa có nhóm</li>`;
        return;
    }

    groupList.innerHTML = groups.map((g, index) => `
        <li class="category-item ${index === 0 ? 'active' : ''}" onclick="selectGroup(this, '${escapeHtml(g.id)}')">
            <i class="fa-solid fa-users"></i> ${escapeHtml(g.name)}
        </li>
    `).join('');
}

function loadUsersForSelect() {
    const select = document.getElementById('paidBy');

    fetch('/api/users')
        .then(response => response.json())
        .then(data => {
            select.innerHTML = '<option value="">Chọn người trả</option>' +
                data.map(u => `<option value="${escapeHtml(u.id)}">${escapeHtml(u.name)}</option>`).join('');
        })
        .catch(error => console.error('Error fetching users for select:', error));
}

function loadUsersForCheckboxes() {
    const container = document.getElementById('itemParticipantsList');

    fetch('/api/users')
        .then(response => response.json())
        .then(data => {
            if (!data || data.length === 0) {
                container.innerHTML = '<span style="color: var(--text-muted);">Chưa có người dùng nào.</span>';
                return;
            }

            container.innerHTML = data.map(u => `
                <label class="checkbox-item">
                    <input type="checkbox" name="itemParticipants" value="${escapeHtml(u.id)}">
                    <span>${escapeHtml(u.name)}</span>
                </label>
            `).join('');
        })
        .catch(error => console.error('Error fetching users for checkboxes:', error));
}

function loadExpenses() {
    if (!currentGroupId) return;

    const date = document.getElementById('expenseDate').value;
    const tableBody = document.getElementById('expenseTableBody');

    tableBody.innerHTML = `<tr><td colspan="5" style="text-align: center; color: var(--text-muted);">Đang tải dữ liệu...</td></tr>`;

    let url = `${apiUrl}?groupId=${encodeURIComponent(currentGroupId)}`;
    if (date) {
        url += `&date=${encodeURIComponent(date)}`;
    }

    fetch(url)
        .then(response => {
            if (!response.ok) throw new Error('Network response was not ok');
            return response.json();
        })
        .then(data => {
            renderExpenses(data);
        })
        .catch(error => {
            console.error('Error fetching expenses:', error);
            tableBody.innerHTML = `<tr><td colspan="5" style="text-align: center; color: #ef4444;">Lỗi tải dữ liệu từ server!</td></tr>`;
        });
}

function renderExpenses(expenses) {
    const tableBody = document.getElementById('expenseTableBody');

    if (!expenses || expenses.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="5" style="text-align: center; color: var(--text-muted);">Không có chi tiêu nào.</td></tr>`;
        return;
    }

    expenses.sort((a, b) => new Date(b.date) - new Date(a.date));

    tableBody.innerHTML = expenses.map(exp => {
        const splitsHtml = exp.splits && exp.splits.length > 0
            ? `<div style="display: flex; flex-wrap: wrap; gap: 6px;">` +
              exp.splits.map(s => `
                <span class="chip" style="background: rgba(255, 255, 255, 0.05); border: 1px solid rgba(255, 255, 255, 0.1); color: #e2e8f0; display: inline-flex; align-items: center; gap: 4px; padding: 4px 10px; border-radius: 12px; font-size: 0.8rem;">
                    <span style="font-weight: 500; color: #94a3b8;">${escapeHtml(s.userName)}:</span>
                    <span style="color: #38bdf8; font-weight: 600;">${formatMoney(s.owedAmount)}</span>
                </span>
              `).join('') +
              `</div>`
            : '<span style="color: var(--text-muted);">Chưa chia</span>';

        const dateTimeStr = new Date(exp.date).toLocaleString('vi-VN', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        });

        let titleHtml = `<div style="font-weight: 600; color: #f8fafc;">${escapeHtml(exp.title)}</div>`;
        try {
            const items = JSON.parse(exp.title);
            if (Array.isArray(items)) {
                titleHtml = `
                    <div style="background: rgba(0,0,0,0.1); padding: 8px; border-radius: 6px;">
                        <div style="font-size: 0.8rem; color: var(--text-muted); margin-bottom: 4px;">Danh sách đồ:</div>
                        <ul style="margin: 0; padding-left: 15px; font-size: 0.85rem; color: #f8fafc;">
                            ${items.map(item => `<li>${escapeHtml(item.name)} (${formatMoney(item.price)})</li>`).join('')}
                        </ul>
                    </div>
                `;
            }
        } catch {
            // Not JSON, use plain text
        }

        const statusBadge = exp.isSettled
            ? `<span class="status-badge status-badge--settled">Đã quyết toán</span>`
            : `<span class="status-badge status-badge--pending">Chưa quyết toán</span>`;

        return `
            <tr>
                <td>
                    ${titleHtml}
                    <div style="font-size: 0.75rem; color: #64748b; margin-top: 4px; display: flex; align-items: center; gap: 4px;">
                        <i class="fa-regular fa-clock"></i> ${escapeHtml(dateTimeStr)}
                    </div>
                    ${statusBadge}
                </td>
                <td>
                    <span class="chip" style="background: rgba(99, 102, 241, 0.15); border: 1px solid rgba(99, 102, 241, 0.2); color: #818cf8; font-weight: 500; padding: 4px 10px; border-radius: 12px; display: inline-flex; align-items: center; gap: 4px;">
                        <i class="fa-solid fa-user" style="font-size: 0.7rem;"></i>${escapeHtml(exp.paidByName || 'N/A')}
                    </span>
                </td>
                <td>
                    <span style="font-weight: 700; color: #10b981; font-size: 1.1rem;">${formatMoney(exp.amount)}</span>
                </td>
                <td>${splitsHtml}</td>
                <td>
                    <button class="btn" style="padding: 6px 10px; font-size: 0.8rem; background: rgba(239, 68, 68, 0.1); color: #ef4444; border: 1px solid rgba(239, 68, 68, 0.2); border-radius: 8px;"
                            onclick="deleteExpense('${escapeHtml(exp.id)}')">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

async function deleteExpense(id) {
    if (!confirm('Bạn có chắc chắn muốn xóa khoản chi này?')) return;

    try {
        const response = await fetch(`${apiUrl}/${encodeURIComponent(id)}`, { method: 'DELETE' });
        if (response.ok) {
            loadExpenses();
        } else {
            alert(await extractErrorMessage(response, 'Xóa thất bại!'));
        }
    } catch (error) {
        console.error('Error deleting expense:', error);
    }
}

function openModal() {
    document.getElementById('expenseModal').style.display = 'flex';
    document.getElementById('paidBy').value = '';
    const filterDate = document.getElementById('expenseDate').value;
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('modalExpenseDate').value = filterDate || today;

    currentItems = [];
    renderItems();
    hideAddItemForm();
}

function closeModal() {
    document.getElementById('expenseModal').style.display = 'none';
}

async function saveExpense() {
    const date = document.getElementById('modalExpenseDate').value;
    const paidById = document.getElementById('paidBy').value;

    if (!paidById || currentItems.length === 0) {
        alert('Vui lòng chọn người trả và thêm ít nhất 1 món đồ!');
        return;
    }

    if (!currentGroupId) {
        alert('Vui lòng chọn nhóm!');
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

    let totalAmount = 0;
    const userSplits = {};

    currentItems.forEach(item => {
        totalAmount += item.price;
        const share = item.price / item.participantIds.length;
        item.participantIds.forEach(userId => {
            userSplits[userId] = (userSplits[userId] || 0) + share;
        });
    });

    const splitsList = Object.keys(userSplits).map(userId => ({
        userId: userId,
        owedAmount: Math.round(userSplits[userId] * 100) / 100
    }));

    const dto = {
        title: JSON.stringify(currentItems),
        amount: totalAmount,
        date: localDateStr,
        groupId: currentGroupId,
        paidById: paidById,
        splits: splitsList
    };

    try {
        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(dto)
        });

        if (response.ok) {
            closeModal();
            loadExpenses();
        } else {
            alert(await extractErrorMessage(response, 'Lưu thất bại!'));
        }
    } catch (error) {
        console.error('Error saving expense:', error);
    }
}

function showAddItemForm() {
    document.getElementById('addItemForm').style.display = 'block';
    document.getElementById('itemName').value = '';
    document.getElementById('itemPrice').value = '';
    document.querySelectorAll('input[name="itemParticipants"]').forEach(cb => cb.checked = false);
}

function hideAddItemForm() {
    document.getElementById('addItemForm').style.display = 'none';
}

function addItem() {
    const name = document.getElementById('itemName').value.trim();
    const price = parseFloat(document.getElementById('itemPrice').value);
    const checkboxes = document.querySelectorAll('input[name="itemParticipants"]:checked');
    const participantIds = Array.from(checkboxes).map(cb => cb.value);

    if (!name || isNaN(price) || price <= 0 || participantIds.length === 0) {
        alert('Vui lòng nhập đầy đủ tên đồ, giá (> 0) và chọn ít nhất 1 người tham gia!');
        return;
    }

    currentItems.push({ name, price, participantIds });
    renderItems();
    hideAddItemForm();
}

function renderItems() {
    const container = document.getElementById('itemsList');
    const totalSpan = document.getElementById('totalAmount');

    if (currentItems.length === 0) {
        container.innerHTML = '<span style="color: var(--text-muted);">Chưa có món nào được thêm.</span>';
        totalSpan.textContent = '0 đ';
        return;
    }

    let total = 0;
    container.innerHTML = currentItems.map((item, index) => {
        total += item.price;
        return `
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 5px; padding: 5px; background: rgba(255,255,255,0.02); border-radius: 4px;">
                <div>
                    <div style="font-weight: 600;">${escapeHtml(item.name)}</div>
                    <div style="font-size: 0.8rem; color: var(--text-muted);">Số người: ${item.participantIds.length}</div>
                </div>
                <div style="display: flex; align-items: center; gap: 10px;">
                    <span style="color: #10b981; font-weight: 600;">${formatMoney(item.price)}</span>
                    <button class="btn" style="padding: 2px 6px; font-size: 0.8rem; background: #ef4444;" onclick="removeItem(${index})">
                        <i class="fa-solid fa-times"></i>
                    </button>
                </div>
            </div>
        `;
    }).join('');

    totalSpan.textContent = formatMoney(total);
}

function removeItem(index) {
    currentItems.splice(index, 1);
    renderItems();
}

function selectAllItemParticipants() {
    document.querySelectorAll('input[name="itemParticipants"]').forEach(cb => cb.checked = true);
}

function selectGroup(element, groupId) {
    document.querySelectorAll('.category-item').forEach(el => el.classList.remove('active'));
    element.classList.add('active');
    currentGroupId = groupId;
    loadExpenses();
}
