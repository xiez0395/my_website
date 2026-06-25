const GAME_DATA_KEY = 'pixel_farm_data';
const GAME_STATE_KEY = 'pixel_farm_state';

let currentDraggedType = null;
let todayEntries = [];
let allEntries = [];

function init() {
    loadData();
    initDragAndDrop();
    initGameClock();
    renderTodayPlants();
    
    if (document.getElementById('diary-text')) {
        renderDiary();
    } else if (document.getElementById('search-input')) {
        renderWarehouse();
    }
}

function loadData() {
    try {
        const savedData = localStorage.getItem(GAME_DATA_KEY);
        allEntries = savedData ? JSON.parse(savedData) : [];
        
        const today = getTodayDate();
        todayEntries = allEntries.filter(entry => entry.date === today);
    } catch (e) {
        console.error('Failed to load data:', e);
        allEntries = [];
        todayEntries = [];
    }
}

function saveData() {
    try {
        localStorage.setItem(GAME_DATA_KEY, JSON.stringify(allEntries));
    } catch (e) {
        console.error('Failed to save data:', e);
    }
}

function getTodayDate() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function initGameClock() {
    const dateEl = document.getElementById('game-date');
    const timeEl = document.getElementById('game-time');
    
    if (!dateEl || !timeEl) return;
    
    const seasons = ['春', '夏', '秋', '冬'];
    const now = new Date();
    const seasonIndex = Math.floor((now.getMonth() % 12) / 3);
    const dayOfMonth = now.getDate();
    
    dateEl.textContent = `${seasons[seasonIndex]} ${dayOfMonth}日`;
    
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    timeEl.textContent = `${hours}:${minutes}`;
}

function initDragAndDrop() {
    const cards = document.querySelectorAll('.seed-card');
    const plantingArea = document.getElementById('planting-area');
    
    cards.forEach(card => {
        card.addEventListener('dragstart', (e) => {
            currentDraggedType = card.dataset.type;
            e.dataTransfer.effectAllowed = 'copy';
            card.style.opacity = '0.5';
        });
        
        card.addEventListener('dragend', () => {
            currentDraggedType = null;
            card.style.opacity = '1';
        });
    });
    
    if (plantingArea) {
        plantingArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'copy';
            plantingArea.classList.add('drag-over');
        });
        
        plantingArea.addEventListener('dragleave', () => {
            plantingArea.classList.remove('drag-over');
        });
        
        plantingArea.addEventListener('drop', (e) => {
            e.preventDefault();
            plantingArea.classList.remove('drag-over');
            
            if (currentDraggedType) {
                openDialog(currentDraggedType);
            }
        });
    }
}

function openDialog(type) {
    document.getElementById('entry-type').value = type;
    document.getElementById('entry-summary').value = '';
    document.getElementById('entry-progress').value = '';
    document.getElementById('entry-notes').value = '';
    document.getElementById('entry-next').value = '';
    
    const title = {
        '课件': '📖 课件笔记',
        '实验': '🧪 实验记录',
        '文献': '📜 文献阅读'
    }[type] || '种植新作物';
    
    document.getElementById('dialog-title').textContent = title;
    document.getElementById('dialog-overlay').classList.add('show');
}

function closeDialog() {
    document.getElementById('dialog-overlay').classList.remove('show');
}

function saveEntry() {
    const form = document.getElementById('entry-form');
    if (!form.checkValidity()) {
        alert('请填写完整信息！');
        return;
    }
    
    const entry = {
        id: Date.now().toString(),
        type: document.getElementById('entry-type').value,
        date: getTodayDate(),
        timestamp: Date.now(),
        summary: document.getElementById('entry-summary').value,
        progress: document.getElementById('entry-progress').value,
        notes: document.getElementById('entry-notes').value,
        next: document.getElementById('entry-next').value
    };
    
    allEntries.push(entry);
    todayEntries.push(entry);
    saveData();
    
    closeDialog();
    renderTodayPlants();
}

function renderTodayPlants() {
    const container = document.getElementById('plants-container');
    if (!container) return;
    
    container.innerHTML = '';
    
    const icons = {
        '课件': '🌱',
        '实验': '🌿',
        '文献': '🌻'
    };
    
    todayEntries.forEach(entry => {
        const plant = document.createElement('div');
        plant.className = 'pixel-plant';
        plant.innerHTML = `
            <span class="plant-icon">${icons[entry.type] || '🌱'}</span>
            <span class="plant-name">${entry.summary.substring(0, 8)}...</span>
        `;
        container.appendChild(plant);
    });
}

function generateDiary() {
    if (todayEntries.length === 0) {
        alert('今天还没有种植任何作物哦！');
        return;
    }
    
    localStorage.setItem('diary_date', getTodayDate());
    location.href = 'diary.html';
}

