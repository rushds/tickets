let shortcuts = [];
let parsedUrl = '';

loadShortcuts();


document.getElementById('searchInput').addEventListener('input', (e) => {
  parseInput(e.target.value);
});

document.getElementById('searchInput').addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    handleGo();
  }
});

document.getElementById('goBtn').addEventListener('click', handleGo);

document.getElementById('settingsBtn').addEventListener('click', () => {
  if (chrome.runtime && chrome.runtime.openOptionsPage) {
    chrome.runtime.openOptionsPage();
  } else {
    chrome.tabs.create({ 
        url: chrome.runtime.getURL('settings.html') 
    });
  }
});

document.getElementById('shortcutsHeader').addEventListener('click', () => {
  const content = document.getElementById('shortcutsContent');
  const icon = document.querySelector('.collapse-icon');
  
  content.classList.toggle('collapsed');
  icon.classList.toggle('collapsed');
});

function loadShortcuts() {
    chrome.storage.local.get(['shortcuts'], (result) => {
      if (result.shortcuts) {
        shortcuts = result.shortcuts;
      } else {
        shortcuts = getDefaultShortcuts();
        saveShortcuts();
      }
      renderShortcuts();
    });
}

function getDefaultShortcuts() {
  return [
    { key: 'g', url: 'https://google.com/search?q={query}', description: 'Google Search' },
    { key: 'gh', url: 'https://github.com/{user}/{repo}', description: 'GitHub Repository' },
    { key: 'j', url: 'https://jira.com/{ticket}', description: 'Jira Ticket' },
  ];
}

function saveShortcuts() {
    chrome.storage.local.set({ shortcuts: shortcuts });
}

function parseInput(text) {
  const preview = document.getElementById('preview');
  const previewUrl = document.getElementById('previewUrl');
  const goBtn = document.getElementById('goBtn');

  if (!text.trim()) {
    preview.classList.add('hidden');
    goBtn.disabled = true;
    parsedUrl = '';
    return;
  }

  const sortedShortcuts = [...shortcuts].sort((a, b) => b.key.length - a.key.length);
  
  for (const shortcut of sortedShortcuts) {
    if (text.startsWith(shortcut.key + ' ') || text === shortcut.key) {
      const remainder = text.slice(shortcut.key.length).trim();
      let url = shortcut.url;
      let displayUrl = shortcut.url;
      
      const variableMatches = [...url.matchAll(/\{([^}]+)\}/g)];
      const variableNames = variableMatches.map(match => match[1]);
      
      if (variableNames.length === 0) {
        parsedUrl = url;
        displayUrl = url;
      } else if (variableNames.length === 1) {
        if (remainder) {
          url = url.replace(/\{[^}]+\}/, remainder);
          displayUrl = url;
        } else {
          displayUrl = url; 
        }
        parsedUrl = url;
      } else {
        const values = remainder.split(/[,\s]+/).filter(v => v);
        variableNames.forEach((varName, index) => {
          const value = values[index] || '';
          if (value) {
            url = url.replace(`{${varName}}`, value);
            displayUrl = displayUrl.replace(`{${varName}}`, value);
          }
        });
        parsedUrl = url;
      }
      
      previewUrl.textContent = displayUrl;
      preview.classList.remove('hidden');
      goBtn.disabled = false;
      return;
    }
  }
  
  if (text.includes('.') || text.startsWith('http')) {
    parsedUrl = text.startsWith('http') ? text : `https://${text}`;
  } else {
    parsedUrl = `https://google.com/search?q=${encodeURIComponent(text)}`;
  }
  
  previewUrl.textContent = parsedUrl;
  preview.classList.remove('hidden');
  goBtn.disabled = false;
}

function handleGo() {
  if (parsedUrl) {
    window.open(parsedUrl, '_blank');
    document.getElementById('searchInput').value = '';
    document.getElementById('preview').classList.add('hidden');
    document.getElementById('goBtn').disabled = true;
  }
}

function renderShortcuts() {
  const list = document.getElementById('shortcutList');
  list.innerHTML = '';
  
  shortcuts.forEach((shortcut) => {
    const item = document.createElement('div');
    item.className = 'shortcut-item';
    item.innerHTML = `
      <div class="shortcut-key">${shortcut.key}</div>
      <div class="shortcut-info">
        <div class="shortcut-desc">${shortcut.description}</div>
        <div class="shortcut-url">${shortcut.url}</div>
      </div>
    `;
    list.appendChild(item);
  });
}