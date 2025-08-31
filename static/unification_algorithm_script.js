document.addEventListener("DOMContentLoaded", function () {
    const formulaCountInput = document.getElementById("formula-count");
    const generateButton = document.getElementById("generate-formulas");
    const formulasContainer = document.getElementById("formulas-container");
    const calculateButton = document.getElementById("calculate-btn");
    const outputResult = document.getElementById("output-result");

    // Create Expand button dynamically
    const expandButton = document.createElement("button");
    expandButton.id = "expand-btn";
    expandButton.textContent = "Expand";
    expandButton.classList.add("hidden");
    expandButton.style.marginTop = "10px";
    expandButton.style.background = "#b0976d";
    expandButton.style.border = "none";
    expandButton.style.color = "white";
    expandButton.style.padding = "10px 15px";
    expandButton.style.cursor = "pointer";
    expandButton.style.fontSize = "16px";
    expandButton.style.borderRadius = "5px";
    expandButton.style.boxShadow = "0 4px 6px rgba(0, 0, 0, 0.2)";
    expandButton.style.fontWeight = "bold";

    outputResult.insertAdjacentElement("afterend", expandButton);

    // Generate input fields based on user input
    generateButton.addEventListener("click", function () {
        const count = parseInt(formulaCountInput.value, 10);

        // Error alert if user enters only 1 formula
        if (count === 1) {
            alert("Error: At least 2 formulas are required.");
            return;
        }

        formulasContainer.innerHTML = ""; // Clear previous inputs

        if (count > 1) {
            for (let i = 0; i < count; i++) {
                const inputField = document.createElement("input");
                inputField.type = "text";
                inputField.classList.add("expression-box");
                inputField.placeholder = `Enter formula ${i + 1}`;

                // Live symbol replacement while typing
                inputField.addEventListener("input", function () {
                    this.value = this.value.replace(/->/g, '→').replace(/<-/g, '↔');
                    if (!isValidFormula(this.value)) {
                        this.style.borderColor = "red"; // Indicate invalid formula
                    } else {
                        this.style.borderColor = ""; // Reset border if valid
                    }
                });

                formulasContainer.appendChild(inputField);
            }
            calculateButton.classList.remove("hidden");
        }
    });

    // Submit formulas and receive MGU
    calculateButton.addEventListener("click", function () {
        const inputs = document.querySelectorAll(".expression-box");
        const formulas = Array.from(inputs).map(input => input.value.trim()).filter(Boolean);

        fetch("/unification-algorithm", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ formulas })
        })
        .then(response => response.json())
        .then(data => {
            if (data.error) {
                outputResult.innerHTML = `<p style="color: red;">${data.error}</p>`;
            } else if (data.result === "Expressions are not unifiable.") {
                outputResult.innerHTML = `<p>${data.result}</p>`;
            } else {
                // ✅ Correct MGU rendering
                let mguOutput = "<h3>Most General Unifier (MGU):</h3>";
                if (typeof data.mgu === 'object' && !Array.isArray(data.mgu)) {
                    for (const [key, value] of Object.entries(data.mgu)) {
                        mguOutput += `<p>${key} → ${value}</p>`;
                    }
                } else {
                    mguOutput += `<p style="color:red;">Error: Could not parse MGU.</p>`;
                }

                outputResult.innerHTML = `<p>${data.result}</p>` + mguOutput;
            }
        })
        .catch(error => {
            outputResult.innerHTML = `<p style="color: red;">An error occurred: ${error}</p>`;
        });
    });

    // Expand button click event
    expandButton.addEventListener("click", function () {
        const iterations = JSON.parse(expandButton.dataset.iterations || "[]");
        const logContainer = document.createElement("div");
        logContainer.style.marginTop = "20px";
        logContainer.style.padding = "10px";
        logContainer.style.border = "2px solid #9e8b77";
        logContainer.style.background = "white";
        logContainer.style.borderRadius = "8px";
        logContainer.style.boxShadow = "0 4px 8px rgba(0, 0, 0, 0.1)";
        logContainer.style.fontSize = "16px";
        logContainer.style.color = "#333";

        let logContent = "<h3>Resolution Steps</h3>";
        iterations.forEach((step, index) => {
            logContent += `<p><strong>Iteration ${index + 1}:</strong><br>${step}</p>`;
        });

        logContainer.innerHTML = logContent;
        outputResult.insertAdjacentElement("afterend", logContainer);
        expandButton.classList.add("hidden");
    });

    // Dummy validator for input field visuals
    function isValidFormula(input) {
        return input.length > 0 && /^[A-Za-z0-9(),↔→!\s]+$/.test(input);
    }
});
