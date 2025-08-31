class Formula {
    constructor(type, value, left = null, right = null) {
        this.type = type;
        this.value = value;
        this.left = left;
        this.right = right;
    }
}

function eliminateArrows(formula) {
    if (!formula) return null;

    switch (formula.type) {
        case 'iff':
            return new Formula('and', null,
                eliminateArrows(new Formula('implies', null, formula.left, formula.right)),
                eliminateArrows(new Formula('implies', null, formula.right, formula.left))
            );
        case 'implies':
            return new Formula('or', null,
                eliminateArrows(new Formula('not', null, formula.left)),
                eliminateArrows(formula.right)
            );
        case 'not':
            return new Formula('not', null, eliminateArrows(formula.left));
        case 'and':
        case 'or':
            return new Formula(formula.type, null,
                eliminateArrows(formula.left),
                eliminateArrows(formula.right)
            );
        case 'forall':
        case 'exists':
            return new Formula(formula.type, formula.value,
                eliminateArrows(formula.left)
            );
        default:
            return formula;
    }
}

function pushNegationInward(formula) {
    if (!formula) return null;

    if (formula.type === 'not') {
        const sub = formula.left;
        if (sub.type === 'not') {
            return pushNegationInward(sub.left);
        }
        if (sub.type === 'and') {
            return new Formula('or', null,
                pushNegationInward(new Formula('not', null, sub.left)),
                pushNegationInward(new Formula('not', null, sub.right))
            );
        }
        if (sub.type === 'or') {
            return new Formula('and', null,
                pushNegationInward(new Formula('not', null, sub.left)),
                pushNegationInward(new Formula('not', null, sub.right))
            );
        }
        if (sub.type === 'forall') {
            return new Formula('exists', sub.value,
                pushNegationInward(new Formula('not', null, sub.left))
            );
        }
        if (sub.type === 'exists') {
            return new Formula('forall', sub.value,
                pushNegationInward(new Formula('not', null, sub.left))
            );
        }
    }

    if (formula.type === 'and' || formula.type === 'or') {
        return new Formula(formula.type, null,
            pushNegationInward(formula.left),
            pushNegationInward(formula.right)
        );
    }

    if (formula.type === 'forall' || formula.type === 'exists') {
        return new Formula(formula.type, formula.value,
            pushNegationInward(formula.left)
        );
    }

    return formula;
}

function pullQuantifiersOut(formula) {
    if (!formula) return [[], formula];

    if (formula.type === 'forall' || formula.type === 'exists') {
        let [innerQuantifiers, innerFormula] = pullQuantifiersOut(formula.left);
        return [[{ type: formula.type, variable: formula.value }, ...innerQuantifiers], innerFormula];
    }

    if (formula.type === 'and' || formula.type === 'or') {
        let [qLeft, fLeft] = pullQuantifiersOut(formula.left);
        let [qRight, fRight] = pullQuantifiersOut(formula.right);

        return [[...qLeft, ...qRight], new Formula(formula.type, null, fLeft, fRight)];
    }

    if (formula.type === 'not') {
        let [q, f] = pullQuantifiersOut(formula.left);
        return [q, new Formula('not', null, f)];
    }

    return [[], formula];
}

let usedVariables = new Set();
let variableCounters = new Map();

function renameBoundVariables(formula, bound = new Map()) {
    if (!formula) return null;

    if (['forall', 'exists'].includes(formula.type)) {
        let oldVar = formula.value;
        let newVar = oldVar;

        if (usedVariables.has(newVar)) {
            let counter = variableCounters.get(oldVar) || 1;
            while (usedVariables.has(oldVar + counter)) {
                counter++;
            }
            newVar = oldVar + counter;
            variableCounters.set(oldVar, counter + 1);
        }

        usedVariables.add(newVar);

        let newBound = new Map(bound);
        newBound.set(oldVar, newVar);

        return new Formula(formula.type, newVar, renameBoundVariables(formula.left, newBound));
    }

    if (formula.type === 'var') {
        return new Formula('var', bound.get(formula.value) || formula.value);
    }

    if (formula.type === 'pred') {
        return new Formula('pred', formula.value, formula.left.map(arg => renameBoundVariables(arg, bound)));
    }

    if (formula.type === 'not') {
        return new Formula('not', null, renameBoundVariables(formula.left, bound));
    }

    return new Formula(formula.type, null,
        renameBoundVariables(formula.left, bound),
        renameBoundVariables(formula.right, bound)
    );
}




