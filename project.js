// The site's side of a project page: the links at its end. The page is shown in a frame of the home page, which does the going. Opened alone, the links are plain links.
{
  const end = document.createElement('nav'); end.className = 'onward'; end.setAttribute('aria-label', 'More projects'); document.querySelector('main').after(end);
  const link = (cls, hash) => { const a = document.createElement('a'); a.className = cls; a.href = '../index.html' + hash; a.addEventListener('click', e => { if (parent === window || e.metaKey || e.ctrlKey) return; e.preventDefault(); parent.postMessage({ go: hash }, '*'); }); return a; };
  const fill = () => { const p = PAGES[location.hash.slice(1)] || Object.values(PAGES)[0], next = link('next', '#p-' + p[2]), all = link('all', '#projects');
    next.append(Object.assign(document.createElement('span'), { textContent: 'Next project' }), Object.assign(document.createElement('b'), { textContent: p[3] })); all.textContent = 'All projects'; end.replaceChildren(next, all); };
  fill(); addEventListener('hashchange', fill);
}
if (parent === window) location.replace('../#p-' + (PAGES[location.hash.slice(1)] || Object.values(PAGES)[0])[0]);
