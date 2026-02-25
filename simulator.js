// Utility
function formatNumber(num, decimals = 2) {
    return num.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

// Toast Function
function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    // Icon
    const icon = type === 'success' ? '✅' : (type === 'error' ? '⚠️' : 'ℹ️');

    toast.innerHTML = `
        <span class="toast-icon">${icon}</span>
        <div class="toast-content">
            <div class="toast-title">${type === 'success' ? '¡Éxito!' : (type === 'error' ? 'Atención' : 'Info')}</div>
            <div class="toast-msg">${message}</div>
        </div>
    `;

    container.appendChild(toast);

    // Auto remove
    setTimeout(() => {
        toast.style.animation = 'toastFadeOut 0.3s forwards ease-in';
        setTimeout(() => {
            if (container.contains(toast)) container.removeChild(toast);
        }, 300);
    }, 4000);
}

// Reset Simulator - Trigger Modal
window.resetSimulator = function () {
    const modal = document.getElementById('confirmation-modal');
    if (modal) {
        modal.style.display = 'flex';
    }
};

window.closeModal = function () {
    const modal = document.getElementById('confirmation-modal');
    if (modal) {
        modal.style.display = 'none';
    }
};

window.confirmReset = function () {
    const currentVolInput = document.getElementById("sim-current-vol");
    const currentOrdersInput = document.getElementById("sim-current-orders");

    if (currentVolInput) currentVolInput.value = 0;
    if (currentOrdersInput) currentOrdersInput.value = 0;

    if (window.saveData) window.saveData();
    if (window.calculate) window.calculate();

    closeModal();
    showToast("Progreso reiniciado correctamente.", "info");
};

// Global Register Cycle Function
window.registerCycle = function () {
    const capitalInput = document.getElementById("sim-capital");
    const currentVolInput = document.getElementById("sim-current-vol");
    const currentOrdersInput = document.getElementById("sim-current-orders");
    const targetVolInput = document.getElementById("sim-target-vol");
    const targetOrdersInput = document.getElementById("sim-target-orders");

    if (!capitalInput || !currentVolInput || !currentOrdersInput) {
        showToast("Error: No se encuentran los elementos de entrada.", 'error');
        return;
    }

    const capital = parseFloat(capitalInput.value) || 0;
    let currentVol = parseFloat(currentVolInput.value) || 0;
    let currentOrders = parseFloat(currentOrdersInput.value) || 0;
    const targetVol = parseFloat(targetVolInput.value) || 0;
    const targetOrders = parseFloat(targetOrdersInput.value) || 0;

    // Check if Goal is already met
    if (currentVol >= targetVol && currentOrders >= targetOrders) {
        showToast("🏆 ¡Misión Cumplida! Ya has alcanzado tus metas.\nReinicia el progreso para comenzar otra vez.", "success");
        if (typeof confetti === 'function') {
            confetti({
                particleCount: 50,
                spread: 60,
                origin: { y: 0.7 },
                colors: ['#2ecc71', '#f1c40f']
            });
        }
        return;
    }

    if (capital > 0) {
        // Increment logic
        const addedVol = capital * 2;
        currentVol += addedVol;
        currentOrders += 2;

        // Update Inputs
        currentVolInput.value = currentVol;
        currentOrdersInput.value = currentOrders;

        // Save & Calculate
        if (window.saveData) window.saveData();
        if (window.calculate) window.calculate();

        // Confetti Effect (Only if goal reached NOW)
        const goalReachedNow = (currentVol >= targetVol && currentOrders >= targetOrders);

        if (typeof confetti === 'function') {
            confetti({
                particleCount: goalReachedNow ? 200 : 100,
                spread: goalReachedNow ? 100 : 70,
                origin: { y: 0.6 },
                colors: ['#2ecc71', '#f1c40f', '#e67e22']
            });
        }

        // Toast Feedback
        if (goalReachedNow) {
            showToast(`🎉 ¡FELICIDADES! HAS COMPLETADO LA MISIÓN.\n\nVolumen Total: ${formatNumber(currentVol)}\nÓrdenes: ${currentOrders}`, 'success');
        } else if (currentVol > (targetVol + addedVol)) {
            showToast(`✅ Órdenes Registradas.\n\n+2 Órdenes sumadas.\n(El volumen ya estaba completado)`, 'success');
        } else {
            showToast(`Se han sumado:\n+${formatNumber(addedVol)} USDT de volumen\n+2 Órdenes`, 'success');
        }

    } else {
        showToast("Por favor ingresa un Capital de Trabajo válido.", 'error');
    }
};

