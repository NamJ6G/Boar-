const board = document.getElementById("board");
const diceCube = document.getElementById("diceCube");
const diceResult = document.getElementById("diceResult");
const rollBtn = document.getElementById("rollBtn");
const turn = document.getElementById("turn");
const playerCount = document.getElementById("playerCount");
const eventLog = document.getElementById("eventLog");
const fxOverlay = document.getElementById("fxOverlay");

function playCenterFX(type) {
    return new Promise(resolve => {
        fxOverlay.classList.remove("hidden");

        if (type === "portal") {
            fxOverlay.innerHTML = `<div class="fx-portal">🌀</div>`;
            setTimeout(() => {
                fxOverlay.classList.add("hidden");
                fxOverlay.innerHTML = "";
                resolve();
            }, 1400);
        } else if (type === "death") {
            fxOverlay.innerHTML = `<div class="fx-death">💀</div>`;
            setTimeout(() => {
                fxOverlay.classList.add("hidden");
                fxOverlay.innerHTML = "";
                resolve();
            }, 1500);
        } else if (type === "grave") {
            fxOverlay.innerHTML = `
                <div class="fx-grave-box">
                    <div class="fx-zombie-rise">🧟</div>
                    <div class="fx-tombstone">🪦</div>
                </div>
            `;
            setTimeout(() => {
                fxOverlay.classList.add("hidden");
                fxOverlay.innerHTML = "";
                resolve();
            }, 1800);
        } else {
            resolve();
        }
    });
}

const boardMap = [
    { type: "start", icon: "START", label: "➔" },
    { type: "normal", icon: "", label: "" },
    { type: "equip", icon: "🍀", label: "" },
    { type: "skill", icon: "📖", label: "" },
    { type: "portal", icon: "🌀", label: "" },
    { type: "equip", icon: "🍀", label: "" },
    { type: "death", icon: "💀", label: "" },
    { type: "normal", icon: "", label: "" },
    { type: "equip", icon: "🍀", label: "" },
    { type: "gacha", icon: "🎰", label: "" },

    { type: "normal", icon: "", label: "" },
    { type: "equip", icon: "🍀", label: "" },
    { type: "skill", icon: "📖", label: "" },
    { type: "grave", icon: "🪦", label: "" },
    { type: "portal", icon: "🌀", label: "" },
    { type: "equip", icon: "🍀", label: "" },
    { type: "equip", icon: "🍀", label: "" },
    { type: "normal", icon: "", label: "" },
    { type: "magic", icon: "🔯", label: "" },

    { type: "equip", icon: "🍀", label: "" },
    { type: "equip", icon: "🍀", label: "" },
    { type: "portal", icon: "🌀", label: "" },
    { type: "normal", icon: "", label: "" },
    { type: "bomb", icon: "💣", label: "" },
    { type: "equip", icon: "🍀", label: "" },
    { type: "equip", icon: "🍀", label: "" },
    { type: "skill", icon: "📖", label: "" },
    { type: "minigame", icon: "🎮", label: "GAME" },

    { type: "blackhole", icon: "🕳️", label: "" },
    { type: "freeze", icon: "🧊", label: "" },
    { type: "death", icon: "💀", label: "" },
    { type: "equip", icon: "🍀", label: "" },
    { type: "back2", icon: "⬇️", label: "Lùi 2" },
    { type: "equip", icon: "🍀", label: "" },
    { type: "portal", icon: "🌀", label: "" },
    { type: "death", icon: "💀", label: "" }
];

const cells = [];
const positions = [];

for (let i = 0; i < 36; i++) {
    const cell = document.createElement("div");
    cell.className = "cell";
    cells.push(cell);
}

for (let i = 1; i <= 10; i++) positions.push([1, i]);
for (let i = 2; i <= 10; i++) positions.push([i, 10]);
for (let i = 9; i >= 1; i--) positions.push([10, i]);
for (let i = 9; i >= 2; i--) positions.push([i, 1]);

