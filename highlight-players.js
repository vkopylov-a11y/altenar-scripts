// Модуль підсвітки гравців
const csvUrl = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vRuILka51Lu4gRqZv8eIDEMTB99PFEJbUpygp9ea5_HpCrdcw-9DXCcFkfSvXecVR9RQKeEJgAP5Cdw/pub?output=csv';
let playersData = {};
let globalTooltip = null;

console.log("%c[CSV Tool] Модуль підсвітки завантажено", "color: green; font-weight: bold;");

function createGlobalTooltip() {
    if (document.getElementById('custom-global-player-tooltip')) return;
    
    globalTooltip = document.createElement('div');
    globalTooltip.id = 'custom-global-player-tooltip';
    
    Object.assign(globalTooltip.style, {
        position: 'absolute',
        display: 'none',
        backgroundColor: '#ffffff',
        border: '2px solid #FFA726',
        borderRadius: '4px',
        padding: '8px 12px',
        fontSize: '12px',
        lineHeight: '1.4',
        zIndex: '999999',
        boxShadow: '0px 4px 12px rgba(0,0,0,0.25)',
        pointerEvents: 'none',
        width: '250px',
        whiteSpace: 'normal',
        wordBreak: 'break-word',
        fontFamily: 'Arial, sans-serif'
    });
    
    document.body.appendChild(globalTooltip);
}

function parseCSVLine(text) {
    let r = []; let p = ''; let q = false;
    for (let i = 0; i < text.length; i++) {
        let c = text[i];
        if (c === '"') { q = !q; } 
        else if (c === ',' && !q) { r.push(p.trim()); p = ''; } 
        else { p += c; }
    }
    r.push(p.trim());
    return r;
}

function loadCSVData() {
    GM_xmlhttpRequest({
        method: "GET",
        url: csvUrl,
        anonymous: true,
        nocache: true,
        onload: function(response) {
            if (response.status === 200) {
                const newPlayerData = {};
                const cleanText = response.responseText.replace(/\r/g, '');
                const rows = []; let currentRow = ''; let inQuotes = false;

                for (let i = 0; i < cleanText.length; i++) {
                    let c = cleanText[i];
                    if (c === '"') inQuotes = !inQuotes;
                    if (c === '\n' && !inQuotes) { rows.push(currentRow); currentRow = ''; } 
                    else { currentRow += c; }
                }
                if (currentRow) rows.push(currentRow);

                rows.slice(1).forEach(row => {
                    if (!row.trim()) return;
                    const cols = parseCSVLine(row);
                    if (cols.length >= 4) {
                        const playerID = cols[1] ? cols[1].replace(/^"|"$/g, '').trim() : "";
                        const altenarID = cols[2] ? cols[2].replace(/^"|"$/g, '').trim() : "";
                        
                        const dataPayload = {
                            comment: cols[3] ? cols[3].replace(/^"|"$/g, '').trim() : "Немає коментаря",
                            analyst: cols[4] ? cols[4].replace(/^"|"$/g, '').trim() : "—",
                            profit:  cols[5] ? cols[5].replace(/^"|"$/g, '').trim() : "—",
                            sport:   cols[6] ? cols[6].replace(/^"|"$/g, '').trim() : ""
                        };

                        if (playerID && playerID !== "") newPlayerData[playerID] = dataPayload;
                        if (altenarID && altenarID !== "") newPlayerData[altenarID] = dataPayload;
                    }
                });
                playersData = newPlayerData;
                console.log("[CSV Tool] База синхронізована.");
            }
        }
    });
}

loadCSVData();
setInterval(loadCSVData, 30000);

function highlightTable() {
    createGlobalTooltip();
    const cells = document.querySelectorAll('td[data-field="PlayerId"]');

    cells.forEach(cell => {
        const id = cell.innerText.trim();
        const pData = playersData[id];

        if (!pData) {
            if (cell.hasAttribute('data-highlighted')) {
                cell.removeAttribute('data-highlighted');
                cell.style.backgroundColor = "";
                cell.style.color = "";
                cell.style.fontWeight = "";
                cell.style.outline = "";
                cell.onmouseenter = null;
                cell.onmouseleave = null;
            }
            return;
        }

        const row = cell.closest('tr');
        let currentSport = "";
        if (row) {
            const sportCell = row.querySelector('td[data-field="BetFeedInfo.BetSports"]');
            if (sportCell) currentSport = sportCell.innerText.trim();
        }

        // Нові м'які пастельні кольори
        let bgColor = "#FFF59D"; // М'який пастельний жовтий
        if (pData.sport && currentSport.toLowerCase() === pData.sport.toLowerCase()) {
            bgColor = "#FFCC80"; // М'який пастельний помаранчевий
        }

        cell.style.setProperty("background-color", bgColor, "important");
        cell.style.setProperty("color", "#000000", "important");
        cell.style.setProperty("font-weight", "bold", "important");
        cell.style.outline = "2px solid #FFA726"; // М'якша рамка

        if (!cell.hasAttribute('data-highlighted')) {
            cell.setAttribute('data-highlighted', 'true');

            cell.onmouseenter = function() {
                if (!globalTooltip) return;

                globalTooltip.innerHTML = `
                    <div style="display: flex; justify-content: space-between; font-weight: bold; margin-bottom: 6px; gap: 10px;">
                        <span style="color: #d32f2f; white-space: nowrap;">💰 ${pData.profit}</span>
                        <span style="color: #1976d2; white-space: nowrap;">👤 ${pData.analyst}</span>
                    </div>
                    <div style="border-top: 1px solid #ccc; padding-top: 6px; color: #333; text-align: left;">
                        📝 ${pData.comment}
                    </div>
                `;

                const rect = cell.getBoundingClientRect();
                const tooltipLeft = rect.right + window.scrollX - 10;
                const tooltipTop = rect.bottom + window.scrollY - 10;

                globalTooltip.style.left = tooltipLeft + 'px';
                globalTooltip.style.top = tooltipTop + 'px';
                globalTooltip.style.display = 'block';
            };

            cell.onmouseleave = function() {
                if (globalTooltip) globalTooltip.style.display = 'none';
            };
        }
    });
}

setInterval(highlightTable, 1000);
