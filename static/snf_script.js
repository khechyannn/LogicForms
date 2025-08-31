document.addEventListener("DOMContentLoaded", function () {
    const inputExpression = document.getElementById("input-expression");
    const buttons = document.querySelectorAll(".logic-btn");
    const backspaceButton = document.querySelector(".backspace-btn");
    const dellButton = document.querySelector(".del-all-btn");
    const calculateButton = document.querySelector(".calculate-btn");
    const outputResult = document.getElementById("output-result");



    // Insert symbol into input expression (via buttons)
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

        expression = expression.replace(/<\-/g, '↔');
        
        // Update the input field value with the modified expression
        inputExpression.value = expression;
    });

    calculateButton.addEventListener("click", function () {
        const formula = inputExpression.value.trim();

        if (formula === "") {
            outputResult.innerHTML = "<span style='color: red;'>Please enter a formula.</span>";
            return;
        }

        fetch("/skolem_normal_form", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ formula: formula })
        })
        .then(response => response.json())
        .then(data => {
            if (data.error) {
                outputResult.innerHTML = `<span style='color: red;'>Error: ${data.error}</span>`;
            } else {
                outputResult.innerHTML = `<p>Skolem Normal Form: ${data.snf_result}</p>`;
            }
        })
        .catch(error => {
            outputResult.innerHTML = `<span style='color: red;'>Error processing request.</span>`;
            console.error("Fetch error:", error);
        });
    });
});
