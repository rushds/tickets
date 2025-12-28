let shortcuts = [];

function getDefaultShortcuts() {
  return [
    { key: 'g', url: 'https://google.com/search?q={query}', description: 'Google Search' },
    { key: 'gh', url: 'https://github.com/{user}/{repo}', description: 'GitHub Repository' },
    { key: 'j', url: 'https://jira.com/{ticket}', description: 'Jira Ticket' },
  ];
}

chrome.storage.local.get(['shortcuts'], (result) => {
  if (result.shortcuts) {
    shortcuts = result.shortcuts;
    console.log("Loaded up shortcuts from storage")
  } else {
    shortcuts = getDefaultShortcuts();
    console.log("Loaded up default shortcuts");
  }
});

chrome.storage.onChanged.addListener((changes, namespace) => {
  if (namespace === 'local' && changes.shortcuts) {
    shortcuts = changes.shortcuts.newValue || [];
  }
});


chrome.omnibox.onInputChanged.addListener((text, suggest) => {
  console.log("listener is working")
  const suggestions = [];
  
  const sortedShortcuts = [...shortcuts].sort((a, b) => b.key.length - a.key.length);
  
  for (const shortcut of sortedShortcuts) {
    if (text.startsWith(shortcut.key + ' ') || text === shortcut.key) {
      console.log("hey lol i matched" + shortcut.key)
      const remainder = text.slice(shortcut.key.length).trim();
      let displayUrl = shortcut.url;
      
      const variableMatches = [...shortcut.url.matchAll(/\{([^}]+)\}/g)];
      const variableNames = variableMatches.map(match => match[1]);
      
      if (variableNames.length === 1) {
        if (remainder) {
          displayUrl = shortcut.url.replace(/\{[^}]+\}/, remainder);
        }
      } else if (variableNames.length > 1) {
        const values = remainder.split(/[,\s]+/).filter(v => v);
        variableNames.forEach((varName, index) => {
          const value = values[index] || '';
          if (value) {
            displayUrl = displayUrl.replace(`{${varName}}`, value);
          }
        });
      }
      console.log("about to add in a sugg obj, with content: " + text + " and desc: " + displayUrl)
      suggestions.push({
        content: text,
        description: `${shortcut.description}: <url>${displayUrl}</url>`
      });
      suggest(suggestions)
      console.log("pushed a suggestion")
      break;
    }
  }
  

  if (suggestions.length === 0) {
    const matchingShortcuts = shortcuts.filter(s => 
      s.key.startsWith(text.toLowerCase()) || 
      s.description.toLowerCase().includes(text.toLowerCase())
    );
    
    matchingShortcuts.slice(0, 5).forEach(shortcut => {
      suggestions.push({
        content: shortcut.key + ' ',
        description: `${shortcut.key} - ${shortcut.description}: <dim>${shortcut.url}</dim>`
      });
    });
  }
  
  suggest(suggestions);
});

chrome.omnibox.onInputStarted.addListener(() => {
  console.log("omni start")
  chrome.omnibox.setDefaultSuggestion({
    description: 'Quick Nav - Type a shortcut key followed by variables (e.g., "gh google chrome")'
  });
});

chrome.omnibox.onInputEntered.addListener((text, disposition) => {
  let url = parseShortcut(text);
  
  if (disposition === 'currentTab') {
    chrome.tabs.update({ url: url });
  } else if (disposition === 'newForegroundTab') {
    chrome.tabs.create({ url: url });
  } else if (disposition === 'newBackgroundTab') {
    chrome.tabs.create({ url: url, active: false });
  }
});

function parseShortcut(text) {
  const sortedShortcuts = [...shortcuts].sort((a, b) => b.key.length - a.key.length);
  
  for (const shortcut of sortedShortcuts) {
    if (text.startsWith(shortcut.key + ' ') || text === shortcut.key) {
      const remainder = text.slice(shortcut.key.length).trim();
      let url = shortcut.url;
      
      const variableMatches = [...url.matchAll(/\{([^}]+)\}/g)];
      const variableNames = variableMatches.map(match => match[1]);
      
      if (variableNames.length === 0) {
        return url;
      } else if (variableNames.length === 1) {
        return url.replace(/\{[^}]+\}/, remainder);
      } else {
        const values = remainder.split(/[,\s]+/).filter(v => v);
        variableNames.forEach((varName, index) => {
          const value = values[index] || '';
          url = url.replace(`{${varName}}`, value);
        });
        return url;
      }
    }
  }
  
  console.log("Didn't match any shortcuts for try with " + text)
  if (text.includes('.') || text.startsWith('http')) {
    return text.startsWith('http') ? text : `https://${text}`;
  } else {
    return `https://google.com/search?q=${encodeURIComponent(text)}`;
  }
}