positions.forEach((pos, i) => {
    const cell = cells.at(i);
    const data = boardMap.at(i);
    const row = pos.at(0);
    const col = pos.at(1);

    cell.style.gridRow = row;
    cell.style.gridColumn = col;
    cell.classList.add("cell-" + data.type);

    if ((row === 1 || row === 10) && (col === 1 || col === 10)) {
        cell.classList.add("corner");
    }

    if (i === 0) {
        cell.innerHTML = `<span class="cell-text" style="font-size: 11px;">START<br>➔</span>`;
    } else if (data.type === "back2") {
        cell.innerHTML = `<span class="cell-text" style="font-size: 11px; color: #c2410c;">LÙI<br>2 Ô</span>`;
    } else if (data.type === "minigame") {
        cell.innerHTML = `<span style="font-size: 18px;">🎮</span><span class="cell-text">GAME</span>`;
    } else if (data.type === "blackhole") {
        cell.innerHTML = `<div class="blackhole-core"></div>`;
    } else if (data.type === "bomb") {
        cell.innerHTML = `<div class="time-bomb"><div class="bomb-clock"></div></div>`;
    } else {
        cell.innerHTML = `<span>${data.icon}</span>`;
    }

    board.appendChild(cell);
});

const playerColors = ["#ef4444", "#3b82f6", "#22c55e", "#eab308", "#a855f7", "#ec4899"];
const players = [];
const zombies = [];

let gameRoomConfig = {
    mode: "offline",
    roomCode: "",
    cardVisibility: "open",
    myPlayerIndex: 0,
    isHost: false,
    maxPlayers: 4
};

const net = {
    peer: null,
    hostConn: null,
    clientConns: [],
    lobbyPlayers: []
};

function resetNetwork() {
    if (net.peer) {
        net.peer.destroy();
        net.peer = null;
    }
    net.hostConn = null;
    net.clientConns = [];
    net.lobbyPlayers = [];
}

function broadcastFromHost(payload) {
    net.clientConns.forEach(conn => {
        if (conn.open) conn.send(payload);
    });
}

function sendToHost(payload) {
    if (net.hostConn && net.hostConn.open) {
        net.hostConn.send(payload);
    }
}

function updateRollButtonState() {
    if (gameRoomConfig.mode === "online" && currentPlayer !== gameRoomConfig.myPlayerIndex) {
        rollBtn.disabled = true;
        rollBtn.textContent = `⏳ Đang chờ ${players.at(currentPlayer).name}...`;
    } else {
        rollBtn.disabled = false;
        rollBtn.textContent = "🎲 Tung xúc xắc";
    }
}

function createPlayers(customNames = null) {
    players.length = 0;
    zombies.length = 0;

    const count = customNames ? customNames.length : Number(playerCount.value);

    for (let i = 0; i < count; i++) {
        const name = customNames ? customNames.at(i) : ("Người chơi " + (i + 1));
        players.push({
            name: name || ("Người chơi " + (i + 1)),
            color: playerColors.at(i),
            position: 0,
            frozenTurns: 0,
            bombTurns: 0
        });
    }
}

createPlayers();

let currentPlayer = 0;
let playing = false;
function showPlayers() {
    document.querySelectorAll(".token").forEach(token => token.remove());
    const groups = {};

    players.forEach((player, index) => {
        const position = Math.max(0, Math.min(player.position, 35));
        if (!groups[position]) groups[position] = [];
        groups[position].push({ isZombie: false, player, index });
    });

    zombies.forEach((zombie, zIndex) => {
        const position = Math.max(0, Math.min(zombie.position, 35));
        if (!groups[position]) groups[position] = [];
        groups[position].push({ isZombie: true, zombie, zIndex });
    });

    Object.entries(groups).forEach(([position, group]) => {
        group.forEach((item, i) => {
            const token = document.createElement("div");
            token.className = "token";

            if (item.isZombie) {
                token.classList.add("zombie");
                token.textContent = "🧟";
            } else {
                if (item.player.frozenTurns > 0) token.classList.add("frozen");
                token.style.backgroundColor = item.player.color;
                token.textContent = item.index + 1;
            }

            const count = group.length;
            if (count === 1) {
                token.style.left = "50%";
                token.style.bottom = "50%";
                token.style.transform = "translate(-50%, 50%)";
            } else {
                const columns = count <= 2 ? count : 2;
                const rows = Math.ceil(count / columns);
                const col = i % columns;
                const row = Math.floor(i / columns);

                token.style.left = `${(col + 0.5) * 100 / columns}%`;
                token.style.bottom = `${(row + 0.5) * 100 / rows}%`;
                token.style.transform = "translate(-50%, 50%)";
            }

            cells.at(Number(position)).appendChild(token);
        });
    });
}

