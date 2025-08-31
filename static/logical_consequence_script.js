document.addEventListener("DOMContentLoaded", function () {
    const formulaCountInput = document.getElementById("formula-count");
    const generateButton = document.getElementById("generate-formulas");
    const formulasContainer = document.getElementById("formulas-container");
    const calculateButton = document.getElementById("calculate-btn");
    const outputResult = document.getElementById("output-result");

    generateButton.addEventListener("click", function () {
        const count = parseInt(formulaCountInput.value);
        if (isNaN(count) || count < 1) {
            alert("Please enter a valid number of formulas.");
            return;
        }

        formulasContainer.innerHTML = "";

        for (let i = 1; i <= count; i++) {
            const input = document.createElement("input");
            input.type = "text";
            input.className = "expression-box";
            input.placeholder = `Enter formula ${i}`;
            formulasContainer.appendChild(input);
        }

        const lastFormulaInput = document.createElement("input");
        lastFormulaInput.type = "text";
        lastFormulaInput.className = "expression-box";
        lastFormulaInput.placeholder = "Conclusion formula (C)";
        formulasContainer.appendChild(lastFormulaInput);

        calculateButton.style.display = "block";
    });

    calculateButton.addEventListener("click", function () {
        const formulaInputs = document.querySelectorAll(".expression-box");
        const formulas = Array.from(formulaInputs).map(input => input.value.trim()).filter(f => f !== "");

        if (formulas.length < 2) {
            outputResult.innerHTML = "Please enter all formulas.";
            return;
        }

        fetch("/logical_consequence", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ formulas: formulas })
        })
        .then(response => {
            if (!response.ok) {
                throw new Error(`HTTP error! Status: ${response.status}`);
            }
            return response.json();
        })
        .then(data => {
            if (data.error) {
                outputResult.innerHTML = `<span style='color: red;'>Error: ${data.error}</span>`;
            } else {
                let html = `
                    <p><strong>Compound Formula:</strong> ${data.compound_formula}</p>
                    <p><strong>Is Tautology:</strong> ${data.is_tautology}</p>
                `;

                if (data.truth_table) {
                    html += "<h3>Truth Table</h3><table border='1' cellpadding='5'><tr>";
                    data.truth_table.header.forEach(h => html += `<th>${h}</th>`);
                    html += "</tr>";
                    data.truth_table.rows.forEach(row => {
                        html += "<tr>";
                        row.forEach(val => html += `<td>${val}</td>`);
                        html += "</tr>";
                    });
                    html += "</table>";
                }

                outputResult.innerHTML = html;
            }
        })
        .catch(error => {
            outputResult.innerHTML = `<span style='color: red;'>Error processing request.</span>`;
            console.error("Fetch error:", error);
        });
    });
});
