(() => {
    const exampleValues = {
        expenses: ['Tổng chi tháng này', '1.250.000 ₫'],
        funds: ['Số dư kho quỹ', '3.800.000 ₫'],
        income: ['Tổng thu tháng này', '8.500.000 ₫'],
        report: ['Chênh lệch thu chi tháng này', '+7.250.000 ₫'],
        tasks: ['Việc đang làm', '3 việc'],
        projects: ['Tiến độ dự án', '60% hoàn thành'],
        study: ['Học tập', 'Ôn tiếng Anh · 30 phút'],
        goals: ['Mục tiêu', '2/5 đã hoàn thành'],
        notes: ['Ghi chú', '3 ghi chú đã lưu'],
        today: ['Việc cần làm hôm nay', '2 việc'],
        deadlines: ['Việc sắp đến hạn', '2 việc trong 7 ngày'],
        habits: ['Thói quen', '2/3 đã hoàn thành hôm nay'],
        workout: ['Kế hoạch tập luyện', 'Tập thân trên · 45 phút'],
        meals: ['Kế hoạch ăn uống', 'Salad gà cho bữa trưa'],
        sleep: ['Giấc ngủ đêm qua', '7 giờ 30 phút'],
        skincare: ['Chăm sóc da', 'Chống nắng buổi sáng']
    };

    const storageKey = 'personal_planner_dashboard_v1';
    const editor = document.querySelector('#dashboard-editor');
    const editButton = document.querySelector('#dashboard-edit');
    const options = editor.querySelector('.dashboard-options');
    const status = document.querySelector('#dashboard-status');
    const inputs = new Map();
    const groups = [...document.querySelectorAll('.planner-home-group')];

    for (const group of groups) {
        const fieldset = document.createElement('fieldset');
        const legend = document.createElement('legend');
        legend.textContent = group.querySelector('h2').textContent;
        fieldset.append(legend);
        for (const widget of group.querySelectorAll('[data-widget]')) {
            const key = widget.dataset.widget;
            const title = widget.querySelector('dt');
            const editorLabel = title.textContent;
            const [caption, value] = exampleValues[key] || [editorLabel, 'Chưa có dữ liệu'];
            title.textContent = caption;
            widget.querySelector('dd').textContent = value;
            const label = document.createElement('label');
            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            label.append(checkbox, editorLabel);
            fieldset.append(label);
            inputs.set(key, { checkbox, widget });
        }
        options.append(fieldset);
    }

    function readSelection() {
        try {
            const stored = JSON.parse(localStorage.getItem(storageKey));
            if (Array.isArray(stored)) return new Set(stored.filter(id => inputs.has(id)));
        } catch {
            // Use the default layout when stored preferences are unavailable.
        }
        return new Set();
    }

    function render(selection) {
        for (const [id, { checkbox, widget }] of inputs) {
            checkbox.checked = selection.has(id);
            widget.hidden = !checkbox.checked;
        }
        for (const group of groups) {
            const widgets = group.querySelector('.planner-home-widgets');
            const hasWidgets = Boolean(widgets.querySelector('[data-widget]:not([hidden])'));
            widgets.hidden = !hasWidgets;
            group.querySelector('.planner-home-sample').hidden = !hasWidgets;
            group.querySelector('.planner-home-empty').hidden = hasWidgets;
        }
    }

    function selectedOptions() {
        return new Set([...inputs].filter(([, entry]) => entry.checkbox.checked).map(([id]) => id));
    }

    function closeEditor() {
        editor.hidden = true;
        editButton.setAttribute('aria-expanded', 'false');
        editButton.focus();
    }

    let saved = readSelection();
    render(saved);

    editButton.addEventListener('click', () => {
        if (!editor.hidden) {
            render(saved);
            closeEditor();
            return;
        }
        status.textContent = '';
        editor.hidden = false;
        editButton.setAttribute('aria-expanded', 'true');
        options.querySelector('input').focus();
    });
    function persist(selection) {
        try {
            localStorage.setItem(storageKey, JSON.stringify([...selection]));
            saved = selection;
            return true;
        } catch {
            status.textContent = 'Trình duyệt không lưu được bố cục. Các thay đổi vẫn hiển thị để bạn thử.';
            return false;
        }
    }

    editor.addEventListener('change', () => render(selectedOptions()));
    document.querySelector('#dashboard-reset').addEventListener('click', () => {
        const selection = new Set();
        render(selection);
        if (persist(selection)) status.textContent = 'Đã khôi phục bố cục trống.';
    });
    document.querySelector('#dashboard-cancel').addEventListener('click', () => {
        render(saved);
        closeEditor();
    });
    editor.addEventListener('submit', event => {
        event.preventDefault();
        if (persist(selectedOptions())) {
            status.textContent = 'Đã lưu bố cục.';
            closeEditor();
        }
    });
})();