function renderDiary() {
    const date = localStorage.getItem('diary_date') || getTodayDate();
    const entries = allEntries.filter(e => e.date === date);
    
    if (entries.length === 0) {
        document.getElementById('diary-text').innerHTML = `
            <p class="loading-text">📭 今天还没有日记内容...</p>
        `;
        return;
    }
    
    const completed = entries.filter(e => e.progress === '快完成了').length;
    const inProgress = entries.filter(e => e.progress === '进行中').length;
    
    let notesList = '';
    entries.forEach(e => {
        if (e.notes) {
            notesList += `- ${e.notes}\n`;
        }
    });
    
    let nextList = '';
    entries.forEach(e => {
        if (e.next) {
            nextList += `- ${e.next}\n`;
        }
    });
    
    const summaryList = entries.map(e => `- ${e.summary}`).join('\n');
    
    const diaryContent = `【${date}】\n\n一、今日内容\n${summaryList}\n\n二、总体进度\n已完成 ${completed} 项，进行中 ${inProgress} 项。\n\n三、注意要点\n${notesList || '无'}\n\n四、下次继续点\n${nextList || '无'}`;
    
    const htmlContent = `
        <p>${date}</p>
        <h2>一、今日内容</h2>
        <ul>${entries.map(e => `<li>${e.summary}</li>`).join('')}</ul>
        <h2>二、总体进度</h2>
        <p>已完成 ${completed} 项，进行中 ${inProgress} 项。</p>
        <h2>三、注意要点</h2>
        <ul>${notesList ? entries.filter(e => e.notes).map(e => `<li>${e.notes}</li>`).join('') : '<li>无</li>'}</ul>
        <h2>四、下次继续点</h2>
        <ul>${nextList ? entries.filter(e => e.next).map(e => `<li>${e.next}</li>`).join('') : '<li>无</li>'}</ul>
    `;
    
    document.getElementById('diary-text').innerHTML = htmlContent;
    document.getElementById('diary-text').dataset.rawContent = diaryContent;
}

function copyToClipboard() {
    const content = document.getElementById('diary-text').dataset.rawContent;
    if (!content) return;
    
    navigator.clipboard.writeText(content).then(() => {
        alert('已复制到剪贴板！');
    }).catch(() => {
        alert('复制失败，请手动复制');
    });
}

function downloadAsTxt() {
    const content = document.getElementById('diary-text').dataset.rawContent;
    if (!content) return;
    
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `科研日记_${getTodayDate()}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

function renderWarehouse() {
    const categories = ['课件', '实验', '文献'];
    
    categories.forEach(cat => {
        const entries = allEntries.filter(e => e.type === cat).sort((a, b) => b.timestamp - a.timestamp);
        const countEl = document.getElementById(`count-${cat}`);
        const listEl = document.getElementById(`list-${cat}`);
        
        countEl.textContent = entries.length;
        
        listEl.innerHTML = '';
        
        if (entries.length === 0) {
            listEl.innerHTML = '<div style="text-align:center; color:#8B4513; font-size:7px;">空空如也...</div>';
            return;
        }
        
        entries.forEach(entry => {
            const item = document.createElement('div');
            item.className = 'entry-item';
            item.innerHTML = `
                <div class="entry-item-title">${entry.summary}</div>
                <div class="entry-item-meta">
                    <span>${entry.date}</span>
                    <span>${entry.progress}</span>
                </div>
            `;
            item.addEventListener('click', () => showEntryDetail(entry));
            listEl.appendChild(item);
        });
    });
    
    if (allEntries.length === 0) {
        document.getElementById('empty-state').style.display = 'block';
    }
}

function toggleJar(category) {
    const contents = document.getElementById(`contents-${category}`);
    contents.classList.toggle('expanded');
}

function searchEntries() {
    const query = document.getElementById('search-input').value.toLowerCase();
    
    if (!query) {
        renderWarehouse();
        return;
    }
    
    const categories = ['课件', '实验', '文献'];
    
    categories.forEach(cat => {
        const entries = allEntries.filter(e => 
            e.type === cat && 
            (e.summary.toLowerCase().includes(query) ||
             e.notes.toLowerCase().includes(query) ||
             e.next.toLowerCase().includes(query))
        ).sort((a, b) => b.timestamp - a.timestamp);
        
        const countEl = document.getElementById(`count-${cat}`);
        const listEl = document.getElementById(`list-${cat}`);
        
        countEl.textContent = entries.length;
        
        listEl.innerHTML = '';
        
        if (entries.length === 0) {
            listEl.innerHTML = '<div style="text-align:center; color:#8B4513; font-size:7px;">无匹配...</div>';
            return;
        }
        
        entries.forEach(entry => {
            const item = document.createElement('div');
            item.className = 'entry-item';
            item.innerHTML = `
                <div class="entry-item-title">${entry.summary}</div>
                <div class="entry-item-meta">
                    <span>${entry.date}</span>
                    <span>${entry.progress}</span>
                </div>
            `;
            item.addEventListener('click', () => showEntryDetail(entry));
            listEl.appendChild(item);
        });
    });
}

function showEntryDetail(entry) {
    const detail = `
📅 日期：${entry.date}
📁 分类：${entry.type}
📝 摘要：${entry.summary}
📊 进度：${entry.progress}
⚠️ 注意点：${entry.notes || '无'}
▶️ 下次开始：${entry.next || '无'}
    `;
    alert(detail);
}

document.addEventListener('DOMContentLoaded', init);