document.addEventListener('DOMContentLoaded', () => {
    // Inputs
    const capitalInput = document.getElementById("sim-capital");
    const targetVolInput = document.getElementById("sim-target-vol");
    const currentVolInput = document.getElementById("sim-current-vol");
    const targetOrdersInput = document.getElementById("sim-target-orders");
    const currentOrdersInput = document.getElementById("sim-current-orders");
    const daysInput = document.getElementById("sim-days-remaining");
    const btnRegister = document.getElementById("btn-register-cycle");

    // Outputs
    const progVolText = document.getElementById("prog-vol-text");
    const progVolBar = document.getElementById("prog-vol-bar");
    const progOrdText = document.getElementById("prog-ord-text");
    const progOrdBar = document.getElementById("prog-ord-bar");

    const cyclesDisplay = document.getElementById("sim-cycles-needed");
    const dailyVolDisplay = document.getElementById("strat-daily-vol");
    const dailyCyclesDisplay = document.getElementById("strat-daily-cycles");
    const missionStatusText = document.getElementById("mission-status-text");

    // Bind Button (Redundant safety)
    if (btnRegister) {
        btnRegister.onclick = window.registerCycle;
    }

    // Bind Inputs
    const inputs = [capitalInput, targetVolInput, currentVolInput, targetOrdersInput, currentOrdersInput, daysInput];
    inputs.forEach(input => {
        if (input) {
            input.addEventListener('input', () => {
                calculate();
                saveData();
            });
        }
    });

    // Save/Load Logic
    window.saveData = function () {
        const data = {
            capital: capitalInput.value,
            targetVol: targetVolInput.value,
            currentVol: currentVolInput.value,
            targetOrders: targetOrdersInput.value,
            currentOrders: currentOrdersInput.value,
            days: daysInput.value
        };
        localStorage.setItem('merchantSimData', JSON.stringify(data));
    };

    function loadData() {
        const saved = localStorage.getItem('merchantSimData');
        if (saved) {
            const data = JSON.parse(saved);
            if (data.capital) capitalInput.value = data.capital;
            if (data.targetVol) targetVolInput.value = data.targetVol;
            if (data.currentVol) currentVolInput.value = data.currentVol;
            if (data.targetOrders) targetOrdersInput.value = data.targetOrders;
            if (data.currentOrders) currentOrdersInput.value = data.currentOrders;
            if (data.days) daysInput.value = data.days;
        }
    }

    // Calculate Logic
    window.calculate = function () {
        if (!capitalInput) return;

        const capital = parseFloat(capitalInput.value) || 0;
        const targetVol = parseFloat(targetVolInput.value) || 1;
        const currentVol = parseFloat(currentVolInput.value) || 0;
        const targetOrders = parseFloat(targetOrdersInput.value) || 1;
        const currentOrders = parseFloat(currentOrdersInput.value) || 0;
        const days = parseFloat(daysInput.value) || 1;

        // Progress
        const volPct = Math.min(100, Math.max(0, (currentVol / targetVol) * 100));
        const ordPct = Math.min(100, Math.max(0, (currentOrders / targetOrders) * 100));

        if (progVolText) progVolText.textContent = volPct.toFixed(1) + '%';
        if (progVolBar) progVolBar.style.width = volPct + '%';
        if (progOrdText) progOrdText.textContent = ordPct.toFixed(1) + '%';
        if (progOrdBar) progOrdBar.style.width = ordPct + '%';

        // Calculations
        let missingVol = targetVol - currentVol;
        if (missingVol < 0) missingVol = 0;

        let cycles = 0;
        let volPerCycle = 0;
        if (capital > 0) {
            volPerCycle = capital * 2;
            cycles = Math.ceil(missingVol / volPerCycle);
        }
        if (cyclesDisplay) cyclesDisplay.textContent = cycles;

        // REMAINING (Formerly Daily)
        // Now showing TOTAL remaining to provide direct feedback
        if (missingVol > 0) {
            // Volume
            if (dailyVolDisplay) dailyVolDisplay.innerHTML = formatNumber(missingVol, 0) + ' <small>USDT</small>';

            // Cycles Needed (To finish EVERYTHING)
            let totalCyclesNeeded = 0;
            if (volPerCycle > 0) {
                totalCyclesNeeded = Math.ceil(missingVol / volPerCycle);
            }
            if (dailyCyclesDisplay) dailyCyclesDisplay.textContent = totalCyclesNeeded;

            // Motivation Text
            if (missionStatusText) {
                if (totalCyclesNeeded > 20) {
                    missionStatusText.textContent = "🔥 ¡A darle duro! Queda camino por recorrer.";
                    missionStatusText.style.color = "#ff6b6b";
                } else if (totalCyclesNeeded > 10) {
                    missionStatusText.textContent = "⚡ Buen ritmo. Mantén el enfoque.";
                    missionStatusText.style.color = "#feca57";
                } else {
                    missionStatusText.textContent = "✅ ¡Ya casi! La meta está cerca.";
                    missionStatusText.style.color = "#1dd1a1";
                }
            }

        } else {
            // Done
            if (dailyVolDisplay) dailyVolDisplay.innerHTML = '0 <small>USDT</small>';
            if (dailyCyclesDisplay) dailyCyclesDisplay.textContent = '0';
            if (missionStatusText) {
                missionStatusText.textContent = "🏆 ¡Felicidades! Has alcanzado tu meta de volumen.";
                missionStatusText.style.color = "var(--accent-gold)";
            }
        }

        // --- DYNAMIC BUTTON UPDATE ---
        const btnRegister = document.getElementById("btn-register-cycle");
        if (btnRegister) {
            // Force reset styles first to ensure overrides work
            btnRegister.style.cssText = "";
            btnRegister.className = "btn-action-large"; // Reset class

            if (currentVol >= targetVol && currentOrders >= targetOrders) {
                // All Met
                btnRegister.innerHTML = `🏆 Misión Cumplida <span style="display: block; font-size: 0.8rem; opacity: 0.8; font-weight: 400;">¡Has logrado todas las metas!</span>`;
                btnRegister.style.cssText = "background: linear-gradient(135deg, #f1c40f 0%, #b7950b 100%) !important; opacity: 1; cursor: default; margin: 0 auto;";
            } else if (currentVol >= targetVol) {
                // Volume Met, Orders Missing
                btnRegister.innerHTML = `⚡ Registrar Ciclo (Solo Órdenes) <span style="display: block; font-size: 0.8rem; opacity: 0.8; font-weight: 400;">Volumen completado. Sumar +2 Órdenes</span>`;
                btnRegister.style.cssText = "background: linear-gradient(135deg, #3498db 0%, #2980b9 100%) !important; box-shadow: 0 4px 12px rgba(52, 152, 219, 0.3), inset 0 1px 0 rgba(255,255,255,0.2) !important; margin: 0 auto;";
            } else {
                // Standard
                btnRegister.innerHTML = `✅ Registrar Ciclo Completo <span style="display: block; font-size: 0.8rem; opacity: 0.8; font-weight: 400;">Sumar Volumen y 2 Órdenes</span>`;
                btnRegister.style.cssText = "background: linear-gradient(135deg, #2ecc71 0%, #219150 100%) !important; box-shadow: 0 4px 12px rgba(46, 204, 113, 0.3), inset 0 1px 0 rgba(255,255,255,0.2) !important; opacity: 1; cursor: pointer; margin: 0 auto;";
            }
        }
    };

    // Init
    loadData();
    calculate();
});
