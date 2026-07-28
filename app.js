// Default sledované kryptoměny
const DEFAULT_COINS = [
    { symbol: "LIFE", name: "LifeInvader Chain", icon: "users" },
    { symbol: "FLK", name: "Fleeca Token", icon: "landmark" },
    { symbol: "MWX", name: "Merryweather Crypto", icon: "shield" },
    { symbol: "PEG", name: "Pegassi Coin", icon: "car" }
];

// Vzorová historická data pro okamžité zaplnění (aby dashboard vypadal skvěle)
const SAMPLE_HISTORY = [
    // LIFE (LifeInvader) - min: 100, max: 150, current: 128.11
    { crypto: "LIFE", price: 112.50, timestamp: Date.now() - 3600000 * 8 },
    { crypto: "LIFE", price: 150.00, timestamp: Date.now() - 3600000 * 7 }, // max
    { crypto: "LIFE", price: 135.00, timestamp: Date.now() - 3600000 * 6 },
    { crypto: "LIFE", price: 120.00, timestamp: Date.now() - 3600000 * 5 },
    { crypto: "LIFE", price: 100.00, timestamp: Date.now() - 3600000 * 4 }, // min
    { crypto: "LIFE", price: 115.00, timestamp: Date.now() - 3600000 * 2 },
    { crypto: "LIFE", price: 128.11, timestamp: Date.now() }, // current

    // FLK (Fleeca Token) - min: 38, max: 55, current: 45.65
    { crypto: "FLK", price: 42.00, timestamp: Date.now() - 3600000 * 9 },
    { crypto: "FLK", price: 38.00, timestamp: Date.now() - 3600000 * 8 }, // min
    { crypto: "FLK", price: 45.00, timestamp: Date.now() - 3600000 * 6 },
    { crypto: "FLK", price: 55.00, timestamp: Date.now() - 3600000 * 4 }, // max
    { crypto: "FLK", price: 48.00, timestamp: Date.now() - 3600000 * 2 },
    { crypto: "FLK", price: 45.65, timestamp: Date.now() }, // current

    // MWX (Merryweather) - min: 720, max: 920, current: 792.66
    { crypto: "MWX", price: 850.00, timestamp: Date.now() - 3600000 * 7 },
    { crypto: "MWX", price: 720.00, timestamp: Date.now() - 3600000 * 5 }, // min
    { crypto: "MWX", price: 920.00, timestamp: Date.now() - 3600000 * 3 }, // max
    { crypto: "MWX", price: 880.00, timestamp: Date.now() - 3600000 * 2 },
    { crypto: "MWX", price: 792.66, timestamp: Date.now() }, // current

    // PEG (Pegassi) - min: 11000, max: 15500, current: 13975
    { crypto: "PEG", price: 12000.00, timestamp: Date.now() - 3600000 * 8 },
    { crypto: "PEG", price: 15500.00, timestamp: Date.now() - 3600000 * 6 }, // max
    { crypto: "PEG", price: 14500.00, timestamp: Date.now() - 3600000 * 4 },
    { crypto: "PEG", price: 11000.00, timestamp: Date.now() - 3600000 * 2 }, // min
    { crypto: "PEG", price: 13975.00, timestamp: Date.now() } // current
];

// Globální stav aplikace
let coins = [];
let priceHistory = [];
let isFirebase = false;
let db = null; // Firestore instance

// Elementy DOM
const dbStatusBadge = document.getElementById("db-status-badge");
const cryptoCardsContainer = document.getElementById("crypto-cards-container");
const selectCrypto = document.getElementById("select-crypto");
const formAddPrice = document.getElementById("form-add-price");
const inputPrice = document.getElementById("input-price");
const historyTableBody = document.getElementById("history-table-body");
const btnAdmin = document.getElementById("btn-admin");
const adminModal = document.getElementById("admin-modal");
const btnCloseModal = document.getElementById("btn-close-modal");
const formFirebaseConfig = document.getElementById("form-firebase-config");
const btnClearFb = document.getElementById("btn-clear-fb");
const formAddCoin = document.getElementById("form-add-coin");
const settingsCoinList = document.getElementById("settings-coin-list");

