document.addEventListener("DOMContentLoaded", function () {
    const inputExpression = document.getElementById("input-expression");
    const buttons = document.querySelectorAll(".logic-btn");
    const backspaceButton = document.querySelector(".backspace-btn");
    const dellButton = document.querySelector(".del-all-btn");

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
        
        // Update the input field value with the modified expression
        inputExpression.value = expression;
    });
});
