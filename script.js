document.addEventListener('DOMContentLoaded', () => {
    // Inputs
    const capitalInput = document.getElementById('capital');
    const precioCompraInput = document.getElementById('precio-compra');
    const precioVentaInput = document.getElementById('precio-venta');
    const makerCompraInput = document.getElementById('comision-maker-compra');
    const makerVentaInput = document.getElementById('comision-maker-venta');
    const extraUsdInput = document.getElementById('comision-extra-usd');

    // Settings
    const userTierInput = document.getElementById('user-tier');
    const baseFeeInput = document.getElementById('base-fee');
    const currUsdtRadio = document.getElementById('curr-usdt');
    const currVesRadio = document.getElementById('curr-ves');
    const capitalLabel = document.getElementById('capital-label');
    const capitalIcon = document.getElementById('capital-icon');

    // Outputs
    const spreadKDisplay = document.getElementById('spread-k');
    const profitPctInput = document.getElementById('profit-pct'); // Now an Input
    const profitUsdDisplay = document.getElementById('profit-usd');
    const cryptoBoughtDisplay = document.getElementById('crypto-bought');
    const cryptoSoldDisplay = document.getElementById('crypto-sold');
    const vesPaidDisplay = document.getElementById('ves-paid');
    const vesReceivedDisplay = document.getElementById('ves-received');

    // Output Labels (to update currency symbols)
    const profitUsdLabel = profitUsdDisplay.previousElementSibling;

    const inputs = [
        capitalInput,
        precioCompraInput,
        precioVentaInput,
        makerCompraInput,
        makerVentaInput,
        extraUsdInput,
        baseFeeInput,
        userTierInput,
        currUsdtRadio,
        currVesRadio
    ];

    let isCalculating = false; // Flag to prevent recursion

    inputs.forEach(input => {
        // use 'input' for real-time updates, 'change' for select
        input.addEventListener('input', (e) => {
            if (!isCalculating) calculate('forward');
        });
        if (input.tagName === 'SELECT' || input.type === 'radio') {
            input.addEventListener('change', (e) => {
                if (!isCalculating) {
                    if (e.target.name === 'cap-currency') updateCurrencyUI();
                    if (e.target === userTierInput || e.target === baseFeeInput) updateFees();
                    calculate('forward');
                }
            });
        }
    });

    // Listen for Profit % changes
    profitPctInput.addEventListener('input', () => {
        if (!isCalculating) calculate('reverse');
    });

    // Discount Tiers
    const discounts = {
        regular: 0,
        bronze: 0.20,
        silver: 0.30,
        gold: 0.50
    };

    function updateCurrencyUI() {
        const isVes = currVesRadio.checked;
        const container = document.querySelector('.main-container'); // Apply globally
        const grid = document.getElementById('operations-grid');
        const buyBadge = document.getElementById('buy-step-badge');
        const sellBadge = document.getElementById('sell-step-badge');

        // Remove old classes from grid (legacy cleanup) if they exist
        grid.classList.remove('mode-usdt', 'mode-ves');

        if (isVes) {
            // VES MODE: Buy -> Sell
            capitalLabel.textContent = 'Capital Inicial (VES)';
            capitalIcon.textContent = 'Bs';
            profitUsdLabel.textContent = 'Profit Total (VES)';

            container.classList.remove('mode-usdt');
            container.classList.add('mode-ves');
            // Grid needs these for order flex, but we can do .mode-ves .operations-grid in CSS
            // For now, let's keep adding them to grid via the parent selector in CSS or add back if needed.
            // BETTER: CSS selector .mode-ves .operations-grid handles it.

            buyBadge.textContent = 'Paso 1';
            sellBadge.textContent = 'Paso 2';
        } else {
            // USDT MODE: Sell -> Buy
            capitalLabel.textContent = 'Capital Inicial ($)';
            capitalIcon.textContent = '$';
            profitUsdLabel.textContent = 'Profit Total ($)';

            container.classList.remove('mode-ves');
            container.classList.add('mode-usdt');

            sellBadge.textContent = 'Paso 1';
            buyBadge.textContent = 'Paso 2';
        }
    }

    function updateFees() {
        const baseFee = parseFloat(baseFeeInput.value) || 0;
        const tier = userTierInput.value;
        const discount = discounts[tier] || 0;

        const effectiveFee = baseFee * (1 - discount);

        makerCompraInput.value = parseFloat(effectiveFee.toFixed(3));
        makerVentaInput.value = parseFloat(effectiveFee.toFixed(3));
    }

    function calculate(direction = 'forward') {
        isCalculating = true; // Lock

        const capital = parseFloat(capitalInput.value) || 0;
        const makerCompraPct = parseFloat(makerCompraInput.value) || 0;
        const makerVentaPct = parseFloat(makerVentaInput.value) || 0;
        const extraUsd = parseFloat(extraUsdInput.value) || 0;
        const isVesCapital = currVesRadio.checked;

        // ---- REVERSE CALCULATION LOGIC ----
        if (direction === 'reverse') {
            const targetProfitPct = parseFloat(profitPctInput.value) || 0;

            if (isVesCapital) {
                // Mode: Buy (Prioritized) -> Sell (Derived)
                const precioCompra = parseFloat(precioCompraInput.value) || 0;

                if (precioCompra > 0) {
                    const inputVes1 = capital;
                    const grossUsdtBought = inputVes1 / precioCompra;
                    const netUsdtBought = grossUsdtBought * (1 - (makerCompraPct / 100));

                    const targetProfitVes = inputVes1 * (targetProfitPct / 100);
                    // Equation: PriceVenta = (TargetProfit + InputVes1) / (SellableUsdt - ExtraUsd)

                    const sellableUsdt = netUsdtBought / (1 + (makerVentaPct / 100));
                    // Note: extraUsd is subtracted from the *proceeds* in the forward calc?
                    // Forward: netProfitVes = (sellableUsdt * precioVenta) - inputVes1 - (extraUsd * precioVenta)
                    // netProfitVes = precioVenta * (sellableUsdt - extraUsd) - inputVes1
                    // netProfitVes + inputVes1 = precioVenta * (sellableUsdt - extraUsd)
                    // precioVenta = (netProfitVes + inputVes1) / (sellableUsdt - extraUsd)

                    const denominator = sellableUsdt - extraUsd;

                    if (denominator > 0) {
                        const requiredSellPrice = (targetProfitVes + inputVes1) / denominator;
                        precioVentaInput.value = requiredSellPrice.toFixed(2);
                    }
                }
            } else {
                // Mode: Sell (Prioritized) -> Buy (Derived)
                const precioVenta = parseFloat(precioVentaInput.value) || 0;

                if (precioVenta > 0) {
                    const inputUsdt1 = capital;
                    const sellableUsdt = inputUsdt1 / (1 + (makerVentaPct / 100));
                    const outputVes1 = sellableUsdt * precioVenta;

                    const targetProfitUsdt = inputUsdt1 * (targetProfitPct / 100);
                    const targetNetUsdt = inputUsdt1 + targetProfitUsdt + extraUsd;

                    // NetUsdtBought = GrossUsdt * (1 - BuyFee).
                    // We need NetUsdtBought == targetNetUsdt.
                    // GrossUsdt = targetNetUsdt / (1 - BuyFee).
                    // GrossUsdt = outputVes1 / PriceCompra
                    // PriceCompra = outputVes1 / GrossUsdt

                    const requiredGrossUsdt = targetNetUsdt / (1 - (makerCompraPct / 100));

                    if (requiredGrossUsdt > 0) {
                        const requiredBuyPrice = outputVes1 / requiredGrossUsdt;
                        precioCompraInput.value = requiredBuyPrice.toFixed(2);
                    }
                }
            }
        }

        // ---- FORWARD (NORMAL) CALCULATION ----
        const precioCompra = parseFloat(precioCompraInput.value) || 0;
        const precioVenta = parseFloat(precioVentaInput.value) || 0;

        let spreadK = precioVenta - precioCompra;

        if (spreadK === -precioCompra || spreadK === precioVenta) {
            spreadK = 0;
        }

        if (isVesCapital) {
            // MODE: Capital(VES) -> Compra(Paso 1) -> Venta(Paso 2)
            const inputVes1 = capital;
            let netUsdtBought = 0;

            if (precioCompra > 0) {
                const grossUsdtBought = inputVes1 / precioCompra;
                netUsdtBought = grossUsdtBought * (1 - (makerCompraPct / 100));

                vesPaidDisplay.textContent = 'Bs. ' + formatNumber(inputVes1, 2);
                cryptoBoughtDisplay.textContent = formatNumber(netUsdtBought, 4);
            } else {
                vesPaidDisplay.textContent = 'ESP. PRECIO';
                cryptoBoughtDisplay.textContent = '---';
            }

            let outputVes2 = 0;

            if (netUsdtBought > 0 && precioVenta > 0) {
                const usdtAvailableToSell = netUsdtBought;
                const sellableUsdt = usdtAvailableToSell / (1 + (makerVentaPct / 100));
                outputVes2 = sellableUsdt * precioVenta;

                cryptoSoldDisplay.textContent = formatNumber(sellableUsdt, 4);
                vesReceivedDisplay.textContent = 'Bs. ' + formatNumber(outputVes2, 2);
            } else {
                cryptoSoldDisplay.textContent = '---';
                vesReceivedDisplay.textContent = '---';
            }

            if (outputVes2 > 0) {
                const grossProfitVes = outputVes2 - inputVes1;
                const extraCostsVes = extraUsd * precioVenta;
                const netProfitVes = grossProfitVes - extraCostsVes;
                const profitPercent = (netProfitVes / inputVes1) * 100;

                if (direction === 'forward') {
                    profitPctInput.value = profitPercent.toFixed(2);
                }
                profitUsdDisplay.textContent = 'Bs. ' + formatNumber(netProfitVes, 2);
            } else {
                profitUsdDisplay.textContent = '---';
                if (direction === 'forward') profitPctInput.value = '0.00';
            }

        } else {
            // MODE: Capital(USDT) -> Venta(Paso 1) -> Compra(Paso 2)
            const inputUsdt1 = capital;
            let outputVes1 = 0;
            let sellableUsdt = 0;

            if (precioVenta > 0) {
                sellableUsdt = inputUsdt1 / (1 + (makerVentaPct / 100));
                outputVes1 = sellableUsdt * precioVenta;

                cryptoSoldDisplay.textContent = formatNumber(sellableUsdt, 4);
                vesReceivedDisplay.textContent = 'Bs. ' + formatNumber(outputVes1, 2);
            } else {
                cryptoSoldDisplay.textContent = '---';
                vesReceivedDisplay.textContent = 'ESP. PRECIO';
            }

            let netUsdtBought = 0;

            if (outputVes1 > 0 && precioCompra > 0) {
                const inputVes2 = outputVes1;
                const grossUsdtBought = inputVes2 / precioCompra;
                netUsdtBought = grossUsdtBought * (1 - (makerCompraPct / 100));

                vesPaidDisplay.textContent = 'Bs. ' + formatNumber(inputVes2, 2);
                cryptoBoughtDisplay.textContent = formatNumber(netUsdtBought, 4);
            } else {
                vesPaidDisplay.textContent = '---';
                cryptoBoughtDisplay.textContent = '---';
            }

            if (netUsdtBought > 0) {
                const grossProfitUsdt = netUsdtBought - inputUsdt1;
                const netProfitUsdt = grossProfitUsdt - extraUsd;
                const profitPercent = (netProfitUsdt / inputUsdt1) * 100;

                if (direction === 'forward') {
                    profitPctInput.value = profitPercent.toFixed(2);
                }
                profitUsdDisplay.textContent = '$' + formatNumber(netProfitUsdt, 2);
            } else {
                profitUsdDisplay.textContent = '---';
                if (direction === 'forward') profitPctInput.value = '0.00';
            }
        }

        spreadKDisplay.textContent = formatNumber(spreadK, 2);
        updateColor(spreadKDisplay, spreadK);
        updateColor(profitUsdDisplay, parseFloat(profitPctInput.value));

        isCalculating = false; // Unlock
    }

    function formatNumber(num, decimals) {
        return num.toLocaleString('es-VE', {
            minimumFractionDigits: decimals,
            maximumFractionDigits: decimals
        });
    }

    function updateColor(element, value) {
        if (value > 0) {
            element.style.color = '#10b981'; // Green for Profit
        } else if (value < 0) {
            element.style.color = '#ef4444'; // Red for Loss
        } else {
            element.style.color = 'var(--text-secondary)'; // Neutral
        }
    }

    // Copy to Clipboard
    window.copyText = function (elementId) {
        const el = document.getElementById(elementId);
        if (el) {
            const text = el.innerText || el.value;
            navigator.clipboard.writeText(text).then(() => {
                // Visual feedback
                const btn = document.querySelector(`button[data-copy="${elementId}"]`);
                if (btn) {
                    const original = btn.innerHTML;
                    btn.innerHTML = "✅";
                    setTimeout(() => btn.innerHTML = original, 1500);
                }
            });
        }
    };

    function resetOutputs() {
        spreadKDisplay.textContent = '0,00';
        profitPctInput.value = '0.00'; // Input
        profitUsdDisplay.textContent = '$0,00';
        cryptoBoughtDisplay.textContent = '0.00';
        cryptoSoldDisplay.textContent = '0.00';
        vesPaidDisplay.textContent = 'Bs. 0.00';
        vesReceivedDisplay.textContent = 'Bs. 0.00';
    }

    // Initialize
    updateFees();
    updateCurrencyUI();
    calculate();
});
