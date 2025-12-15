// --- ADMIN PAGE LOGIC ---

document.addEventListener('DOMContentLoaded', () => {
    loadAdminTable();
    
    // Auto-update if data changes elsewhere
    window.addEventListener('storage', loadAdminTable);
});

function getUsers() {
    return JSON.parse(localStorage.getItem('puzzleUsers')) || [];
}

function loadAdminTable() {
    const tbody = document.getElementById('admin-table-body');
    if (!tbody) return;

    const users = getUsers();
    tbody.innerHTML = ''; 

    if(users.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5">No users registered yet.</td></tr>';
        return;
    }

    // Sort by Date joined (newest first)
    // users.reverse(); 

    users.forEach((u, index) => {
        const timeDisplay = u.bestTimeDisplay || "Not Played";
        
        const row = `
            <tr>
                <td>${index + 1}</td>
                <td>${u.username}</td>
                <td>${u.password}</td>
                <td style="color:${u.bestTimeDisplay ? '#00cec9' : '#777'}">${timeDisplay}</td>
                <td>${u.date}</td>
            </tr>
        `;
        tbody.innerHTML += row;
    });
}

function clearDatabase() {
    if(confirm("Are you sure you want to delete ALL users and scores?")) {
        localStorage.removeItem('puzzleUsers');
        loadAdminTable();
    }
}

function adminLogout() {
    window.location.href = "index.html";
}