document.addEventListener("DOMContentLoaded", function () {
    const inputExpression = document.getElementById("input-expression");
    const calculateButton = document.querySelector(".calculate-btn");
    const outputResult = document.getElementById("output-result");
    const buttons = document.querySelectorAll(".logic-btn");
    const backspaceButton = document.querySelector(".backspace-btn");
    const dellButton = document.querySelector(".del-all-btn");

    buttons.forEach(button => {
        button.addEventListener("click", function () {
            if (!this.classList.contains("backspace-btn")) {
                inputExpression.value += this.textContent;
            }
        });
    });

    // Backspace functionality
    backspaceButton.addEventListener("click", function () {
        inputExpression.value = inputExpression.value.slice(0, -1);
    });

    // Delete all functionality (clear the entire expression)
    dellButton.addEventListener("click", function () {
        inputExpression.value = ""; // Set input value to an empty string
    });

    // Allow manual input in the input box and handle custom symbol replacements
    inputExpression.addEventListener("input", function () {
        // Replace "E." with "∃" (Existential Quantifier)
        let expression = inputExpression.value.replace(/E\./g, '∃');
        
        // Replace "A." with "∀" (Universal Quantifier)
        expression = expression.replace(/A\./g, '∀');

        expression = expression.replace(/-\>/g, '→');
        
        // Update the input field value with the modified expression
        inputExpression.value = expression;
    });

    calculateButton.addEventListener("click", async function () {
        const expression = inputExpression.value.trim();
        if (!expression) {
            outputResult.innerHTML = "<p>Please enter a logical expression.</p>";
            return;
        }

        try {
            const response = await fetch("/evaluate", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ expression }),
            });

            const data = await response.json();
            if (data.error) {
                outputResult.innerHTML = `<p>Error: ${data.error}</p>`;
            } else {
                let tableHtml = "<table border='1'><tr>";
                data.variables.forEach(varName => {
                    tableHtml += `<th>${varName}</th>`;
                });
                tableHtml += "<th>Result</th></tr>";

                data.truthTable.forEach(row => {
                    tableHtml += "<tr>";
                    data.variables.forEach(varName => {
                        tableHtml += `<td>${row[varName]}</td>`;
                    });
                    tableHtml += `<td>${row.Result}</td></tr>`;
                });
                tableHtml += "</table>";
                outputResult.innerHTML = tableHtml;
            }
        } catch (error) {
            outputResult.innerHTML = "<p>Error processing request.</p>";
        }
    });
});
