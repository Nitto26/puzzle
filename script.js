// --- DOM ELEMENTS ---
const landingScreen = document.getElementById('landing-screen');
const loginScreen = document.getElementById('login-screen');
const gameScreen = document.getElementById('game-screen');
const container = document.getElementById('game-container');
const root = document.documentElement;
const timerDisplay = document.getElementById('timer');

// --- GAME STATE ---
let currentUser = null;
let currentLevel = 1; 
let gridSize = 3; 
let tiles = [];
let emptySlot = { row: 2, col: 2 };
let isShuffling = false;
let currentImage = 'https://picsum.photos/600/600';
let timerInterval;
let secondsElapsed = 0;
let gameActive = false;

// --- INITIALIZATION ---
// Update leaderboard on load
updateLeaderboard();

// Listen for storage changes (Live updates from other tabs)
window.addEventListener('storage', updateLeaderboard);

// --- NAVIGATION ---
function showLogin() {
    landingScreen.classList.add('hidden');
    loginScreen.classList.remove('hidden');
}

function showLanding() {
    loginScreen.classList.add('hidden');
    gameScreen.classList.add('hidden');
    landingScreen.classList.remove('hidden');
    updateLeaderboard();
}

// --- DATA MANAGEMENT ---
function getUsers() {
    return JSON.parse(localStorage.getItem('puzzleUsers')) || [];
}

function saveUser(username, password) {
    const users = getUsers();
    users.push({ 
        username, 
        password, 
        bestTime: Infinity, // Lower is better
        bestTimeDisplay: "--:--",
        date: new Date().toLocaleDateString() 
    });
    localStorage.setItem('puzzleUsers', JSON.stringify(users));
}

function updateUserScore(username, seconds, displayTime) {
    const users = getUsers();
    const user = users.find(u => u.username === username);
    
    if (user) {
        // Only update if this new time is faster (lower seconds)
        if (seconds < (user.bestTime || Infinity)) {
            user.bestTime = seconds;
            user.bestTimeDisplay = displayTime;
            localStorage.setItem('puzzleUsers', JSON.stringify(users));
            // Trigger storage event manually for current tab to update
            updateLeaderboard();
        }
    }
}

// --- LEADERBOARD LOGIC ---
function updateLeaderboard() {
    const tbody = document.getElementById('leaderboard-body');
    if (!tbody) return; // Guard clause if element doesn't exist

    const users = getUsers();
    
    // Sort by Best Time (Ascending), ignoring those with Infinity
    const rankedUsers = users
        .filter(u => u.bestTime !== Infinity && u.bestTime !== undefined)
        .sort((a, b) => a.bestTime - b.bestTime)
        .slice(0, 5); // Top 5

    tbody.innerHTML = '';
    
    if (rankedUsers.length === 0) {
        tbody.innerHTML = '<tr><td colspan="3" style="text-align:center; color:#777;">No scores yet. Be the first!</td></tr>';
        return;
    }

    rankedUsers.forEach((u, index) => {
        const medal = index === 0 ? '🥇' : (index === 1 ? '🥈' : (index === 2 ? '🥉' : `#${index + 1}`));
        tbody.innerHTML += `
            <tr>
                <td>${medal}</td>
                <td>${u.username}</td>
                <td>${u.bestTimeDisplay}</td>
            </tr>
        `;
    });
}

// --- LOGIN LOGIC ---
function handleLogin() {
    const userIn = document.getElementById('username-input').value.trim();
    const passIn = document.getElementById('password-input').value.trim();
    const errorMsg = document.getElementById('login-error');

    if (!userIn || !passIn) {
        errorMsg.innerText = "Please fill in both fields.";
        return;
    }

    // REDIRECT TO SEPARATE ADMIN PAGE
    if (userIn === "admin" && passIn === "admin") {
        window.location.href = "admin.html";
        return;
    }

    const users = getUsers();
    const existingUser = users.find(u => u.username === userIn);

    if (existingUser) {
        if (existingUser.password === passIn) {
            startGameSession(userIn);
        } else {
            errorMsg.innerText = "Wrong password!";
        }
    } else {
        saveUser(userIn, passIn);
        startGameSession(userIn);
    }
}

function startGameSession(username) {
    currentUser = username;
    loginScreen.classList.add('hidden');
    gameScreen.classList.remove('hidden');
    document.getElementById('player-name-display').innerText = username;
    document.getElementById('login-error').innerText = "";
    initGame(1);
}

function logout() {
    stopTimer();
    currentUser = null;
    document.getElementById('username-input').value = "";
    document.getElementById('password-input').value = "";
    showLanding();
}

// --- GAME LOGIC (UNCHANGED) ---
function startTimer() {
    stopTimer();
    secondsElapsed = 0;
    timerDisplay.innerText = "00:00";
    gameActive = true;
    timerInterval = setInterval(() => {
        secondsElapsed++;
        const mins = Math.floor(secondsElapsed / 60).toString().padStart(2, '0');
        const secs = (secondsElapsed % 60).toString().padStart(2, '0');
        timerDisplay.innerText = `${mins}:${secs}`;
    }, 1000);
}

function stopTimer() {
    clearInterval(timerInterval);
    gameActive = false;
}

