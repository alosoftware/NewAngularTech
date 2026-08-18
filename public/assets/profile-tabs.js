(() => {
    const navigation = document.querySelector('.profile-tabs');
    if (!navigation) return;

    const tabs = [...navigation.querySelectorAll('[data-profile-tab]')];
    const panels = [...document.querySelectorAll('[data-profile-panel]')];
    const validTabs = tabs.map((tab) => tab.dataset.profileTab);
    const serverTab = navigation.dataset.activeTab;
    const storedTab = sessionStorage.getItem('cedolix-profile-tab');
    const initialTab = validTabs.includes(serverTab)
        ? serverTab
        : (validTabs.includes(storedTab) ? storedTab : 'personal');

    const activate = (name, focus = false) => {
        if (!validTabs.includes(name)) return;
        tabs.forEach((tab) => {
            const active = tab.dataset.profileTab === name;
            tab.classList.toggle('active', active);
            tab.setAttribute('aria-selected', String(active));
            tab.tabIndex = active ? 0 : -1;
            if (active && focus) tab.focus();
        });
        panels.forEach((panel) => {
            const active = panel.dataset.profilePanel === name;
            panel.classList.toggle('active', active);
            panel.hidden = !active;
        });
        sessionStorage.setItem('cedolix-profile-tab', name);
    };

    tabs.forEach((tab, index) => {
        tab.addEventListener('click', () => activate(tab.dataset.profileTab));
        tab.addEventListener('keydown', (event) => {
            if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
            event.preventDefault();
            let target = index;
            if (event.key === 'ArrowLeft') target = (index - 1 + tabs.length) % tabs.length;
            if (event.key === 'ArrowRight') target = (index + 1) % tabs.length;
            if (event.key === 'Home') target = 0;
            if (event.key === 'End') target = tabs.length - 1;
            activate(tabs[target].dataset.profileTab, true);
        });
    });

    activate(initialTab);
})();
