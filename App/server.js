// GitHub API configuration
const GITHUB_USERNAME = 'Sfezekile'; // Your GitHub username
const GITHUB_API_URL = `https://api.github.com/users/${GITHUB_USERNAME}/repos?per_page=100&sort=updated`;

const REPO_CACHE_KEY = 'myos_repos';
let pendingRequest = null;

function readCache() {
    try { return JSON.parse(localStorage.getItem(REPO_CACHE_KEY)); }
    catch { return null; }
}

async function requestRepos(oldCache) {
    try {
        const response = await fetch(GITHUB_API_URL);
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        const repos = await response.json();
        localStorage.setItem(REPO_CACHE_KEY, JSON.stringify({ repos, time: Date.now() }));
        return repos;
    } catch (error) {
        console.error('Error fetching GitHub repos:', error);
        return oldCache?.repos ?? []; // old data is better than empty folders
    }
}

async function fetchGitHubRepos() {
    const cache = readCache();
    if (cache && Date.now() - cache.time < 10 * 60 * 1000) return cache.repos;
    // if a request is already running, share it
    pendingRequest ??= requestRepos(cache).finally(() => pendingRequest = null);
    return pendingRequest;
}

// Function to filter and organize repos by category
function categorizeRepos(repos) {
    const categories = {
        all: repos,
        miniProjects: [],
        caseStudies: [],
        research: [],
        other: []
    };

    repos.forEach(repo => {
        // Categorize based on repository name or description
        const name = repo.name.toLowerCase();
        const description = (repo.description || '').toLowerCase();

        if (name.includes('live') || name.includes('player') || name.includes('ui')) {
            categories.miniProjects.push(repo);
        } else if (name.includes('case-study') || name.includes('card') || description.includes('case study')) {
            categories.caseStudies.push(repo);
        } else if (name.includes('research') || name.includes('space') || name.includes('design')) {
            categories.research.push(repo);
        } else {
            categories.other.push(repo);
        }
    });

    return categories;
}

function formatDate(iso) {
    return new Date(iso).toLocaleDateString('en-ZA', {
        day: 'numeric', month: 'short', year: 'numeric'
    });
}

const FILE_LIST_HEADER = `
    <div class="file-header">
        <span></span><span>Name</span><span>Date modified</span><span>Type</span>
    </div>`;

// Function to create HTML for a repository
function createRepoHTML(repo) {
    const icon = './screenshots/Icons/File icon.png';
    const repoName = repo.name.replace(/-/g, ' ').replace(/_/g, ' ');

    return `
        <a href="${repo.html_url}" target="_blank" class="file" ${repo.homepage ? `data-demo="${repo.homepage}"` : ''}>
            <div class="folder-img"><img src="${icon}" alt=""></div>
            <span class="file-name">${repoName}</span>
            <span class="file-date">${formatDate(repo.updated_at)}</span>
            <span class="file-type">${repo.language || 'Folder'}</span>
        </a>
    `;
}

// Function to create HTML for a repository
function createProjRepoHTML(repo) {
    const icon = './screenshots/Icons/File icon.png';
    const repoName = repo.name.replace(/-/g, ' ').replace(/_/g, ' ');
    const repoLanguage = repo.language ? `<span class="repo-language">${repo.language}</span>` : '';
    const repoUpdated = repo.updated ? `<span class="repo-updated">${repo.updated_at}</span>` : '';
    const homepageLink = repo.homepage ? `<a href="${repo.homepage}" target="_blank" rel="noopener" class="repo-homepage">Live Demo</a>` : '';

    return `
        <div class="repo-row repo-card">
            <a href="${repo.html_url}" target="_blank" rel="noopener" class="repo-link">
                <span class="repo-name">${repoName}</span>
                <div class="repo-meta">
                    ${repoLanguage}
                    ${repoUpdated}
                </div>
            </a>
            ${homepageLink}
        </div>
    `;
}

function timeAgo(dateString) {
    const seconds = Math.floor((Date.now() - new Date(dateString)) / 1000);
    const intervals = [
        ['year', 31536000], ['month', 2592000], ['week', 604800],
        ['day', 86400], ['hour', 3600], ['minute', 60]
    ];
    for (const [label, secs] of intervals) {
        const count = Math.floor(seconds / secs);
        if (count >= 1) return `${count} ${label}${count > 1 ? 's' : ''} ago`;
    }
    return 'just now';
}

async function loadRecentRepo() {
    const nameEl = document.getElementById('recentRepoName');
    const metaEl = document.getElementById('recentRepoMeta');
    if (!nameEl) return;

    try {
        const repos = await fetchGitHubRepos();
        if (!repos.length) {
            nameEl.textContent = 'No repos found';
            metaEl.textContent = '';
            return;
        }
        const latest = [...repos].sort(
            (a, b) => new Date(b.updated_at) - new Date(a.updated_at)
        )[0];
        const displayName = latest.name.replace(/-/g, ' ').replace(/_/g, ' ');

        nameEl.innerHTML = `<a href="${latest.html_url}" target="_blank" rel="noopener">${displayName}</a>`;
        metaEl.textContent = `${latest.language ? latest.language + ' · ' : ''}updated ${timeAgo(latest.updated_at)}`;
    } catch (err) {
        console.error('Could not load recent repo:', err);
        nameEl.textContent = 'Unavailable';
        metaEl.textContent = '';
    }
}

// load once on page load
document.addEventListener('DOMContentLoaded', loadRecentRepo);

// keep it "live" while the tab stays open — GitHub's unauthenticated
// rate limit is 60 req/hr, so every 5 min is safe
setInterval(loadRecentRepo, 5 * 60 * 1000);