// Načtení nastavení a inicializace
document.addEventListener("DOMContentLoaded", () => {
    initApp();
    setupEventListeners();
});

// Hlavní inicializační funkce
function initApp() {
    // 1. Načtení sledovaných kryptoměn (z localStorage nebo výchozí)
    const storedCoins = localStorage.getItem("skylife_coins");
    if (storedCoins && !storedCoins.includes("BTC")) {
        coins = JSON.parse(storedCoins);
    } else {
        coins = [...DEFAULT_COINS];
        localStorage.setItem("skylife_coins", JSON.stringify(coins));
        localStorage.removeItem("skylife_history"); // vyčistit starou historii BTC/KAS
    }

    // 2. Kontrola Firebase konfigurace
    let activeConfig = firebaseConfig; // z config.js
    
    // Zkontrolujeme, jestli si uživatel neuložil Firebase nastavení v prohlížeči
    const customConfigStr = localStorage.getItem("skylife_firebase_config");
    if (customConfigStr) {
        try {
            const parsed = JSON.parse(customConfigStr);
            if (parsed.apiKey) activeConfig = parsed;
        } catch (e) {
            console.error("Chyba při čtení Firebase konfigurace z localStorage", e);
        }
    }

    // Rozhodnutí o režimu
    const useFirebase = activeConfig && 
                        activeConfig.apiKey && 
                        !activeConfig.apiKey.includes("VASE_") && 
                        activeConfig.apiKey !== "";

    if (useFirebase) {
        initFirebase(activeConfig);
    } else {
        initLocalMode();
    }

    // Naplnění selectu kryptoměn ve formuláři
    updateCryptoSelectOptions();
    // Vykreslení seznamu pro správu v admin panelu
    renderSettingsCoinList();
}

// Inicializace Firebase (Firestore)
function initFirebase(config) {
    try {
        // Inicializujeme aplikaci pouze pokud ještě nebyla inicializována
        if (!firebase.apps.length) {
            firebase.initializeApp(config);
        }
        db = firebase.firestore();
        isFirebase = true;

        // Upravit status badge
        dbStatusBadge.className = "status-badge firebase-mode";
        dbStatusBadge.querySelector(".status-text").innerText = "Firebase online";

        // Vyplnění hodnot do admin formuláře
        document.getElementById("fb-apiKey").value = config.apiKey || "";
        document.getElementById("fb-projectId").value = config.projectId || "";

        // Poslech změn v reálném čase z Firestore
        db.collection("prices")
            .orderBy("timestamp", "desc")
            .limit(150)
            .onSnapshot((snapshot) => {
                priceHistory = [];
                snapshot.forEach((doc) => {
                    const data = doc.data();
                    priceHistory.push({
                        id: doc.id,
                        crypto: data.crypto,
                        price: Number(data.price),
                        timestamp: data.timestamp ? (data.timestamp.seconds * 1000 || data.timestamp) : Date.now()
                    });
                });

                // Pokud je Firestore prázdný, nabídneme nebo automaticky vytvoříme vzorová data
                if (priceHistory.length === 0) {
                    console.log("Firebase databáze je prázdná, nahrávám vzorová data...");
                    seedFirebaseMockData();
                } else {
                    updateDashboard();
                }
            }, (error) => {
                console.error("Chyba při stahování dat z Firebase:", error);
                alert("Nepodařilo se připojit k Firebase. Zkontrolujte pravidla zabezpečení (Security Rules) a konfiguraci.");
                initLocalMode();
            });

    } catch (e) {
        console.error("Chyba při inicializaci Firebase:", e);
        alert("Chyba při spuštění Firebase SDK. Přepínám do lokálního režimu.");
        initLocalMode();
    }
}

// Nahrání mock dat do Firebase
function seedFirebaseMockData() {
    if (!db) return;
    const batch = db.batch();
    SAMPLE_HISTORY.forEach((item) => {
        const docRef = db.collection("prices").doc();
        batch.set(docRef, {
            crypto: item.crypto,
            price: item.price,
            timestamp: firebase.firestore.Timestamp.fromDate(new Date(item.timestamp))
        });
    });
    batch.commit().then(() => {
        console.log("Vzorová data úspěšně nahrána do Firebase!");
    }).catch(err => {
        console.error("Chyba při nahrávání vzorových dat:", err);
    });
}

