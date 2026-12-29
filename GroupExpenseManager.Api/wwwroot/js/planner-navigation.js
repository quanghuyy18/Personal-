(() => {
    const groups = [
        { id: 'tai-chinh', label: 'Tài chính', icon: 'M20 8V6a2 2 0 0 0-2-2H6a3 3 0 0 0 0 6h14a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H6a3 3 0 0 1-3-3V7 M21 13h-5a2 2 0 0 0 0 4h5 M16 15h.01', items: [
            ['chi-tieu', 'Chi tiêu', '/', 'expenses'], ['kho-quy', 'Kho quỹ', '/groups.html', 'funds'],
            ['thu-nhap', 'Thu nhập', '/income.html', 'income'], ['bao-cao', 'Báo cáo theo tháng', '/reports.html', 'report', 'Báo cáo tháng'],
            ['ngan-sach', 'Ngân sách'], ['tiet-kiem', 'Tiết kiệm'], ['no', 'Nợ'],
            ['tai-san', 'Tài sản'], ['sinh-hoat', 'Sinh hoạt']
        ] },
        { id: 'phat-trien', label: 'Công việc và phát triển bản thân', icon: 'M8 7V5a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2 M4 7h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Z M3 12h18 M10 12v2h4v-2', items: [
            ['cong-viec', 'Công việc', null, 'tasks'], ['hoc-tap', 'Học tập', null, 'study'], ['du-an', 'Dự án', null, 'projects'],
            ['muc-tieu', 'Mục tiêu & tiến độ', null, 'goals', 'Mục tiêu'], ['ky-nang', 'Kỹ năng & chứng chỉ'],
            ['tim-viec', 'Tìm việc'], ['ghi-chu', 'Ghi chú', null, 'notes']
        ] },
        { id: 'lich-thoi-gian', label: 'Lịch và quản lý thời gian', icon: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z M12 6v6l4 2', items: [
            ['lich-ngay', 'Lịch ngày', null, 'today', 'Lịch hôm nay'], ['lich-tuan', 'Lịch tuần'], ['lich-thang', 'Lịch tháng'],
            ['deadline', 'Deadline', null, 'deadlines', 'Việc sắp đến hạn'], ['nhac-nho', 'Nhắc nhở'], ['thoi-quen', 'Thói quen', null, 'habits'],
            ['cuoc-hen', 'Cuộc hẹn'], ['sinh-nhat', 'Sinh nhật'], ['moi-quan-he', 'Mối quan hệ']
        ] },
        { id: 'suc-khoe', label: 'Sức khỏe và chăm sóc bản thân', icon: 'M7 12h10 M3 12h1m16 0h1 M4 8h3v8H4z M17 8h3v8h-3z M7 6h3v12H7z M14 6h3v12h-3z', items: [
            ['gym', 'Kế hoạch gym', null, 'workout', 'Tập luyện'], ['an-uong', 'Ăn uống', null, 'meals'], ['giac-ngu', 'Giấc ngủ', null, 'sleep'],
            ['cham-soc-da', 'Chăm sóc da', null, 'skincare'], ['tinh-trang', 'Tình trạng sức khỏe khi cần']
        ] }
    ];

    const nav = document.querySelector('.planner-nav');
    const overview = document.querySelector('#planner-overview');
    const placeholder = document.querySelector('#planner-placeholder');
    const create = (tag, label) => {
        const element = document.createElement(tag);
        element.textContent = label;
        return element;
    };

    function iconLink(title, href, path) {
        const link = document.createElement('a');
        link.href = href;
        link.title = title;
        link.setAttribute('aria-label', title);
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('aria-hidden', 'true');
        const line = document.createElementNS(svg.namespaceURI, 'path');
        line.setAttribute('d', path);
        svg.append(line);
        link.append(svg);
        return link;
    }

    const home = iconLink('Trang chủ', '/planner.html', 'M3 10.5 12 3l9 7.5 M5 9v11h5v-6h4v6h5V9');
    nav.append(home);
    for (const group of groups) {
        group.link = iconLink(group.label, '/planner.html#' + group.id, group.icon);
        group.links = group.items.map(([id, title, href]) => {
            const link = create('a', title);
            link.href = href || '/planner.html#' + id;
            return link;
        });
        nav.append(group.link);
    }

    if (overview) {
        const grid = overview.querySelector('.planner-grid');
        for (const group of groups) {
            const panel = document.createElement('section');
            panel.className = 'planner-home-group';
            panel.dataset.group = group.id;
            const heading = create('h2', group.label);
            const empty = create('p', 'Chưa chọn nội dung.');
            empty.className = 'planner-home-empty';
            const sample = create('p', 'Dữ liệu minh họa');
            sample.className = 'planner-home-sample';
            sample.hidden = true;
            const widgets = document.createElement('dl');
            widgets.className = 'planner-home-widgets';
            widgets.hidden = true;
            for (const [, title, , key, widgetTitle] of group.items) {
                if (!key) continue;
                const widget = document.createElement('div');
                widget.dataset.widget = key;
                widget.hidden = true;
                widget.append(create('dt', widgetTitle || title), create('dd', ''));
                widgets.append(widget);
            }
            panel.append(heading, empty, sample, widgets);
            grid.append(panel);
        }
    }
    const header = nav.closest('header');
    const content = nav.closest('.container');
    const shell = document.createElement('div');
    shell.className = 'planner-shell';
    const workspace = document.createElement('div');
    workspace.className = 'planner-workspace';
    const sidebar = document.createElement('nav');
    sidebar.className = 'planner-sidebar';
    const groupTitle = create('h2', '');
    groupTitle.id = 'planner-sidebar-title';
    sidebar.setAttribute('aria-labelledby', groupTitle.id);
    const links = document.createElement('div');
    links.className = 'planner-subnav';
    sidebar.append(groupTitle, links);
    content.before(shell);
    shell.append(nav, workspace);
    workspace.append(sidebar, content);
    if (overview) header.remove();

    let activeGroup;
    function updatePage() {
        const path = location.pathname.toLowerCase().replace('/index.html', '/');
        const sectionId = location.hash.slice(1);
        const matchesItem = ([id, , href]) => href ? href === path : overview && id === sectionId;
        const group = groups.find(entry => (overview && entry.id === sectionId) || entry.items.some(matchesItem))
            || (['/users.html', '/settlements.html'].includes(path) ? groups[0] : undefined);
        const itemIndex = group?.items.findIndex(matchesItem) ?? -1;

        if (group) home.removeAttribute('aria-current');
        else home.setAttribute('aria-current', 'page');

        for (const entry of groups) {
            if (entry === group) entry.link.setAttribute('aria-current', 'true');
            else entry.link.removeAttribute('aria-current');
        }

        if (activeGroup !== group) {
            if (group) {
                groupTitle.textContent = group.label;
                links.replaceChildren(...group.links);
            } else {
                links.replaceChildren();
            }
            activeGroup = group;
        }
        group?.links.forEach((link, index) => {
            if (index === itemIndex) link.setAttribute('aria-current', 'page');
            else link.removeAttribute('aria-current');
        });
        sidebar.hidden = !group;
        workspace.classList.toggle('with-sidebar', Boolean(group));

        if (!overview) return;
        overview.hidden = Boolean(group);
        placeholder.hidden = !group;
        if (group) {
            const item = group.items[itemIndex];
            placeholder.querySelector('.planner-category').textContent = item ? group.label : '';
            placeholder.querySelector('h1').textContent = item?.[1] || group.label;
            placeholder.querySelector('.planner-placeholder-message').textContent = item
                ? 'Trang giữ chỗ.'
                : 'Chọn một chức năng trong menu.';
        }
        document.title = group?.items[itemIndex]?.[1] || group?.label || 'Trang chủ';
    }

    window.addEventListener('hashchange', updatePage);
    updatePage();
})();
