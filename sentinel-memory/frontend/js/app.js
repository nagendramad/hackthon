const API_BASE = '/api/v1';

let currentIncidents = [];
let currentMemories = [];
let memoryData = null;

function showTab(tabId) {
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    document.querySelectorAll('.tab-button').forEach(btn => {
        btn.classList.remove('active');
    });
    document.getElementById(tabId).classList.add('active');
    document.querySelector(`[data-tab="${tabId}"]`).classList.add('active');
}

document.querySelectorAll('.tab-button').forEach(button => {
    button.addEventListener('click', () => {
        showTab(button.dataset.tab);
    });
});

function showMemoryPanel(panelId) {
    document.querySelectorAll('.memory-panel').forEach(panel => {
        panel.classList.remove('active');
    });
    document.querySelectorAll('.memory-tab').forEach(btn => {
        btn.classList.remove('active');
    });
    document.getElementById(panelId).classList.add('active');
    document.querySelector(`[data-memory-tab="${panelId}"]`).classList.add('active');
}

document.querySelectorAll('.memory-tab').forEach(button => {
    button.addEventListener('click', () => {
        showMemoryPanel(button.dataset.memoryTab);
    });
});

async function apiCall(endpoint, method = 'GET', data = null) {
    try {
        const options = {
            method,
            headers: {
                'Content-Type': 'application/json',
            },
        };
        if (data) {
            options.body = JSON.stringify(data);
        }
        const response = await fetch(`${API_BASE}${endpoint}`, options);
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        return await response.json();
    } catch (error) {
        console.error('API call failed:', error);
        throw error;
    }
}

async function loadDashboard() {
    try {
        const incidents = await apiCall('/incidents');
        currentIncidents = incidents;
        
        const critical = incidents.filter(i => i.severity === 'CRITICAL').length;
        const high = incidents.filter(i => i.severity === 'HIGH').length;
        const medium = incidents.filter(i => i.severity === 'MEDIUM').length;
        const resolved = incidents.filter(i => i.status === 'RESOLVED').length;
        
        document.getElementById('critical-count').textContent = critical;
        document.getElementById('high-count').textContent = high;
        document.getElementById('medium-count').textContent = medium;
        document.getElementById('resolved-count').textContent = resolved;
        
        const recentList = document.getElementById('recent-incidents-list');
        recentList.innerHTML = incidents.slice(0, 5).map(incident => `
            <div class="incident-card ${(incident.severity || '').toLowerCase()}">
                <div class="incident-header">
                    <div class="incident-title">${incident.title}</div>
                    <span class="incident-severity severity-${(incident.severity || '').toLowerCase()}">${incident.severity || 'UNKNOWN'}</span>
                </div>
                <div class="incident-meta">
                    ${incident.asset && `Asset: ${incident.asset}`} | 
                    ${incident.user && `User: ${incident.user}`} | 
                    ${incident.attack_type && `Type: ${incident.attack_type}`}
                </div>
                <div class="incident-description">${incident.description}</div>
            </div>
        `).join('');
    } catch (error) {
        document.getElementById('recent-incidents-list').innerHTML = 
            `<div class="error">Failed to load dashboard: ${error.message}</div>`;
    }
}

async function createIncident(event) {
    event.preventDefault();
    const incident = {
        title: document.getElementById('incident-title').value,
        description: document.getElementById('incident-description').value,
        severity: document.getElementById('incident-severity').value,
        asset: document.getElementById('incident-asset').value,
        user: document.getElementById('incident-user').value,
        attack_type: document.getElementById('incident-attack-type').value,
        indicators: [],
    };
    
    try {
        await apiCall('/incidents', 'POST', incident);
        alert('Incident created successfully!');
        document.getElementById('incident-form').reset();
        loadIncidents();
    } catch (error) {
        alert(`Failed to create incident: ${error.message}`);
    }
}

async function loadIncidents() {
    try {
        const incidents = await apiCall('/incidents');
        currentIncidents = incidents;
        const list = document.getElementById('incidents-list');
        list.innerHTML = incidents.map(incident => `
            <div class="incident-card ${(incident.severity || '').toLowerCase()}">
                <div class="incident-header">
                    <div class="incident-title">${incident.title}</div>
                    <span class="incident-severity severity-${(incident.severity || '').toLowerCase()}">${incident.severity || 'UNKNOWN'}</span>
                </div>
                <div class="incident-meta">
                    ID: ${incident.incident_id || incident.id} | 
                    ${incident.asset && `Asset: ${incident.asset}`} | 
                    ${incident.user && `User: ${incident.user}`}
                </div>
                <div class="incident-description">${incident.description}</div>
                <div class="incident-actions">
                    <button onclick="analyzeIncident('${incident.incident_id || incident.id}')">Analyze</button>
                    <button onclick="viewMemory('${incident.incident_id || incident.id}')">View Memory</button>
                </div>
            </div>
        `).join('');
    } catch (error) {
        document.getElementById('incidents-list').innerHTML = 
            `<div class="error">Failed to load incidents: ${error.message}</div>`;
    }
}

