import itertools

def tokenize(formula):
    tokens = []
    i = 0
    while i < len(formula):
        if formula[i] in ['&', '|', '(', ')', '!']:
            tokens.append(formula[i])
            i += 1
        elif formula[i] == '-' and i + 1 < len(formula) and formula[i + 1] == '>':
            tokens.append('->')
            i += 2
        elif formula[i].isalpha():
            tokens.append(formula[i])
            i += 1
        elif formula[i].isspace():
            i += 1
        else:
            raise ValueError(f"Invalid character: {formula[i]}")
    return tokens

def get_variables(tokens):
    return sorted(set(t for t in tokens if t.isalpha()))

def evaluate(tokens, values):
    def precedence(op):
        if op == '!': return 4
        if op == '&': return 3
        if op == '|': return 2
        if op == '->': return 1
        return 0

    def apply_op(operators, values_stack):
        op = operators.pop()
        if op == '!':
            val = values_stack.pop()
            values_stack.append(not val)
        else:
            val2 = values_stack.pop()
            val1 = values_stack.pop()
            if op == '&':
                values_stack.append(val1 and val2)
            elif op == '|':
                values_stack.append(val1 or val2)
            elif op == '->':
                values_stack.append(not val1 or val2)

    operators = []
    values_stack = []

    for token in tokens:
        if token.isalpha():
            values_stack.append(values[token])
        elif token == '(':
            operators.append(token)
        elif token == ')':
            while operators and operators[-1] != '(':
                apply_op(operators, values_stack)
            operators.pop()
        else:
            while (operators and operators[-1] != '(' and precedence(operators[-1]) >= precedence(token)):
                apply_op(operators, values_stack)
            operators.append(token)

    while operators:
        apply_op(operators, values_stack)

    return values_stack[0]

def create_truth_table(formulas, formula_C):
    wrapped = ["(" + f + ")" for f in formulas]
    conjunction = " & ".join(wrapped)
    compound_formula = f"(({conjunction}) -> ({formula_C}))"

    tokens = tokenize(compound_formula)
    variables = get_variables(tokens)

    truth_table = []
    is_tautology = True

    for values_list in itertools.product([True, False], repeat=len(variables)):
        values = dict(zip(variables, values_list))
        result = evaluate(tokens, values)
        if not result:
            is_tautology = False
        row = {
            'values': values,
            'result': result
        }
        truth_table.append(row)

    return truth_table, is_tautology, compound_formula