function initGame(level) {
    stopTimer();
    timerDisplay.innerText = "00:00";
    
    currentLevel = level;
    if (currentLevel === 1) gridSize = 3;
    if (currentLevel === 2) gridSize = 4;
    if (currentLevel === 3) gridSize = 5;

    root.style.setProperty('--tile-count', gridSize);
    document.getElementById('grid-info').innerText = `${gridSize}x${gridSize} Grid - Level ${currentLevel}`;
    
    document.getElementById('next-level-btn').style.display = 'none';
    document.getElementById('skip-btn').style.display = 'block'; 
    document.getElementById('message').innerText = '';
    document.getElementById('shuffle-btn').disabled = false;

    container.innerHTML = '';
    tiles = [];
    emptySlot = { row: gridSize - 1, col: gridSize - 1 };
    const tileSize = 300 / gridSize; 

    for (let row = 0; row < gridSize; row++) {
        for (let col = 0; col < gridSize; col++) {
            if (row === gridSize - 1 && col === gridSize - 1) break;

            const tile = document.createElement('div');
            tile.classList.add('tile');
            tile.style.top = `${row * tileSize}px`;
            tile.style.left = `${col * tileSize}px`;
            tile.style.backgroundPosition = `-${col * tileSize}px -${row * tileSize}px`;
            tile.style.backgroundImage = `url(${currentImage})`;
            tile.dataset.row = row;
            tile.dataset.col = col;
            tile.dataset.correctRow = row;
            tile.dataset.correctCol = col;
            tile.addEventListener('click', () => moveTile(tile));
            container.appendChild(tile);
            tiles.push(tile);
        }
    }
    setTimeout(shuffleBoard, 500);
}

function moveTile(tile) {
    if (isShuffling) return;
    const row = parseInt(tile.dataset.row);
    const col = parseInt(tile.dataset.col);
    const tileSize = 300 / gridSize;
    const dist = Math.abs(row - emptySlot.row) + Math.abs(col - emptySlot.col);

    if (dist === 1) {
        tile.style.top = `${emptySlot.row * tileSize}px`;
        tile.style.left = `${emptySlot.col * tileSize}px`;
        const tempRow = emptySlot.row;
        const tempCol = emptySlot.col;
        emptySlot.row = row;
        emptySlot.col = col;
        tile.dataset.row = tempRow;
        tile.dataset.col = tempCol;
        if(gameActive) checkWin();
    }
}

function shuffleBoard() {
    isShuffling = true;
    stopTimer(); 
    document.getElementById('message').innerText = "Shuffling...";
    document.getElementById('next-level-btn').style.display = 'none';
    document.getElementById('skip-btn').style.display = 'none'; 
    document.getElementById('shuffle-btn').disabled = true; 
    
    let moves = 0;
    const maxMoves = gridSize * 30; 
    const tileSize = 300 / gridSize;

    const interval = setInterval(() => {
        const neighborTiles = tiles.filter(t => {
            const r = parseInt(t.dataset.row);
            const c = parseInt(t.dataset.col);
            return Math.abs(r - emptySlot.row) + Math.abs(c - emptySlot.col) === 1;
        });
        const randomTile = neighborTiles[Math.floor(Math.random() * neighborTiles.length)];
        const r = parseInt(randomTile.dataset.row);
        const c = parseInt(randomTile.dataset.col);
        randomTile.style.top = `${emptySlot.row * tileSize}px`;
        randomTile.style.left = `${emptySlot.col * tileSize}px`;
        const tempRow = emptySlot.row;
        const tempCol = emptySlot.col;
        emptySlot.row = r;
        emptySlot.col = c;
        randomTile.dataset.row = tempRow;
        randomTile.dataset.col = tempCol;
        moves++;
        if (moves >= maxMoves) {
            clearInterval(interval);
            isShuffling = false;
            document.getElementById('message').innerText = "";
            document.getElementById('skip-btn').style.display = 'block'; 
            document.getElementById('shuffle-btn').disabled = false;
            startTimer(); 
        }
    }, 5);
}

function checkWin() {
    const isSolved = tiles.every(tile => {
        return tile.dataset.row === tile.dataset.correctRow && 
               tile.dataset.col === tile.dataset.correctCol;
    });

    if (isSolved && !isShuffling) {
        stopTimer(); 
        const timeStr = timerDisplay.innerText;
        document.getElementById('message').innerText = "🎉 Solved in " + timeStr + "!";
        document.getElementById('shuffle-btn').disabled = true;
        document.getElementById('skip-btn').style.display = 'none'; 
        
        // SAVE SCORE IF LEVEL 3 (Assuming "Best Time" is for the hardest level, 
        // or you can save per level. Here we just save score on any win for simplicity)
        // If you want to track "Game Completion", you'd put this in Level 3 block.
        // Let's save it now:
        updateUserScore(currentUser, secondsElapsed, timeStr);

        if (currentLevel < 3) {
            document.getElementById('next-level-btn').style.display = 'inline-block';
        } else {
            document.getElementById('message').innerText = "🏆 GAME COMPLETED! Time: " + timeStr;
        }
    }
}

function nextLevel() {
    if (currentLevel < 3) initGame(currentLevel + 1);
}

function skipLevel() {
    stopTimer();
    if (currentLevel < 3) {
        initGame(currentLevel + 1);
    } else {
        document.getElementById('message').innerText = "Skipped to end. Game Over!";
        document.getElementById('skip-btn').disabled = true;
        container.innerHTML = '<h3 style="text-align:center; padding-top:100px;">Done!</h3>';
    }
}