let shortcuts = [];
let editingIndex = null;

class FadeNotification {
  constructor(element, duration = 3000) {
    this.element = element;
    this.duration = duration;
    this.hideTimeout = null;
    this.fadeTimeout = null;
  }

  show(message = null) {
    this.clear();
    if (message) {
      this.element.textContent = message;
    }
    this.element.classList.add('visible');
    
    this.hideTimeout = setTimeout(() => this.hide(), this.duration);
  }

  hide() {
    this.element.classList.remove('visible');
  }

  clear() {
    if (this.hideTimeout) {
      clearTimeout(this.hideTimeout);
      this.hideTimeout = null;
    }
    if (this.fadeTimeout) {
      clearTimeout(this.fadeTimeout);
      this.fadeTimeout = null;
    }
  }
}


const successNotification = new FadeNotification(
  document.getElementById('successMessage'), 
  3000
);
const errorNotification = new FadeNotification(
  document.getElementById('errorMessage'), 
  4000
);

loadShortcuts();

['newKey', 'newDesc', 'newUrl'].forEach(id => {
  document.getElementById(id).addEventListener('input', validateForm);
});

document.getElementById('addBtn').addEventListener('click', saveShortcut);
document.getElementById('cancelBtn').addEventListener('click', cancelEdit);

document.getElementById('newUrl').addEventListener('keypress', (e) => {
  if (e.key === 'Enter' && !document.getElementById('addBtn').disabled) {
    saveShortcut();
  }
});

function loadShortcuts() {
  chrome.storage.local.get(['shortcuts'], (result) => {
    if (result.shortcuts) {
      shortcuts = result.shortcuts;
    } else {
      shortcuts = getDefaultShortcuts();
      saveShortcuts();
    }
    renderAllShortcuts();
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

function renderAllShortcuts() {
  const list = document.getElementById('allShortcutList');
  list.innerHTML = '';
  
  if (shortcuts.length === 0) {
    const emptyTemplate = document.getElementById('empty-state-template');
    const emptyClone = emptyTemplate.content.cloneNode(true);
    list.appendChild(emptyClone);
    return;
  }

  shortcuts.forEach((shortcut, index) => {
    const template = document.getElementById('shortcut-item-template');
    const clone = template.content.cloneNode(true);
    
    clone.querySelector('.shortcut-key').textContent = shortcut.key;
    clone.querySelector('.shortcut-desc').textContent = shortcut.description;
    clone.querySelector('.shortcut-url').textContent = shortcut.url;
    
    const editBtn = clone.querySelector('.icon-btn.edit');
    editBtn.addEventListener('click', () => editShortcut(index));
    
    const deleteBtn = clone.querySelector('.icon-btn.delete');
    deleteBtn.addEventListener('click', () => deleteShortcut(index));
    
    list.appendChild(clone);
  });
}

function deleteShortcut(index) {
  if (confirm('Are you sure you want to delete this shortcut?')) {
    shortcuts.splice(index, 1);
    saveShortcuts();
    renderAllShortcuts();
    
    errorNotification.show('Shortcut deleted successfully!');
    
    if (editingIndex === index) {
      cancelEdit();
    } else if (editingIndex !== null && editingIndex > index) {
      editingIndex--;
    }
  }
}

function editShortcut(index) {
  const shortcut = shortcuts[index];
  
  document.getElementById('newKey').value = shortcut.key;
  document.getElementById('newDesc').value = shortcut.description;
  document.getElementById('newUrl').value = shortcut.url;
  
  editingIndex = index;
  document.getElementById('formTitle').textContent = 'Edit Shortcut';
  document.getElementById('addBtn').innerHTML = `
    <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/>
    </svg>
    Update Shortcut
  `;
  document.getElementById('cancelBtn').style.display = 'inline-flex';
  
  window.scrollTo({ top: 0, behavior: 'smooth' });
  
  document.getElementById('newKey').focus();
  validateForm();
}

function cancelEdit() {
  editingIndex = null;
  document.getElementById('newKey').value = '';
  document.getElementById('newDesc').value = '';
  document.getElementById('newUrl').value = '';
  
  document.getElementById('formTitle').textContent = 'Add New Shortcut';
  document.getElementById('addBtn').innerHTML = `
    <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/>
    </svg>
    Add Shortcut
  `;
  document.getElementById('cancelBtn').style.display = 'none';
  
  validateForm();
}

function validateForm() {
  const key = document.getElementById('newKey').value.trim();
  const url = document.getElementById('newUrl').value.trim();
  const addBtn = document.getElementById('addBtn');
  
  addBtn.disabled = !key || !url;
}

function saveShortcut() {
  const key = document.getElementById('newKey').value.trim();
  const desc = document.getElementById('newDesc').value.trim();
  const url = document.getElementById('newUrl').value.trim();
  
  if (key && url) {
    const existingIndex = shortcuts.findIndex(s => s.key === key);
    if (existingIndex !== -1 && existingIndex !== editingIndex) {
      showErrorMessage("A shortcut with this key already exists. Please delete/edit it first, or use a different key.");
      highlightDuplicate(existingIndex);
      return;
    }
    
    if (editingIndex !== null) {
      shortcuts[editingIndex] = { 
        key, 
        description: desc || '', 
        url 
      };
    } else {

      shortcuts.push({ 
        key, 
        description: desc || '', 
        url 
      });
    }
    
    saveShortcuts();
    renderAllShortcuts();
    
    const wasEditing = editingIndex !== null;
    cancelEdit();
    
    showSuccessMessage(wasEditing ? 'Shortcut updated successfully!' : 'Shortcut saved successfully!');
    
    document.getElementById('newKey').focus();
  }
}

function showErrorMessage(message) {
  errorNotification.show(message);
}

function showSuccessMessage(message) {
  successNotification.show(message);
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// idk
// function highlightDuplicate(index) {
//   const listItems = document.querySelectorAll('.shortcut-item');
//   if (listItems[index]) {
//     listItems[index].classList.add('highlight');
//     setTimeout(() => {
//       listItems[index].classList.remove('highlight');
//     }, 4000); 
//   }
// }

function highlightDuplicate(index) {
  const listItems = document.querySelectorAll('.shortcut-item');
  if (listItems[index]) {
    const item = listItems[index];
    item.style.background = '#5a1d1d';
    item.style.borderColor = '#8b2d2d';
    item.style.transition = 'background 0.3s ease, border-color 0.3s ease';
    
    setTimeout(() => {
      item.style.background = '';
      item.style.borderColor = '';
    }, 4000); 
  }
}