function movePlayer(player, steps) {
    return new Promise(resolve => {
        if (steps === 0) {
            resolve();
            return;
        }

        let moved = 0;
        const direction = steps > 0 ? 1 : -1;
        const totalSteps = Math.abs(steps);

        const movement = setInterval(() => {
            player.position += direction;
            if (player.position < 0) player.position = 0;
            moved++;

            showPlayers();

            const safePos = Math.min(player.position, 35);
            const token = cells.at(safePos).querySelector(".token:not(.zombie)");
            if (token) {
                token.animate(
                    [
                        { transform: "translate(-50%, 50%)" },
                        { transform: "translate(-50%, calc(50% - 7px))" },
                        { transform: "translate(-50%, 50%)" }
                    ],
                    { duration: 250, easing: "ease-out" }
                );
            }

            if (moved >= totalSteps || player.position >= 36) {
                clearInterval(movement);
                resolve();
            }
        }, 250);
    });
}

async function handleCellEvent(player) {
    if (player.position >= 36) return;
    const cellData = boardMap.at(player.position);

    if (cellData.type === "equip") {
        eventLog.textContent = `🍀 ${player.name} vào ô Trang bị (sẽ cập nhật sau)!`;
    } else if (cellData.type === "skill") {
        eventLog.textContent = `📖 ${player.name} vào ô Hồi kỹ năng (sẽ cập nhật sau)!`;
    } else if (cellData.type === "gacha") {
        eventLog.textContent = `🎰 ${player.name} vào ô Máy Gacha (sẽ cập nhật sau)!`;
    } else if (cellData.type === "magic") {
        eventLog.textContent = `🔯 ${player.name} vào ô Ma pháp trận (sẽ cập nhật sau)!`;
    } else if (cellData.type === "minigame") {
        eventLog.textContent = `🎮 ${player.name} vào ô GAME TIME (sẽ cập nhật sau)!`;
    } else if (cellData.type === "bomb") {
        player.bombTurns = 3;
        eventLog.textContent = `💣 ${player.name} dính Bom hẹn giờ! Phải về đích trong 3 lượt!`;
    } else if (cellData.type === "back2") {
        eventLog.textContent = `⬇️ ${player.name} dẫm phải ô Lùi 2 ô!`;
        await new Promise(r => setTimeout(r, 500));
        await movePlayer(player, -2);
        await handleCellEvent(player);
    } else if (cellData.type === "portal") {
        const otherPortals = boardMap
            .map((c, idx) => (c.type === "portal" && idx !== player.position ? idx : -1))
            .filter(idx => idx !== -1);

        let target;
        const fourthPortal = 34;

        if (otherPortals.includes(fourthPortal)) {
            const normalPortals = otherPortals.filter(idx => idx !== fourthPortal);
            if (Math.random() < 0.05) {
                target = fourthPortal;
            } else {
                target = normalPortals.at(Math.floor(Math.random() * normalPortals.length));
            }
        } else {
            target = otherPortals.at(Math.floor(Math.random() * otherPortals.length));
        }

        eventLog.textContent = `🌀 ${player.name} bị hút vào Cổng dịch chuyển!`;
        await playCenterFX("portal");
        player.position = target;
        showPlayers();
    } else if (cellData.type === "freeze") {
        player.frozenTurns = 3;
        eventLog.textContent = `🧊 ${player.name} bị Đóng băng 3 lượt!`;
        showPlayers();
    } else if (cellData.type === "death") {
        eventLog.textContent = `💀 ${player.name} gặp Cái Chết! Quay về ô START!`;
        await playCenterFX("death");
        player.position = 0;
        player.bombTurns = 0;
        showPlayers();
    } else if (cellData.type === "blackhole") {
        eventLog.textContent = `🕳️ ${player.name} rơi vào Hố đen! Đưa mọi thứ về START!`;
        await new Promise(r => setTimeout(r, 600));
        player.position = 0;
        player.bombTurns = 0;
        showPlayers();
    } else if (cellData.type === "grave") {
        const spawnPos = player.position;
        eventLog.textContent = `🪦 ${player.name} dẫm phải Bia mộ! Chết về START & triệu hồi 1 Zombie!`;
        await playCenterFX("grave");
        player.position = 0;
        player.bombTurns = 0;
        zombies.push({ position: spawnPos });
        showPlayers();
    }
}