function toPrenexNormalForm(ast) {
    usedVariables = new Set();

    const step1 = eliminateArrows(ast);
    const step2 = pushNegationInward(step1);
    const step3 = renameBoundVariables(step2);
    const [quantifiers, matrix] = pullQuantifiersOut(step3);

    let result = matrix;
    for (let i = quantifiers.length - 1; i >= 0; i--) {
        const q = quantifiers[i];
        result = new Formula(q.type, q.variable, result);
    }

    return result;
}

function parseFormula(input) {
    const tokens = input.match(/∀|∃|->|↔|!|\(|\)|[A-Za-z0-9_]+|&|\||,/g);
    let i = 0;

    function peek() { return tokens[i]; }
    function next() { return tokens[i++]; }

    function parsePrimary() {
        if (peek() === '(') {
            next();
            const expr = parseExpression();
            if (next() !== ')') throw new Error("Expected ')'");
            return expr;
        } else if (peek() === '!') {
            next();
            return new Formula('not', null, parsePrimary());
        } else if (peek() === '∀' || peek() === '∃') {
            const quant = next();
            const variable = next();
            const body = parsePrimary();
            return new Formula(quant === '∀' ? 'forall' : 'exists', variable, body);
        } else {
            const name = next();
            if (peek() === '(') {
                next();
                const args = [];
                while (peek() !== ')') {
                    args.push(parsePrimary());
                    if (peek() === ',') next();
                }
                next();
                return new Formula('pred', name, args);
            } else {
                return new Formula('var', name);
            }
        }
    }

    function parseBinary(opPrec = 0) {
        let left = parsePrimary();

        while (true) {
            const op = peek();
            const precedence = { '↔': 1, '->': 2, '|': 3, '&': 4 }[op];

            if (precedence === undefined || precedence < opPrec) break;

            next();
            const right = parseBinary(precedence + 1);

            const type = {
                '->': 'implies',
                '↔': 'iff',
                '&': 'and',
                '|': 'or'
            }[op];

            left = new Formula(type, null, left, right);
        }

        return left;
    }

    function parseExpression() {
        return parseBinary();
    }

    const formula = parseExpression();
    if (i !== tokens.length) throw new Error("Unexpected input at end");
    return formula;
}

function processExpression(input) {
    try {
        const ast = parseFormula(input);
        const pnf = toPrenexNormalForm(ast);
        return prettyPrint(pnf);
    } catch (e) {
        return "Error: " + e.message;
    }
}


function prettyPrint(formula) {
    if (!formula) return "";

    switch (formula.type) {
        case 'var':
            return formula.value;
        case 'pred':
            return `${formula.value}(${formula.left.map(prettyPrint).join(", ")})`;
        case 'not':
            return `!${prettyPrint(formula.left)}`;
        case 'and':
            return `(${prettyPrint(formula.left)} & ${prettyPrint(formula.right)})`;
        case 'or':
            return `(${prettyPrint(formula.left)} | ${prettyPrint(formula.right)})`;
        case 'implies':
            return `(${prettyPrint(formula.left)} -> ${prettyPrint(formula.right)})`;
        case 'iff':
            return `(${prettyPrint(formula.left)} ↔ ${prettyPrint(formula.right)})`;
        case 'forall':
            return `∀${formula.value} ${prettyPrint(formula.left)}`;
        case 'exists':
            return `∃${formula.value} ${prettyPrint(formula.left)}`;
        default:
            return "?";
    }
}

// const input = "∀x (P(x) | ∃y Q(y))";
// const ast = parseFormula(input);
// const pnf = toPrenexNormalForm(ast);

// console.log("Input formula:", input);
// console.log("PNF:", prettyPrint(pnf));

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