// Inicializace lokálního režimu (LocalStorage)
function initLocalMode() {
    isFirebase = false;
    db = null;

    dbStatusBadge.className = "status-badge local-mode";
    dbStatusBadge.querySelector(".status-text").innerText = "Lokální režim (Offline)";

    // Načtení historie z localStorage
    const localHistory = localStorage.getItem("skylife_history");
    if (localHistory) {
        priceHistory = JSON.parse(localHistory);
    } else {
        // Pokud nic nemáme, nahrajeme SAMPLE_HISTORY, aby web nevypadal prázdný
        priceHistory = [...SAMPLE_HISTORY];
        localStorage.setItem("skylife_history", JSON.stringify(priceHistory));
    }

    updateDashboard();
}

// Přepočítání a vykreslení celého dashboardu
function updateDashboard() {
    const coinData = analyzeHistory();
    renderCryptoCards(coinData);
    renderRecommendations(coinData);
    renderHistoryTable();
    lucide.createIcons(); // inicializace nových ikon
}

// Analýza historie dat a výpočet statistik pro každý coin
function analyzeHistory() {
    const result = {};

    // Inicializujeme strukturu pro každý sledovaný coin
    coins.forEach(coin => {
        result[coin.symbol] = {
            symbol: coin.symbol,
            name: coin.name,
            icon: coin.icon,
            currentPrice: null,
            minPrice: null,
            maxPrice: null,
            changePercent: 0,
            allPrices: []
        };
    });

    // Seseskupíme ceny podle coinu a najdeme min/max/current
    priceHistory.forEach(item => {
        const coin = result[item.crypto];
        if (coin) {
            coin.allPrices.push({
                price: item.price,
                timestamp: item.timestamp
            });
        }
    });

    // Pro každý coin spočítáme metriky
    Object.keys(result).forEach(symbol => {
        const coin = result[symbol];
        
        // Seřadíme ceny od nejstarších po nejnovější pro analýzu změn
        coin.allPrices.sort((a, b) => a.timestamp - b.timestamp);

        if (coin.allPrices.length > 0) {
            const pricesOnly = coin.allPrices.map(p => p.price);
            coin.currentPrice = pricesOnly[pricesOnly.length - 1];
            coin.minPrice = Math.min(...pricesOnly);
            coin.maxPrice = Math.max(...pricesOnly);

            // Výpočet procentuální změny oproti předchozímu záznamu
            if (coin.allPrices.length > 1) {
                const prevPrice = pricesOnly[pricesOnly.length - 2];
                coin.changePercent = ((coin.currentPrice - prevPrice) / prevPrice) * 100;
            } else {
                coin.changePercent = 0;
            }
        } else {
            // Pokud pro coin nemáme žádná data
            coin.currentPrice = 0;
            coin.minPrice = 0;
            coin.maxPrice = 0;
            coin.changePercent = 0;
        }

        // Výpočet pozice v rozmezí (min = 0%, max = 100%)
        if (coin.maxPrice > coin.minPrice) {
            coin.positionPercent = ((coin.currentPrice - coin.minPrice) / (coin.maxPrice - coin.minPrice)) * 100;
        } else {
            coin.positionPercent = 50; // default střed
        }

        // Určení doporučení (MINE, BUY, SELL, HOLD)
        // 1. Těžba - vyplatí se těžit to, co je nejvíce pod svým průměrem (v propadu)
        // 2. Nákup - když je cena blízko minima
        // 3. Prodej - když je cena blízko maxima
        if (coin.allPrices.length > 0) {
            if (coin.positionPercent <= 25) {
                coin.recommendation = "BUY"; // blízko minima -> doporučeno koupit
            } else if (coin.positionPercent >= 80) {
                coin.recommendation = "SELL"; // blízko maxima -> doporučeno prodat
            } else {
                coin.recommendation = "HOLD"; // uprostřed -> držet
            }
        } else {
            coin.recommendation = "HOLD";
        }
    });

    return result;
}