async function moveZombies() {
    if (zombies.length === 0) return;
    const initialCount = zombies.length;

    for (let i = 0; i < initialCount; i++) {
        const z = zombies.at(i);
        let nearestPlayer = players.at(0);
        let minDist = 999;
        let bestDir = 1;

        players.forEach(p => {
            const pPos = Math.min(p.position, 35);
            const forwardDist = (pPos - z.position + 36) % 36;
            const backwardDist = (z.position - pPos + 36) % 36;

            if (forwardDist <= backwardDist && forwardDist < minDist) {
                minDist = forwardDist;
                nearestPlayer = p;
                bestDir = 1;
            } else if (backwardDist < forwardDist && backwardDist < minDist) {
                minDist = backwardDist;
                nearestPlayer = p;
                bestDir = -1;
            }
        });

        const zRoll = Math.floor(Math.random() * 6) + 1;
        eventLog.textContent = `🧟 Zombie #${i + 1} tung được ${zRoll}, đang đuổi theo ${nearestPlayer.name}!`;
        await new Promise(r => setTimeout(r, 700));

        for (let step = 0; step < zRoll; step++) {
            z.position = (z.position + bestDir + 36) % 36;
            showPlayers();
            await new Promise(r => setTimeout(r, 250));

            for (const p of players) {
                if (p.position === z.position && p.position > 0) {
                    const bitePos = z.position;
                    eventLog.textContent = `🧟‍♂️ Zombie đã bắt được ${p.name}! ${p.name} chết về START và sinh thêm 1 Zombie!`;
                    p.position = 0;
                    p.bombTurns = 0;
                    zombies.push({ position: bitePos });
                    showPlayers();
                    await new Promise(r => setTimeout(r, 800));
                }
            }
        }
    }
}

async function nextTurn() {
    const nextIdx = (currentPlayer + 1) % players.length;

    if (nextIdx === 0 && zombies.length > 0) {
        turn.textContent = "Lượt: 🧟 Đàn Zombie đang di chuyển...";
        await moveZombies();
    }

    currentPlayer = nextIdx;
    const nextP = players.at(currentPlayer);

    if (nextP.frozenTurns > 0) {
        nextP.frozenTurns--;
        turn.textContent = `Lượt: ${nextP.name} (❄️ Đang đóng băng - còn ${nextP.frozenTurns} lượt)`;
        eventLog.textContent = `🧊 ${nextP.name} bị đóng băng nên mất lượt này!`;
        showPlayers();

        setTimeout(() => {
            nextTurn();
        }, 1200);
    } else {
        turn.textContent = "Lượt: " + nextP.name;
        playing = false;
        updateRollButtonState();
    }
}

let rotationX = -20;
let rotationY = -20;
diceCube.style.transform = `translateZ(-35px) rotateX(${rotationX}deg) rotateY(${rotationY}deg)`;

