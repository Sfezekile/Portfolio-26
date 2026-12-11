const FOLDERS = {
    home:        { title: 'Home',          button: 'OpenHomeModel' },
    allRepos:    { title: 'All Repos',     button: 'OpenAllModel',      key: 'all' },
    miniProject: { title: 'Mini Projects', button: 'OpenMiniModel',     key: 'miniProjects' },
    caseStudies: { title: 'Case Studies',  button: 'OpenCaseModel',     key: 'caseStudies' },
    research:    { title: 'Research',      button: 'OpenResearchModel', key: 'research' },
};

const finder = document.getElementById('win-filefinder');
const search = document.getElementById('fileSearch');
const backBtn = finder.querySelector('.back-btn');
const nextBtn = finder.querySelector('.prev-btn'); // this is "forward"
let visited = ['home'], position = 0;

function filterFiles() {
    const term = search.value.toLowerCase();
    finder.querySelectorAll('.file').forEach(file => {
        const name = file.querySelector('.file-name').textContent.toLowerCase();
        file.style.display = name.includes(term) ? '' : 'none';
    });
}

async function showFolder(id) {
    const folder = FOLDERS[id];
    Object.keys(FOLDERS).forEach(key => {
        document.getElementById(key).style.display = key === id ? 'grid' : 'none';
    });
    finder.querySelector('.page-path').textContent = folder.title;
    finder.querySelectorAll('nav button').forEach(btn => {
        btn.classList.toggle('selected', btn.getAttribute('onclick') === folder.button + '()');
    });
    backBtn.disabled = position === 0;
    nextBtn.disabled = position === visited.length - 1;
    search.value = '';
    search.hidden = id === 'home';
    if (id === 'home') return;

    const section = document.getElementById(id);
    section.innerHTML = '<p class="finder-msg">Loading…</p>';
    const all = await fetchGitHubRepos();
    const repos = categorizeRepos(all)[folder.key];
    const message = all.length
        ? 'Nothing to show here.'
        : 'Couldn’t reach GitHub. <a href="https://github.com/Sfezekile" target="_blank">View my repos there</a>.';
    section.innerHTML = repos.length
        ? FILE_LIST_HEADER + repos.map(createRepoHTML).join('')
        : `<p class="finder-msg">${message}</p>`;
    filterFiles();
}

function goTo(id) {
    if (visited[position] !== id) {
        visited = [...visited.slice(0, position + 1), id];
        position++;
    }
    showFolder(id);
}

backBtn.addEventListener('click', () => showFolder(visited[--position]));
nextBtn.addEventListener('click', () => showFolder(visited[++position]));
search.addEventListener('input', filterFiles);

Object.entries(FOLDERS).forEach(([id, folder]) => {
    window[folder.button] = () => goTo(id); // keeps your onclick="" working
});
window.FileFinder = { goTo };
showFolder('home');
