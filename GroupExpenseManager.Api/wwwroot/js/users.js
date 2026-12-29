// users.js

const apiUrl = "/api/users";
let usersById = {};

document.addEventListener('DOMContentLoaded', () => {
    loadUsers();
});

function loadUsers() {
    const tableBody = document.getElementById('userTableBody');
    tableBody.innerHTML = `<tr><td colspan="3" style="text-align: center; color: var(--text-muted);">Đang tải dữ liệu...</td></tr>`;

    fetch(apiUrl)
        .then(response => {
            if (!response.ok) throw new Error('Failed to load users');
            return response.json();
        })
        .then(data => {
            renderUsers(data);
        })
        .catch(error => {
            console.error('Error fetching users:', error);
            tableBody.innerHTML = `<tr><td colspan="3" style="text-align: center; color: #ef4444;">Lỗi tải dữ liệu!</td></tr>`;
        });
}

function renderUsers(users) {
    const tableBody = document.getElementById('userTableBody');
    usersById = {};

    if (!users || users.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="3" style="text-align: center; color: var(--text-muted);">Chưa có người dùng nào.</td></tr>`;
        return;
    }

    users.forEach(u => { usersById[u.id] = u; });

    tableBody.innerHTML = users.map(user => `
        <tr>
            <td>${escapeHtml(user.name)}</td>
            <td>${escapeHtml(user.phoneNumber || '')}</td>
            <td>
                <div style="display: flex; gap: 8px;">
                    <button class="btn btn-icon btn-icon-edit" onclick="openEditModal('${escapeHtml(user.id)}')" title="Chỉnh sửa">
                        <i class="fa-solid fa-pen"></i>
                    </button>
                    <button class="btn btn-icon btn-icon-delete" onclick="deleteUser('${escapeHtml(user.id)}')" title="Xóa">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

function openModal() {
    document.getElementById('modalTitle').innerText = "Thêm Người Dùng Mới";
    document.getElementById('userId').value = "";
    document.getElementById('userName').value = "";
    document.getElementById('userPhone').value = "";
    document.getElementById('userModal').style.display = 'flex';
}

function openEditModal(id) {
    const user = usersById[id];
    if (!user) return;

    document.getElementById('modalTitle').innerText = "Chỉnh Sửa Người Dùng";
    document.getElementById('userId').value = user.id;
    document.getElementById('userName').value = user.name || "";
    document.getElementById('userPhone').value = user.phoneNumber || "";
    document.getElementById('userModal').style.display = 'flex';
}

function closeModal() {
    document.getElementById('userModal').style.display = 'none';
}

async function saveUser() {
    const id = document.getElementById('userId').value;
    const name = document.getElementById('userName').value.trim();
    const phoneNumber = document.getElementById('userPhone').value.trim();

    if (!name) {
        alert('Vui lòng nhập tên!');
        return;
    }

    const dto = { name, phoneNumber: phoneNumber || null };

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
            loadUsers();
        } else {
            alert(await extractErrorMessage(response, 'Lưu thất bại!'));
        }
    } catch (error) {
        console.error('Error saving user:', error);
    }
}

async function deleteUser(id) {
    if (!confirm('Bạn có chắc chắn muốn xóa người dùng này?')) return;

    try {
        const response = await fetch(`${apiUrl}/${encodeURIComponent(id)}`, { method: 'DELETE' });
        if (response.ok) {
            loadUsers();
        } else {
            alert(await extractErrorMessage(response, 'Xóa thất bại!'));
        }
    } catch (error) {
        console.error('Error deleting user:', error);
    }
}