async function executeRollTurn(forcedResult = null) {
    if (playing) return;

    playing = true;
    rollBtn.disabled = true;
    eventLog.textContent = "";

    const player = players.at(currentPlayer);
    const result = forcedResult !== null ? forcedResult : (Math.floor(Math.random() * 6) + 1);

    if (gameRoomConfig.mode === "online" && forcedResult === null) {
        const msg = { type: "ROLL", result: result };
        if (gameRoomConfig.isHost) {
            broadcastFromHost(msg);
        } else {
            sendToHost(msg);
        }
    }

    const faces = {
        1: new Array(0, 0),
        2: new Array(0, 180),
        3: new Array(0, -90),
        4: new Array(0, 90),
        5: new Array(-90, 0),
        6: new Array(90, 0)
    };

    const face = faces[result];
    const faceX = face.at(0);
    const faceY = face.at(1);
    const targetX = faceX + (Math.floor((rotationX - faceX) / 360) + 3) * 360;
const targetY = faceY + (Math.floor((rotationY - faceY) / 360) + 3) * 360;
diceCube.style.transition = "transform 1.8s cubic-bezier(0.12, 0.75, 0.2, 1)";
diceCube.style.transform = `translateZ(-35px) rotateX(${targetX}deg) rotateY(${targetY}deg)`;

rotationX = targetX;
rotationY = targetY;
await new Promise(resolve => setTimeout(resolve, 1800));
diceResult.textContent = "Kết quả: " + result;
await movePlayer(player, result);
if (player.position >= 36) {
diceResult.textContent = "🏆 " + player.name + " chiến thắng!";
turn.textContent = "TRÒ CHƠI KẾT THÚC";
playing = false;
return;
}
if (player.bombTurns > 0) {
player.bombTurns--;
if (player.bombTurns === 0) {
    eventLog.textContent = `💥 BÙM! Hết 3 lượt, bom nổ! ${player.name} quay về ô START!`;
    await new Promise(r => setTimeout(r, 800));
player.position = 0;
showPlayers();
await nextTurn();
return;
} else {
eventLog.textContent = `💣 Bom của ${player.name} còn ${player.bombTurns} lượt nữa sẽ nổ! `;
}
}
await handleCellEvent(player);
if ((result === 1 || result === 6) && player.frozenTurns === 0) {
diceResult.textContent += " ⭐ Được đi tiếp!";
playing = false;
updateRollButtonState();
} else {
await nextTurn();
}
}
rollBtn?.addEventListener("click", () => {
if (playing) return;
if (gameRoomConfig.mode === "online" && currentPlayer !== gameRoomConfig.myPlayerIndex) return;
executeRollTurn(null);
});
const guideBtn = document.getElementById("guideBtn");
const guideModal = document.getElementById("guideModal");
const closeGuideBtn = document.getElementById("closeGuideBtn");

guideBtn?.addEventListener("click", () => guideModal.classList.remove("hidden"));
closeGuideBtn?.addEventListener("click", () => guideModal.classList.add("hidden"));
guideModal?.addEventListener("click", (e) => {
    if (e.target === guideModal) guideModal.classList.add("hidden");
});

const mainMenu = document.getElementById("mainMenu");
const roomSetup = document.getElementById("roomSetup");
const gameScreen = document.getElementById("gameScreen");
const setupTitle = document.getElementById("setupTitle");

const offlineModeBtn = document.getElementById("offlineModeBtn");
const onlineModeBtn = document.getElementById("onlineModeBtn");
const offlineSettings = document.getElementById("offlineSettings");
const onlineChoice = document.getElementById("onlineChoice");
const createRoomSettings = document.getElementById("createRoomSettings");
const joinRoomSettings = document.getElementById("joinRoomSettings");

const playerNameInputs = document.getElementById("playerNameInputs");
const roomCodeDisplay = document.getElementById("roomCodeDisplay");
const inGameRoomBadge = document.getElementById("inGameRoomBadge");

const onlineLobby = document.getElementById("onlineLobby");
const lobbyRoomCode = document.getElementById("lobbyRoomCode");
const lobbyVisibilityTag = document.getElementById("lobbyVisibilityTag");
const lobbyPlayerList = document.getElementById("lobbyPlayerList");
const lobbyStatusText = document.getElementById("lobbyStatusText");
const startOnlineMatchBtn = document.getElementById("startOnlineMatchBtn");
function hideAllSetupSections() {
    offlineSettings?.classList.add("hidden");
    onlineChoice?.classList.add("hidden");
    createRoomSettings?.classList.add("hidden");
    joinRoomSettings?.classList.add("hidden");
    onlineLobby?.classList.add("hidden");
}


