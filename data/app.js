// ==========================================
// BOARD BUDDY APP
// ==========================================

const source = new EventSource("/events");

let lastNotification = 0;
let currentState = "safe";
let lastEventTime = Date.now();

// ==========================================
// NOTIFICATION PERMISSION
// ==========================================

async function requestNotificationPermission() {

    if (!("Notification" in window)) {
        console.log("Notifications not supported");
        return;
    }

    if (Notification.permission === "default") {
        await Notification.requestPermission();
    }
}

// ==========================================
// NOTIFY
// ==========================================

function notify(title, body) {

    if (!("Notification" in window))
        return;

    if (Notification.permission !== "granted")
        return;

    new Notification(title, {
        body,
        icon: "/img/icon.png",
        badge: "/img/icon.png",
        requireInteraction: true
    });
}

// ==========================================
// COOLDOWN
// ==========================================

function canNotify() {

    const now = Date.now();

    if (now - lastNotification < 30000)
        return false;

    lastNotification = now;

    return true;
}

// ==========================================
// VIBRATION
// ==========================================

function vibrateSafe() {

    if (!navigator.vibrate)
        return;

    navigator.vibrate([100]);
}

function vibrateWarning() {

    if (!navigator.vibrate)
        return;

    navigator.vibrate([
        500,
        200,
        500
    ]);
}

function vibrateCritical() {

    if (!navigator.vibrate)
        return;

    navigator.vibrate([
        1000,
        500,
        1000,
        500,
        1000
    ]);
}

// ==========================================
// UI REFERENCES
// ==========================================

const rssiValue =
document.getElementById("rssi");

const trendValue =
document.getElementById("trend");

const stateValue =
document.getElementById("state");

const peopleValue =
document.getElementById("presenceCount");

const distanceValue =
document.getElementById("presenceDistance");

// ==========================================
// UPDATE UI
// ==========================================

function updateUI(data) {

    if (rssiValue)
        rssiValue.textContent = data.rssi;

    if (trendValue)
        trendValue.textContent = data.trend;

    if (stateValue)
        stateValue.textContent = data.state;

    if (peopleValue)
        peopleValue.textContent =
        data.presenceCount;

    if (distanceValue)
        distanceValue.textContent =
        data.presenceDistance + "m";
}

// ==========================================
// EVENT HANDLER
// ==========================================

source.addEventListener("state", (event) => {

    lastEventTime = Date.now();

    const data = JSON.parse(event.data);

    updateUI(data);

    if (data.state === currentState)
        return;

    currentState = data.state;

    switch (data.state) {

        case "safe":

            break;

        case "walking_away":

            vibrateSafe();

            if (canNotify()) {

                notify(
                    "BoardBuddy",
                    "You are moving away from your board."
                );
            }

            break;

        case "warning":

            vibrateWarning();

            if (canNotify()) {

                notify(
                    "BoardBuddy Warning",
                    "Your board may have been left behind."
                );
            }

            break;

        case "abandoned":

            vibrateCritical();

            if (canNotify()) {

                notify(
                    "BoardBuddy Alert",
                    "Your board appears abandoned."
                );
            }

            break;

        case "security_alert":

            vibrateCritical();

            if (canNotify()) {

                notify(
                    "BoardBuddy SECURITY",
                    "Person detected near abandoned board."
                );
            }

            break;

        case "lost":

            vibrateCritical();

            if (canNotify()) {

                notify(
                    "BoardBuddy LOST",
                    "Connection to board lost."
                );
            }

            break;
    }

});

// ==========================================
// WATCHDOG
// ==========================================

setInterval(() => {

    const elapsed =
    Date.now() - lastEventTime;

    if (elapsed > 5000) {

        if (currentState !== "lost") {

            currentState = "lost";

            vibrateCritical();

            notify(
                "BoardBuddy",
                "Board stopped responding."
            );
        }

    }

}, 1000);

// ==========================================
// STARTUP
// ==========================================

requestNotificationPermission();

console.log("BoardBuddy App Started");