async function analyzeIncident(incidentId) {
    try {
        const analysis = await apiCall('/agent/analyze', 'POST', { incident_id: incidentId });
        alert(`Analysis Complete!\n\nRisk: ${analysis.risk}\nAttack Type: ${analysis.attack_type}\nReasoning: ${analysis.reasoning}`);
    } catch (error) {
        alert(`Analysis failed: ${error.message}`);
    }
}

async function viewMemory(incidentId) {
    try {
        const memories = await apiCall(`/incidents/${incidentId}/memory`);
        alert(`Found ${memories.total} memories for incident ${incidentId}`);
    } catch (error) {
        alert(`Failed to load memory: ${error.message}`);
    }
}

async function searchMemories() {
    const query = document.getElementById('memory-search-query').value;
    if (!query) {
        alert('Please enter a search query');
        return;
    }
    
    try {
        const memories = await apiCall('/memory/retain', 'POST', { query });
        currentMemories = memories;
        const results = document.getElementById('memory-results');
        results.innerHTML = memories.map(memory => `
            <div class="memory-card">
                <h4>Memory</h4>
                <p><strong>Content:</strong> ${memory.content || memory.text}</p>
                <p><strong>Type:</strong> ${memory.type || 'world'}</p>
                ${memory.metadata ? `<p><strong>Metadata:</strong> ${JSON.stringify(memory.metadata)}</p>` : ''}
            </div>
        `).join('');
    } catch (error) {
        document.getElementById('memory-results').innerHTML = 
            `<div class="error">Search failed: ${error.message}</div>`;
    }
}

async function loadMemoryVisualization() {
    try {
        const data = await apiCall('/memory/visualization');
        memoryData = data;
        
        document.getElementById('memory-total-incidents').textContent = data.stats.total_incidents || 0;
        document.getElementById('memory-lessons-count').textContent = data.stats.lessons_count || 0;
        document.getElementById('memory-successes-count').textContent = data.stats.successes_count || 0;
        document.getElementById('memory-failures-count').textContent = data.stats.failures_count || 0;
        
        const timelineEl = document.getElementById('memory-timeline');
        if (timelineEl) {
            timelineEl.innerHTML = (data.timeline || []).map(item => `
                <div class="timeline-item">
                    <div class="timeline-card">
                        <strong>${item.title}</strong><br>
                        <small>${item.date || 'No date'}</small><br>
                        <span class="incident-severity severity-${(item.severity || '').toLowerCase()}">${item.severity || 'UNKNOWN'}</span>
                        <span>${item.status || ''}</span>
                    </div>
                </div>
            `).join('');
        }
        
        const lessonsEl = document.getElementById('memory-lessons');
        if (lessonsEl) {
            lessonsEl.innerHTML = (data.lessons || []).map(item => `
                <div class="lesson-card">
                    <strong>${item.incident_id}</strong> - ${item.attack_type || ''}<br>
                    ${item.lesson}
                </div>
            `).join('');
        }
        
        const successesEl = document.getElementById('memory-successes');
        if (successesEl) {
            successesEl.innerHTML = (data.successes || []).map(item => `
                <div class="outcome-card success">
                    <strong>${item.incident_id}</strong><br>
                    Action: ${item.action || ''}<br>
                    Outcome: ${item.outcome || ''}
                </div>
            `).join('');
        }
        
        const failuresEl = document.getElementById('memory-failures');
        if (failuresEl) {
            failuresEl.innerHTML = (data.failures || []).map(item => `
                <div class="outcome-card failure">
                    <strong>${item.incident_id}</strong><br>
                    Action: ${item.action || ''}<br>
                    Outcome: ${item.outcome || ''}
                </div>
            `).join('');
        }
    } catch (error) {
        console.error('Failed to load memory visualization:', error);
    }
}

async function sendMessage() {
    const input = document.getElementById('chat-message');
    const message = input.value.trim();
    if (!message) return;
    
    const messagesDiv = document.getElementById('chat-messages');
    messagesDiv.innerHTML += `<div class="chat-message user">${message}</div>`;
    input.value = '';
    
    try {
        const response = await apiCall('/agent/chat', 'POST', { message });
        messagesDiv.innerHTML += `<div class="chat-message assistant">${response.response}</div>`;
    } catch (error) {
        messagesDiv.innerHTML += `<div class="chat-message assistant error">Error: ${error.message}</div>`;
    }
    
    messagesDiv.scrollTop = messagesDiv.scrollHeight;
}

document.getElementById('chat-message')?.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        sendMessage();
    }
});

document.getElementById('incident-form')?.addEventListener('submit', createIncident);

document.getElementById('memory-search-query')?.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        searchMemories();
    }
});

document.addEventListener('DOMContentLoaded', () => {
    loadDashboard();
    loadIncidents();
    loadMemoryVisualization();
});