function renderPlayerNameInputs() {
    const count = Number(playerCount.value);
    playerNameInputs.innerHTML = "";

    for (let i = 0; i < count; i++) {
        const row = document.createElement("div");
        row.className = "player-input-row";
        row.innerHTML = `
            <span class="color-dot" style="background:${playerColors.at(i)}"></span>
            <input type="text" class="offline-name-input" value="Người chơi ${i + 1}" placeholder="Tên người chơi ${i + 1}">
        `;
        playerNameInputs.appendChild(row);
    }
}

renderPlayerNameInputs();
playerCount?.addEventListener("change", renderPlayerNameInputs);

offlineModeBtn?.addEventListener("click", () => {
    mainMenu.classList.add("hidden");
    roomSetup.classList.remove("hidden");
    hideAllSetupSections();
    setupTitle.textContent = "🏠 OFFLINE ROOM SETTINGS";
    offlineSettings.classList.remove("hidden");
    renderPlayerNameInputs();
});

document.getElementById("backFromOfflineBtn")?.addEventListener("click", () => {
    roomSetup.classList.add("hidden");
    mainMenu.classList.remove("hidden");
});

document.getElementById("startOfflineGameBtn")?.addEventListener("click", () => {
    const inputs = Array.from(document.querySelectorAll(".offline-name-input"));
    const names = inputs.map((inp, idx) => inp.value.trim() || `Người chơi ${idx + 1}`);

    gameRoomConfig = { mode: "offline", roomCode: "", cardVisibility: "open", myPlayerIndex: 0, isHost: false, maxPlayers: 4 };
    inGameRoomBadge.classList.add("hidden");

    createPlayers(names);
    currentPlayer = 0;
    playing = false;
    updateRollButtonState();
    diceResult.textContent = "?";
    eventLog.textContent = "";
    turn.textContent = "Lượt: " + players.at(0).name;
    showPlayers();

    roomSetup.classList.add("hidden");
    gameScreen.classList.remove("hidden");
});

onlineModeBtn?.addEventListener("click", () => {
    mainMenu.classList.add("hidden");
    roomSetup.classList.remove("hidden");
    hideAllSetupSections();
    setupTitle.textContent = "🌐 ONLINE MULTIPLAYER";
    onlineChoice.classList.remove("hidden");
});

document.getElementById("backFromOnlineChoiceBtn")?.addEventListener("click", () => {
    roomSetup.classList.add("hidden");
    mainMenu.classList.remove("hidden");
});

document.getElementById("showCreateRoomBtn")?.addEventListener("click", () => {
    hideAllSetupSections();
    setupTitle.textContent = "➕ CREATE ONLINE ROOM";
    createRoomSettings.classList.remove("hidden");
    roomCodeDisplay.textContent = "BG-" + Math.floor(1000 + Math.random() * 9000);
});

document.getElementById("backToOnlineChoice1")?.addEventListener("click", () => {
    hideAllSetupSections();
    setupTitle.textContent = "🌐 ONLINE MULTIPLAYER";
    onlineChoice.classList.remove("hidden");
});

function renderLobbyUI() {
    lobbyPlayerList.innerHTML = "";
    net.lobbyPlayers.forEach((p, idx) => {
        const row = document.createElement("div");
        row.className = "player-input-row";
        row.innerHTML = `
            <span class="color-dot" style="background:${playerColors.at(idx)}"></span>
            <span style="font-weight:bold; flex:1;">${p.name} ${idx === 0 ? "👑 (Host)" : ""}</span>
        `;
        lobbyPlayerList.appendChild(row);
    });

    if (gameRoomConfig.isHost) {
        startOnlineMatchBtn.classList.remove("hidden");
        startOnlineMatchBtn.disabled = net.lobbyPlayers.length < 2;
        lobbyStatusText.textContent = net.lobbyPlayers.length < 2
            ? `Đang chờ thêm người chơi (${net.lobbyPlayers.length}/${gameRoomConfig.maxPlayers})...`
            : `Đã đủ điều kiện! (${net.lobbyPlayers.length}/${gameRoomConfig.maxPlayers} người)`;
    } else {
        startOnlineMatchBtn.classList.add("hidden");
        lobbyStatusText.textContent = `Đang chờ chủ phòng bắt đầu trận (${net.lobbyPlayers.length}/${gameRoomConfig.maxPlayers})...`;
    }
}

