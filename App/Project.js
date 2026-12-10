const frame = document.getElementById('projectFrame');

document.getElementById('win-filefinder').addEventListener('click', (e) => {
    const file = e.target.closest('[data-demo]');
    if (!file) return;               // no demo: opens GitHub as usual
    e.preventDefault();
    frame.src = file.dataset.demo;
    WindowManager.open('project');
});

WindowManager.beforeClose.project = () => {
    frame.src = 'about:blank';       // stops sound and game loops
    return true;
};
