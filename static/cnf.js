function tokenize(input) {
  const tokens = [];
  const regex = /\s*(->|~|⊕|\||↓|[A-Za-z][A-Za-z0-9]*|!|&|\(|\))\s*/g;
  let match;
  while ((match = regex.exec(input)) !== null) {
    tokens.push(match[1]);
  }
  return tokens;
}

function parseExpression(tokens) {
  let pos = 0;

  function parsePrimary() {
    const token = tokens[pos];
    if (token === "!" || token === "~") {
      pos++;
      return { type: "not", child: parsePrimary() };
    } else if (token === "(") {
      pos++;
      const expr = parseExpressionInner();
      if (tokens[pos] !== ")") {
        throw new Error("Expected ')'");
      }
      pos++;
      return expr;
    } else if (/^[A-Za-z][A-Za-z0-9]*$/.test(token)) {
      pos++;
      return { type: "var", name: token };
    } else {
      throw new Error("Unexpected token: " + token);
    }
  }

  function parseAnd() {
    let left = parsePrimary();
    while (tokens[pos] === "&") {
      pos++;
      const right = parsePrimary();
      left = { type: "and", children: [left, right] };
    }
    return left;
  }

  function parseOr() {
    let left = parseAnd();
    while (tokens[pos] === "|") {
      pos++;
      const right = parseAnd();
      left = { type: "or", children: [left, right] };
    }
    return left;
  }

  function parseNor() {
    let left = parseOr();
    while (tokens[pos] === "↓" || tokens[pos] === "|") {
      pos++;
      const right = parseOr();
      left = { type: "not", child: { type: "or", children: [left, right] } };
    }
    return left;
  }

  function parseNand() {
    let left = parseNor();
    while (tokens[pos] === "⊕") {
      pos++;
      const right = parseNor();
      left = { type: "not", child: { type: "and", children: [left, right] } };
    }
    return left;
  }

  function parseImplication() {
    let left = parseNand();
    while (tokens[pos] === "->") {
      pos++;
      const right = parseImplication();
      left = { type: "or", children: [{ type: "not", child: left }, right] };
    }
    return left;
  }

  function parseExpressionInner() {
    return parseImplication();
  }

  const result = parseExpressionInner();
  if (pos < tokens.length) {
    throw new Error("Unexpected tokens after parsing: " + tokens.slice(pos));
  }
  return result;
}

function toNNF(expr) {
  if (expr.type === "not" && expr.child.type === "not") {
    return toNNF(expr.child.child); 
  }
  if (expr.type === "not" && expr.child.type === "and") {
    return {
      type: "or",
      children: expr.child.children.map(c => toNNF({ type: "not", child: c }))
    };
  }
  if (expr.type === "not" && expr.child.type === "or") {
    return {
      type: "and",
      children: expr.child.children.map(c => toNNF({ type: "not", child: c }))
    };
  }
  if (expr.type === "and" || expr.type === "or") {
    return {
      type: expr.type,
      children: expr.children.map(toNNF)
    };
  }
  return expr;
}

function toCNF(expr) {
  if (expr.type === "or") {
    const uniqueChildren = [...new Set(expr.children.map(c => JSON.stringify(c)))].map(c => JSON.parse(c));
    if (uniqueChildren.length === 1) {
      return uniqueChildren[0];
    }

    let newChildren = expr.children.map(toCNF);
    let andNode = newChildren.find(c => c.type === "and");
    if (andNode) {
      let others = newChildren.filter(c => c !== andNode);
      return {
        type: "and",
        children: andNode.children.map(c => toCNF({
          type: "or",
          children: [c, ...others]
        }))
      };
    }
    return { type: "or", children: newChildren };
  }
  if (expr.type === "and") {
    return { type: "and", children: expr.children.map(toCNF) };
  }
  return expr;
}


function astToString(expr) {
  switch (expr.type) {
    case "var": return expr.name;
    case "not": return "!" + astToString(expr.child);
    case "and": return "(" + expr.children.map(astToString).join(" & ") + ")";
    case "or": return "(" + expr.children.map(astToString).join(" | ") + ")";
    default: return "";
  }
}

function processExpression(inputStr) {
  try {
    const tokens = tokenize(inputStr);
    const ast = parseExpression(tokens);
    const cnfAst = toCNF(toNNF(ast));
    return astToString(cnfAst);
  } catch (e) {
    return "Error: " + e.message;
  }
}

//const input = "A -> (B | C)";
//console.log("Input formula:", input);
//console.log("CNF:", processExpression(input));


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