function launchOnlineGame(playerNames, visibility, roomCode) {
    gameRoomConfig.cardVisibility = visibility;
    const visIcon = visibility === "hidden" ? "🙈 Hidden" : "👁️ Open";
    inGameRoomBadge.textContent = `Room: ${roomCode} | ${visIcon}`;
    inGameRoomBadge.classList.remove("hidden");

    createPlayers(playerNames);
    currentPlayer = 0;
    playing = false;
    updateRollButtonState();
    diceResult.textContent = "?";
    eventLog.textContent = `🌐 Trận đấu bắt đầu! (${playerNames.length} người chơi)`;
    turn.textContent = "Lượt: " + players.at(0).name;
    showPlayers();

    roomSetup.classList.add("hidden");
    gameScreen.classList.remove("hidden");
}

function handleNetworkMessage(data, senderConn = null) {
    if (data.type === "JOIN_REQUEST" && gameRoomConfig.isHost) {
        if (net.lobbyPlayers.length >= gameRoomConfig.maxPlayers) {
            senderConn.send({ type: "ROOM_FULL" });
            return;
        }
        const assignedIndex = net.lobbyPlayers.length;
        net.clientConns.push(senderConn);
        net.lobbyPlayers.push({ name: data.name });

        senderConn.send({
            type: "JOIN_ACCEPTED",
            myIndex: assignedIndex,
            maxPlayers: gameRoomConfig.maxPlayers,
            visibility: gameRoomConfig.cardVisibility
        });

        renderLobbyUI();
        broadcastFromHost({
            type: "LOBBY_UPDATE",
            players: net.lobbyPlayers,
            maxPlayers: gameRoomConfig.maxPlayers,
            visibility: gameRoomConfig.cardVisibility
        });
    }
    else if (data.type === "ROOM_FULL") {
        alert("Phòng đã đầy người chơi!");
        resetNetwork();
        hideAllSetupSections();
        joinRoomSettings.classList.remove("hidden");
    }
    else if (data.type === "JOIN_ACCEPTED") {
        gameRoomConfig.myPlayerIndex = data.myIndex;
        gameRoomConfig.maxPlayers = data.maxPlayers;
        gameRoomConfig.cardVisibility = data.visibility;
    }
    else if (data.type === "LOBBY_UPDATE") {
        net.lobbyPlayers = data.players;
        gameRoomConfig.maxPlayers = data.maxPlayers;
        gameRoomConfig.cardVisibility = data.visibility;
        lobbyVisibilityTag.textContent = data.visibility === "hidden" ? "🙈 Che bài" : "👁️ Không che bài";
        renderLobbyUI();
    }
    else if (data.type === "START_GAME") {
        launchOnlineGame(data.playerNames, data.visibility, gameRoomConfig.roomCode);
    }
    else if (data.type === "ROLL") {
        if (gameRoomConfig.isHost && senderConn) {
            net.clientConns.forEach(c => {
                if (c !== senderConn && c.open) c.send(data);
            });
        }
        executeRollTurn(data.result);
    }
}

