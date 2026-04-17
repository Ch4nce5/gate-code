// --- INITIAL SETUP ---
let editIndex = null;
const modal = document.getElementById('modal');
const saveBtn = document.getElementById('saveBtn');
const closeBtn = document.getElementById('closeBtn');
const addBtn = document.getElementById('addBtn');
const gpsBtn = document.getElementById('gpsBtn');
const searchBar = document.getElementById('searchBar');
const themeToggle = document.getElementById('themeToggle');
const codeList = document.getElementById('codeList');

// 1. THE MATH: Haversine formula for distance
function getDistance(lat1, lon1, lat2, lon2) {
    const R = 3958.8; 
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
}

// 2. THE RENDERER: Fast display first, then GPS sort
function renderList() {
    let savedCodes = JSON.parse(localStorage.getItem('gateCodes')) || [];
    const searchString = searchBar.value.toLowerCase();

    // Filter by search text immediately
    let filtered = savedCodes.filter(item => 
        item.address.toLowerCase().includes(searchString) || 
        (item.note && item.note.toLowerCase().includes(searchString))
    );

    // Function to draw the cards to the screen
    const draw = (userLat = null, userLon = null) => {
        if (userLat && userLon) {
            filtered.forEach(item => {
                const coords = item.address.match(/Fixed: (-?\d+\.\d+), (-?\d+\.\d+)/);
                item.dist = coords ? getDistance(userLat, userLon, parseFloat(coords[1]), parseFloat(coords[2])) : 9999;
            });
            filtered.sort((a, b) => a.dist - b.dist);
        }

        codeList.innerHTML = '';
        filtered.forEach((item, index) => {
            const card = document.createElement('div');
            card.className = 'code-card';
            const distTag = (item.dist && item.dist < 999) ? 
                `<span style="float:right; font-size:0.85em; color:#28a745; font-weight:bold;">${item.dist.toFixed(2)} mi</span>` : '';

            card.innerHTML = `
                <div style="flex-grow: 1;">
                    ${distTag}
                    <strong style="font-size: 1.1em; display: block; margin-bottom: 4px;">${item.address}</strong>
                    <span style="color: #007bff; font-weight: bold; font-size: 1.2em;">Code: ${item.code}</span>
                    ${item.note ? `<p style="margin: 5px 0 0 0; font-size: 0.9em; color: #888; font-style: italic;">Note: ${item.note}</p>` : ''}
                </div>
                <div style="margin-top: 12px; display: flex; gap: 10px;">
                    <button onclick="editEntry(${index})" style="flex: 1; background: #ffc107; border: none; padding: 10px; border-radius: 8px; font-weight: bold;">Edit</button>
                    <button onclick="deleteEntry(${index})" style="flex: 1; background: #dc3545; color: white; border: none; padding: 10px; border-radius: 8px; font-weight: bold;">Delete</button>
                </div>
            `;
            codeList.appendChild(card);
        });
    };

    // Draw immediately so the user sees their data
    draw();

    // Try to get GPS to improve the list order
    navigator.geolocation.getCurrentPosition(
        (pos) => draw(pos.coords.latitude, pos.coords.longitude),
        () => console.log("GPS denied/unavailable"),
        { timeout: 4000 }
    );
}

// 3. GPS BUTTON ACTION
gpsBtn.onclick = () => {
    gpsBtn.innerText = "Wait...";
    navigator.geolocation.getCurrentPosition((position) => {
        const lat = position.coords.latitude.toFixed(5);
        const lon = position.coords.longitude.toFixed(5);
        document.getElementById('newAddress').value = `📍 Fixed: ${lat}, ${lon}`;
        gpsBtn.innerText = "📍";
    }, () => {
        alert("GPS error. Check permissions.");
        gpsBtn.innerText = "📍";
    }, { enableHighAccuracy: true, timeout: 5000 });
};

// 4. SAVE ACTION
saveBtn.onclick = () => {
    const address = document.getElementById('newAddress').value;
    const code = document.getElementById('newCode').value;
    const note = document.getElementById('newNote').value;

    if (address && code) {
        let savedCodes = JSON.parse(localStorage.getItem('gateCodes')) || [];
        const entryData = { address, code, note };

        if (editIndex !== null) {
            savedCodes[editIndex] = entryData;
        } else {
            savedCodes.push(entryData);
        }
        
        localStorage.setItem('gateCodes', JSON.stringify(savedCodes));
        modal.style.display = "none";
        renderList();
    } else {
        alert("Address and Code are required!");
    }
};

// 5. THEME & MODAL TOGGLES
addBtn.onclick = () => {
    editIndex = null;
    document.getElementById('newAddress').value = '';
    document.getElementById('newCode').value = '';
    document.getElementById('newNote').value = '';
    modal.style.display = "block";
};

closeBtn.onclick = () => modal.style.display = "none";

themeToggle.onclick = () => {
    document.body.classList.toggle('dark-theme');
    const isDark = document.body.classList.contains('dark-theme');
    themeToggle.innerText = isDark ? '☀️' : '🌙';
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
};

// 6. EDIT & DELETE (Attached to window so HTML can see them)
window.deleteEntry = (index) => {
    if(confirm("Delete this code?")) {
        let savedCodes = JSON.parse(localStorage.getItem('gateCodes')) || [];
        savedCodes.splice(index, 1);
        localStorage.setItem('gateCodes', JSON.stringify(savedCodes));
        renderList();
    }
};

window.editEntry = (index) => {
    let savedCodes = JSON.parse(localStorage.getItem('gateCodes')) || [];
    const item = savedCodes[index];
    document.getElementById('newAddress').value = item.address;
    document.getElementById('newCode').value = item.code;
    document.getElementById('newNote').value = item.note || '';
    editIndex = index;
    modal.style.display = "block";
};

// 7. STARTUP
if (localStorage.getItem('theme') === 'dark') {
    document.body.classList.add('dark-theme');
    themeToggle.innerText = '☀️';
}
searchBar.addEventListener('input', renderList);
renderList();
