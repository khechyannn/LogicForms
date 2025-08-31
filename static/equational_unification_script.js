document.addEventListener("DOMContentLoaded", function () {
    const formulaCountInput = document.getElementById("formula-count");
    const generateButton = document.getElementById("generate-formulas");
    const formulasContainer = document.getElementById("formulas-container");
    const calculateButton = document.getElementById("calculate-btn");
    const outputResult = document.getElementById("output-result");

    generateButton.addEventListener("click", function () {
        const count = parseInt(formulaCountInput.value);
        if (count < 2) {
            alert("Please enter at least 2 terms.");
            return;
        }

        formulasContainer.innerHTML = "";
        for (let i = 0; i < count; i++) {
            const input = document.createElement("input");
            input.type = "text";
            input.className = "expression-box";
            input.placeholder = `Enter term ${i + 1}`;
            formulasContainer.appendChild(input);
        }

        calculateButton.classList.remove("hidden");
    });

    calculateButton.addEventListener("click", function () {
        const termInputs = document.querySelectorAll(".expression-box");
        const terms = Array.from(termInputs).map(input => input.value.trim()).filter(Boolean);

        if (terms.length < 2) {
            outputResult.innerHTML = "Please enter at least two valid terms.";
            return;
        }

        fetch("/equational-unification", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ terms })
        })
        .then(res => res.json())
        .then(data => {
            if (data.error) {
                outputResult.innerHTML = `<p style="color:red;">${data.error}</p>`;
            } else if (data.result === "Not unifiable") {
                outputResult.innerHTML = `<p>Terms are not unifiable under the given equational theory.</p>`;
            } else {
                let mguHtml = "<h3>Most General Unifier (MGU):</h3>";
                data.mgu.forEach(sub => {
                    mguHtml += `<p>${sub.var} → ${sub.term}</p>`;
                });

                outputResult.innerHTML = `
                    <p><strong>Status:</strong> ${data.result}</p>
                    ${mguHtml}
                    <p><strong>Unified Term:</strong> ${data.unified}</p>
                `;
            }
        })
        .catch(err => {
            outputResult.innerHTML = `<p style="color:red;">Error: ${err.message}</p>`;
        });
    });
});