// Vykreslení karet s kryptoměnami a vizuálními range-bary
function renderCryptoCards(coinData) {
    cryptoCardsContainer.innerHTML = "";

    coins.forEach(coin => {
        const data = coinData[coin.symbol];
        if (!data) return;

        const card = document.createElement("div");
        card.className = "card crypto-card";
        card.id = `card-${coin.symbol}`;

        // Formátování zobrazení cen (malé mince potřebují více desetinných míst)
        const formatPrice = (p) => {
            if (p === 0 || p === null) return "N/A";
            if (p >= 1000) return p.toLocaleString("cs-CZ", { minimumFractionDigits: 0, maximumFractionDigits: 0 });
            if (p >= 1) return p.toLocaleString("cs-CZ", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
            return p.toLocaleString("cs-CZ", { minimumFractionDigits: 4, maximumFractionDigits: 8 });
        };

        const priceText = formatPrice(data.currentPrice);
        const minPriceText = formatPrice(data.minPrice);
        const maxPriceText = formatPrice(data.maxPrice);

        // Změna ceny šipka a třída
        const isUp = data.changePercent >= 0;
        const changeClass = isUp ? "up" : "down";
        const changeIcon = isUp ? "trending-up" : "trending-down";
        const changeSign = isUp ? "+" : "";
        const changeText = `${changeSign}${data.changePercent.toFixed(2)} %`;

        // Odznáček doporučení
        let badgeClass = "badge-hold";
        let badgeText = "Držet (Hold)";
        if (data.recommendation === "BUY") {
            badgeClass = "badge-buy";
            badgeText = "Koupit (Buy)";
        } else if (data.recommendation === "SELL") {
            badgeClass = "badge-sell";
            badgeText = "Prodat (Sell)";
        }

        // Pokud je coin vyhodnocen jako nejlepší pro těžbu, můžeme mu dát speciální štítek
        // Ten určíme v renderingu doporučení níže, ale zde připravíme základní UI
        
        card.innerHTML = `
            <div>
                <div class="crypto-card-header">
                    <div class="crypto-title">
                        <div class="crypto-logo">
                            <i data-lucide="${data.icon || 'gem'}"></i>
                        </div>
                        <div class="crypto-name">
                            <h3>${data.name}</h3>
                            <span class="crypto-symbol">${data.symbol}</span>
                        </div>
                    </div>
                    <span class="crypto-badge ${badgeClass}">${badgeText}</span>
                </div>

                <div class="crypto-price-block">
                    <div class="crypto-price">
                        <span class="price-val">${priceText}</span>
                        <span class="price-unit">USD</span>
                    </div>
                    <span class="price-change ${changeClass}">
                        <i data-lucide="${changeIcon}" style="width: 14px; height: 14px;"></i>
                        <span>${changeText}</span>
                    </span>
                </div>
            </div>

            <!-- Vizuální Min-Max Bar -->
            <div class="range-container">
                <div class="range-label-row">
                    <span>Minimum</span>
                    <span>Aktuální</span>
                    <span>Maximum</span>
                </div>
                <div class="range-track">
                    <div class="range-fill" style="width: 100%;"></div>
                    <div class="range-pointer" style="left: ${data.positionPercent}%;"></div>
                </div>
                <div style="height: 6px;"></div>
                <div class="range-stats">
                    <span><strong>${minPriceText}</strong></span>
                    <span><strong>${maxPriceText}</strong></span>
                </div>
            </div>
        `;

        cryptoCardsContainer.appendChild(card);
    });

    if (coins.length === 0) {
        cryptoCardsContainer.innerHTML = `
            <div class="loading-state">
                <i data-lucide="alert-circle"></i>
                <p>Nebyly nalezeny žádné sledované kryptoměny. Přidejte je v nastavení.</p>
            </div>
        `;
    }
}

// Výpočet a zobrazení doporučení v horní sekci
function renderRecommendations(coinData) {
    const list = Object.values(coinData).filter(c => c.allPrices.length > 0);

    if (list.length === 0) {
        document.getElementById("rec-mine-coin").innerText = "---";
        document.getElementById("rec-mine-reason").innerText = "Chybí data v databázi.";
        document.getElementById("rec-buy-coin").innerText = "---";
        document.getElementById("rec-buy-reason").innerText = "Chybí data v databázi.";
        document.getElementById("rec-sell-coin").innerText = "---";
        document.getElementById("rec-sell-reason").innerText = "Chybí data v databázi.";
        return;
    }

    // 1. Doporučení k TĚŽBĚ: co se vyplatí těžit (nejvíce v propadu vůči svému min/max, tj. nejnižší positionPercent)
    // Těžba v propadu: čím menší positionPercent, tím víc je "ve slevě" a vyplatí se ji vytěžit a čekat na růst
    const sortedForMining = [...list].sort((a, b) => a.positionPercent - b.positionPercent);
    const bestToMine = sortedForMining[0];

    if (bestToMine) {
        document.getElementById("rec-mine-coin").innerText = `${bestToMine.name} (${bestToMine.symbol})`;
        document.getElementById("rec-mine-reason").innerText = `Nachází se na ${bestToMine.positionPercent.toFixed(0)} % svého cenového rozpětí. Velmi výhodné k těžbě.`;
        
        // Přidáme speciální styl na kartu
        const mineCard = document.getElementById(`card-${bestToMine.symbol}`);
        if (mineCard) {
            const badge = mineCard.querySelector(".crypto-badge");
            badge.className = "crypto-badge badge-mine";
            badge.innerText = "⚡ TĚŽIT NÝNÍ";
        }
    }

    // 2. Doporučení k NÁKUPU: co je nejblíže minimu a má status BUY (positionPercent <= 25)
    const buyCoins = list.filter(c => c.positionPercent <= 30);
    if (buyCoins.length > 0) {
        // Vybereme tu, která je nejblíže svému absolutnímu minimu
        const bestToBuy = buyCoins.sort((a, b) => a.positionPercent - b.positionPercent)[0];
        document.getElementById("rec-buy-coin").innerText = `${bestToBuy.name} (${bestToBuy.symbol})`;
        document.getElementById("rec-buy-reason").innerText = `Cena je blízko historického minima (${bestToBuy.positionPercent.toFixed(0)} % rozpětí). Skvělý čas na nákup!`;
    } else {
        // Pokud není nic přímo v nákupní zóně, ukážeme nejnižší dostupnou minci
        const lowestCoin = sortedForMining[0];
        document.getElementById("rec-buy-coin").innerText = `${lowestCoin.name} (${lowestCoin.symbol})`;
        document.getElementById("rec-buy-reason").innerText = `Žádná mince není v hlubokém propadu, ale ${lowestCoin.symbol} je aktuálně nejlevnější vůči svému maximu.`;
    }

    // 3. Doporučení k PRODEJI: co je nejblíže maximu (nejvyšší positionPercent)
    const sortedForSelling = [...list].sort((a, b) => b.positionPercent - a.positionPercent);
    const bestToSell = sortedForSelling[0];

    if (bestToSell && bestToSell.positionPercent >= 70) {
        document.getElementById("rec-sell-coin").innerText = `${bestToSell.name} (${bestToSell.symbol})`;
        document.getElementById("rec-sell-reason").innerText = `Cena je na ${bestToSell.positionPercent.toFixed(0)} % svého maxima. Vhodná doba pro realizaci zisku.`;
    } else if (bestToSell) {
        document.getElementById("rec-sell-coin").innerText = "Držet (Hold)";
        document.getElementById("rec-sell-reason").innerText = `Žádná kryptoměna se momentálně nenachází blízko svého historického maxima (nejvýše je ${bestToSell.symbol} na ${bestToSell.positionPercent.toFixed(0)} %).`;
    }
}

// Vykreslení tabulky historie
function renderHistoryTable() {
    historyTableBody.innerHTML = "";

    // Seřadíme historii od nejnovější
    const sortedHistory = [...priceHistory].sort((a, b) => b.timestamp - a.timestamp);

    if (sortedHistory.length === 0) {
        historyTableBody.innerHTML = `
            <tr>
                <td colspan="4" class="text-center text-muted">Žádné záznamy nebyly nalezeny.</td>
            </tr>
        `;
        return;
    }

    // Ukážeme maximálně 25 posledních záznamů
    const limit = 25;
    const itemsToShow = sortedHistory.slice(0, limit);

    itemsToShow.forEach(item => {
        const tr = document.createElement("tr");
        tr.id = `history-row-${item.id || item.timestamp}`;

        const dateStr = new Date(item.timestamp).toLocaleString("cs-CZ");
        const coinName = coins.find(c => c.symbol === item.crypto)?.name || item.crypto;

        tr.innerHTML = `
            <td>
                <strong>${item.crypto}</strong>
                <span class="text-muted" style="font-size: 0.8rem; margin-left: 0.5rem;">${coinName}</span>
            </td>
            <td><strong>$${item.price.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 8 })}</strong></td>
            <td class="text-muted">${dateStr}</td>
            <td>
                <button class="btn-delete" onclick="deletePrice('${item.id || ''}', ${item.timestamp})" title="Smazat záznam">
                    <i data-lucide="trash-2" style="width: 16px; height: 16px;"></i>
                </button>
            </td>
        `;

        historyTableBody.appendChild(tr);
    });
}

// Smazání záznamu ceny
window.deletePrice = function(firebaseId, timestamp) {
    if (!confirm("Opravdu chcete smazat tento cenový záznam?")) return;

    if (isFirebase && firebaseId && db) {
        db.collection("prices").doc(firebaseId).delete()
            .then(() => {
                console.log("Záznam smazán z Firebase");
            })
            .catch(err => {
                console.error("Chyba při mazání z Firebase:", err);
                alert("Nepodařilo se smazat záznam z databáze.");
            });
    } else {
        // Lokální režim
        priceHistory = priceHistory.filter(item => item.timestamp !== timestamp);
        localStorage.setItem("skylife_history", JSON.stringify(priceHistory));
        updateDashboard();
    }
};

// Aktualizace selectu ve formuláři
function updateCryptoSelectOptions() {
    selectCrypto.innerHTML = '<option value="" disabled selected>Vyberte kryptoměnu</option>';
    coins.forEach(coin => {
        const opt = document.createElement("option");
        opt.value = coin.symbol;
        opt.innerText = `${coin.name} (${coin.symbol})`;
        selectCrypto.appendChild(opt);
    });
}

// Vykreslení seznamu kryptoměn v admin sekci
function renderSettingsCoinList() {
    settingsCoinList.innerHTML = "";
    coins.forEach(coin => {
        const item = document.createElement("div");
        item.className = "coin-item";
        item.innerHTML = `
            <div class="coin-item-info">
                <i data-lucide="${coin.icon || 'gem'}"></i>
                <strong>${coin.symbol}</strong> - <span>${coin.name}</span>
            </div>
            <button class="btn-delete text-danger" onclick="removeCoin('${coin.symbol}')" title="Odebrat minci">
                <i data-lucide="trash-2" style="width: 16px; height: 16px;"></i>
            </button>
        `;
        settingsCoinList.appendChild(item);
    });
}

// Odebrání mince ze sledování
window.removeCoin = function(symbol) {
    if (coins.length <= 1) {
        alert("Musíte sledovat alespoň jednu kryptoměnu.");
        return;
    }
    if (!confirm(`Opravdu chcete odebrat ${symbol} ze sledování? Dojde ke skrytí v přehledech.`)) return;

    coins = coins.filter(c => c.symbol !== symbol);
    localStorage.setItem("skylife_coins", JSON.stringify(coins));
    
    // Vyčistíme starou historii pro tento coin, aby se nezobrazoval v grafech (volitelné, ale doporučené)
    // priceHistory = priceHistory.filter(item => item.crypto !== symbol);
    // if (!isFirebase) localStorage.setItem("skylife_history", JSON.stringify(priceHistory));

    initApp(); // znovunačtení
};

// Nastavení Event Listenerů
function setupEventListeners() {
    // 1. Odeslání formuláře pro uložení ceny
    formAddPrice.addEventListener("submit", (e) => {
        e.preventDefault();
        const crypto = selectCrypto.value;
        const price = Number(inputPrice.value);

        if (!crypto || isNaN(price) || price <= 0) {
            alert("Zadejte prosím platnou kryptoměnu a cenu.");
            return;
        }

        const newEntry = {
            crypto: crypto,
            price: price,
            timestamp: Date.now()
        };

        if (isFirebase && db) {
            db.collection("prices").add({
                crypto: newEntry.crypto,
                price: newEntry.price,
                timestamp: firebase.firestore.FieldValue.serverTimestamp()
            })
            .then(() => {
                inputPrice.value = "";
                showAddSuccessFeedback(crypto);
            })
            .catch(err => {
                console.error("Chyba při ukládání na Firebase:", err);
                alert("Nepodařilo se uložit data do Firebase. Pravděpodobně nemáte nastavená práva pro zápis.");
            });
        } else {
            // Lokální režim
            priceHistory.push(newEntry);
            localStorage.setItem("skylife_history", JSON.stringify(priceHistory));
            inputPrice.value = "";
            showAddSuccessFeedback(crypto);
            updateDashboard();
        }
    });

    // Vizuální zpětná vazba po úspěšném uložení
    function showAddSuccessFeedback(symbol) {
        const card = document.getElementById(`card-${symbol}`);
        if (card) {
            card.classList.add("price-added-highlight");
            setTimeout(() => {
                card.classList.remove("price-added-highlight");
            }, 1000);
        }
    }

    // 2. Modální okno Administrace
    btnAdmin.addEventListener("click", () => {
        adminModal.style.display = "block";
        lucide.createIcons();
    });

    btnCloseModal.addEventListener("click", () => {
        adminModal.style.display = "none";
    });

    window.addEventListener("click", (e) => {
        if (e.target === adminModal) {
            adminModal.style.display = "none";
        }
    });

    // 3. Uložení Firebase Konfigurace
    formFirebaseConfig.addEventListener("submit", (e) => {
        e.preventDefault();
        const apiKey = document.getElementById("fb-apiKey").value.trim();
        const projectId = document.getElementById("fb-projectId").value.trim();

        if (!apiKey || !projectId) {
            alert("Vyplňte prosím API Key a Project ID.");
            return;
        }

        const newFbConfig = {
            apiKey: apiKey,
            authDomain: `${projectId}.firebaseapp.com`,
            projectId: projectId,
            storageBucket: `${projectId}.appspot.com`
        };

        localStorage.setItem("skylife_firebase_config", JSON.stringify(newFbConfig));
        alert("Konfigurace uložena. Aplikace se nyní restartuje.");
        window.location.reload();
    });

    // Smazání Firebase konfigurace (Návrat do offline)
    btnClearFb.addEventListener("click", () => {
        if (confirm("Chcete resetovat Firebase a vrátit se do offline lokálního režimu?")) {
            localStorage.removeItem("skylife_firebase_config");
            alert("Konfigurace resetována. Restartuji aplikaci.");
            window.location.reload();
        }
    });

    // 4. Přidání nové kryptoměny k sledování
    formAddCoin.addEventListener("submit", (e) => {
        e.preventDefault();
        const symbol = document.getElementById("coin-symbol").value.trim().toUpperCase();
        const name = document.getElementById("coin-name").value.trim();
        let icon = document.getElementById("coin-icon").value.trim();

        if (!symbol || !name) return;

        // Kontrola jestli již neexistuje
        if (coins.some(c => c.symbol === symbol)) {
            alert(`Symbol ${symbol} již je sledován.`);
            return;
        }

        if (!icon) icon = "gem";

        const newCoin = { symbol, name, icon };
        coins.push(newCoin);
        localStorage.setItem("skylife_coins", JSON.stringify(coins));

        // Přidáme i jedno vzorové počáteční datum, aby se hned vykreslila karta
        const mockPrice = symbol === "KAS" ? 0.15 : (symbol === "BTC" ? 60000 : 10);
        const newEntry = {
            crypto: symbol,
            price: mockPrice,
            timestamp: Date.now()
        };

        if (isFirebase && db) {
            db.collection("prices").add({
                crypto: symbol,
                price: mockPrice,
                timestamp: firebase.firestore.FieldValue.serverTimestamp()
            });
        } else {
            priceHistory.push(newEntry);
            localStorage.setItem("skylife_history", JSON.stringify(priceHistory));
        }

        // Vyčistit form a zavřít/překreslit
        document.getElementById("coin-symbol").value = "";
        document.getElementById("coin-name").value = "";
        document.getElementById("coin-icon").value = "gem";

        alert(`Kryptoměna ${name} (${symbol}) byla úspěšně přidána.`);
        initApp();
    });
}
