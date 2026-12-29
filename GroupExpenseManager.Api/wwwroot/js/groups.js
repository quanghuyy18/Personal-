// groups.js

const apiUrl = "/api/groups";
let groupsById = {};

document.addEventListener('DOMContentLoaded', () => {
    loadGroups();
    loadUsersForSelect();
});

function loadGroups() {
    const search = document.getElementById('searchInput').value;
    const tableBody = document.getElementById('groupTableBody');
    tableBody.innerHTML = `<tr><td colspan="5" style="text-align: center; color: var(--text-muted);">Đang tải dữ liệu...</td></tr>`;

    let url = apiUrl;
    if (search) {
        url += `?search=${encodeURIComponent(search)}`;
    }

    fetch(url)
        .then(response => {
            if (!response.ok) throw new Error('Failed to load groups');
            return response.json();
        })
        .then(data => {
            renderGroups(data);
        })
        .catch(error => {
            console.error('Error fetching groups:', error);
            tableBody.innerHTML = `<tr><td colspan="5" style="text-align: center; color: #ef4444;">Lỗi tải dữ liệu!</td></tr>`;
        });
}

function renderGroups(groups) {
    const tableBody = document.getElementById('groupTableBody');
    groupsById = {};

    if (!groups || groups.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="5" style="text-align: center; color: var(--text-muted);">Chưa có nhóm nào.</td></tr>`;
        return;
    }

    groups.forEach(g => { groupsById[g.id] = g; });

    tableBody.innerHTML = groups.map(group => `
        <tr>
            <td>${escapeHtml(group.code)}</td>
            <td>${escapeHtml(group.name)}</td>
            <td><span class="amount">${formatMoney(group.amount)}</span></td>
            <td><span class="chip">${escapeHtml(group.contributorName || 'N/A')}</span></td>
            <td>
                <div style="display: flex; gap: 8px;">
                    <button class="btn btn-icon btn-icon-edit" onclick="openEditModal('${escapeHtml(group.id)}')" title="Chỉnh sửa">
                        <i class="fa-solid fa-pen"></i>
                    </button>
                    <button class="btn btn-icon btn-icon-delete" onclick="deleteGroup('${escapeHtml(group.id)}')" title="Xóa">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

function loadUsersForSelect() {
    const select = document.getElementById('contributorId');

    fetch('/api/users')
        .then(response => response.json())
        .then(data => {
            select.innerHTML = '<option value="">Chọn người đóng góp</option>' +
                data.map(u => `<option value="${escapeHtml(u.id)}">${escapeHtml(u.name)}</option>`).join('');
        })
        .catch(error => console.error('Error fetching users:', error));
}

function openModal() {
    document.getElementById('modalTitle').innerText = "Thêm Nhóm Mới";
    document.getElementById('groupId').value = "";
    document.getElementById('groupCode').value = "";
    document.getElementById('groupName').value = "";
    document.getElementById('groupDescription').value = "";
    document.getElementById('groupAmount').value = "";
    document.getElementById('contributorId').value = "";
    document.getElementById('groupModal').style.display = 'flex';
}

function openEditModal(id) {
    const group = groupsById[id];
    if (!group) return;

    document.getElementById('modalTitle').innerText = "Chỉnh Sửa Nhóm";
    document.getElementById('groupId').value = group.id;
    document.getElementById('groupCode').value = group.code || "";
    document.getElementById('groupName').value = group.name || "";
    document.getElementById('groupDescription').value = group.description || "";
    document.getElementById('groupAmount').value = group.amount ?? 0;
    document.getElementById('contributorId').value = group.contributorId || "";
    document.getElementById('groupModal').style.display = 'flex';
}

function closeModal() {
    document.getElementById('groupModal').style.display = 'none';
}

async function saveGroup() {
    const id = document.getElementById('groupId').value;
    const code = document.getElementById('groupCode').value.trim();
    const name = document.getElementById('groupName').value.trim();
    const description = document.getElementById('groupDescription').value.trim();
    const amount = parseFloat(document.getElementById('groupAmount').value);
    const contributorId = document.getElementById('contributorId').value;

    if (!code || !name || isNaN(amount) || amount < 0) {
        alert('Vui lòng nhập đầy đủ mã nhóm, tên nhóm và số tiền quỹ hợp lệ (>= 0)!');
        return;
    }

    const dto = {
        code,
        name,
        description,
        amount,
        contributorId: contributorId || null
    };

    const method = id ? 'PUT' : 'POST';
    const url = id ? `${apiUrl}/${encodeURIComponent(id)}` : apiUrl;

    try {
        const response = await fetch(url, {
            method: method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(dto)
        });

        if (response.ok) {
            closeModal();
            loadGroups();
        } else {
            alert(await extractErrorMessage(response, 'Lưu thất bại!'));
        }
    } catch (error) {
        console.error('Error saving group:', error);
    }
}

async function deleteGroup(id) {
    if (!confirm('Bạn có chắc chắn muốn xóa nhóm này?')) return;

    try {
        const response = await fetch(`${apiUrl}/${encodeURIComponent(id)}`, { method: 'DELETE' });
        if (response.ok) {
            loadGroups();
        } else {
            alert(await extractErrorMessage(response, 'Xóa thất bại!'));
        }
    } catch (error) {
        console.error('Error deleting group:', error);
    }
}
