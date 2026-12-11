// Shared frontend utilities

function escapeHtml(value) {
    if (value === null || value === undefined) return '';
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function formatMoney(amount) {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount || 0);
}

async function extractErrorMessage(response, fallbackMessage) {
    try {
        const data = await response.json();
        if (data && data.message) return data.message;
        if (data && data.title) return data.title;
    } catch {
        // Ignore JSON parse errors
    }
    return fallbackMessage;
}