document.getElementById("confirmCreateRoomBtn")?.addEventListener("click", () => {
    const hostName = document.getElementById("hostNameInput").value.trim() || "Host";
    const maxP = Number(document.getElementById("onlineMaxPlayers").value);
    const visibility = document.getElementById("cardVisibilitySelect").value;
    const code = roomCodeDisplay.textContent;

    resetNetwork();
    gameRoomConfig = {
        mode: "online",
        roomCode: code,
        cardVisibility: visibility,
        myPlayerIndex: 0,
        isHost: true,
        maxPlayers: maxP
    };

    hideAllSetupSections();
    setupTitle.textContent = "⏳ ONLINE LOBBY";

    const lobbyBox = document.getElementById("onlineLobby");
    const codeText = document.getElementById("lobbyRoomCode");
    const visText = document.getElementById("lobbyVisibilityTag");
    const statusText = document.getElementById("lobbyStatusText");

    if (lobbyBox) lobbyBox.classList.remove("hidden");
    if (codeText) codeText.textContent = code;
    if (visText) visText.textContent = visibility === "hidden" ? "🙈 Che bài" : "👁️ Không che bài";
    if (statusText) statusText.textContent = "Đang khởi tạo máy chủ phòng...";


    net.peer = new Peer(code);

    net.peer.on("open", () => {
        net.lobbyPlayers = [{ name: hostName }];
        renderLobbyUI();
    });

    net.peer.on("connection", (conn) => {
        conn.on("data", (data) => handleNetworkMessage(data, conn));
        conn.on("close", () => {
            net.clientConns = net.clientConns.filter(c => c !== conn);
        });
    });

    net.peer.on("error", (err) => {
alert("Lỗi tạo phòng (" + err.type + "). Hãy thử tạo lại mã mới!");
});
});
const btnStartMatch = document.getElementById("startOnlineMatchBtn")
startOnlineMatchBtn?.addEventListener("click", () => {
if (!gameRoomConfig.isHost) return;
const names = net.lobbyPlayers.map(p => p.name);
broadcastFromHost({
type: "START_GAME",
playerNames: names,
visibility: gameRoomConfig.cardVisibility
});
launchOnlineGame(names, gameRoomConfig.cardVisibility, gameRoomConfig.roomCode);
});
document.getElementById("showJoinRoomBtn")?.addEventListener("click", () => {
hideAllSetupSections();
setupTitle.textContent = "🔑 JOIN ONLINE ROOM";
joinRoomSettings.classList.remove("hidden");
});
document.getElementById("backToOnlineChoice2")?.addEventListener("click", () => {
hideAllSetupSections();
setupTitle.textContent = "🌐 ONLINE MULTIPLAYER";
onlineChoice.classList.remove("hidden");
});
document.getElementById("confirmJoinRoomBtn")?.addEventListener("click", () => {
const joinName = document.getElementById("joinNameInput").value.trim() || "Guest";
const code = document.getElementById("joinCodeInput").value.trim().toUpperCase();
if (!code) {
alert("Vui lòng nhập mã phòng (ví dụ: BG-8824)!");
return;
}
resetNetwork();
gameRoomConfig = {
mode: "online",
roomCode: code,
cardVisibility: "hidden",
myPlayerIndex: 1,
isHost: false,
maxPlayers: 6
};
hideAllSetupSections();
setupTitle.textContent = "⏳ ONLINE LOBBY";
onlineLobby.classList.remove("hidden");
lobbyRoomCode.textContent = code;
lobbyPlayerList.innerHTML = "";
lobbyStatusText.textContent = "Đang kết nối tới phòng " + code + "...";
startOnlineMatchBtn.classList.add("hidden");
net.peer = new Peer();
net.peer.on("open", () => {
const conn = net.peer.connect(code);
net.hostConn = conn;
conn.on("open", () => {
conn.send({ type: "JOIN_REQUEST", name: joinName });
});
conn.on("data", (data) => handleNetworkMessage(data, conn));
conn.on("close", () => {
alert("Chủ phòng đã đóng kết nối!");
resetNetwork();
gameScreen.classList.add("hidden");
roomSetup.classList.add("hidden");
mainMenu.classList.remove("hidden");
});
});
net.peer.on("error", (err) => {
alert("Không tìm thấy phòng " + code + " hoặc lỗi mạng (" + err.type + ")!");
resetNetwork();
hideAllSetupSections();
joinRoomSettings.classList.remove("hidden");
});
});
document.getElementById("leaveLobbyBtn")?.addEventListener("click", () => {
resetNetwork();
hideAllSetupSections();
setupTitle.textContent = "🌐 ONLINE MULTIPLAYER";
onlineChoice.classList.remove("hidden");
});
document.getElementById("homeBtn")?.addEventListener("click", () => {
resetNetwork();
playing = false;
gameScreen.classList.add("hidden");
roomSetup.classList.add("hidden");
mainMenu.classList.remove("hidden");
});
