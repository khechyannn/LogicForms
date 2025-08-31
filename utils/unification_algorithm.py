VARIABLES = ['x', 'y', 'z', 'u', 'q', 'w', 'e', 't', 'i', 'p', 's', 'j', 'k', 'l', 'v']
CONSTANTS = ['a', 'b', 'c', 'r', 'o', 'd', 'n', 'm']
VALID_PREDICATE_SYMBOLS = ['P', 'Q', 'R', 'S']
VALID_FUNCTION_SYMBOLS = ['f', 'g', 'h']


class Expression:
    def __init__(self, term):
        self.term = term

    def __str__(self):
        return str_term(self.term)


def is_variable(term):
    return term in VARIABLES


def is_constant(term):
    return term in CONSTANTS


def is_predicate_symbol(symbol):
    return symbol in VALID_PREDICATE_SYMBOLS


def is_function_symbol(symbol):
    return symbol in VALID_FUNCTION_SYMBOLS


def is_valid_logical_expression(s):
    s = s.strip()

    if not s:
        return False, "Empty expression."

    if s in VARIABLES or s in CONSTANTS:
        return True, ""

    if '(' in s and s.endswith(')'):
        symbol = s[:s.find('(')]

        if not (is_predicate_symbol(symbol) or is_function_symbol(symbol)):
            return False, f"Symbol '{symbol}' is not a valid predicate or function symbol."

        args_str = s[s.find('(')+1:-1]

        if not args_str.strip():
            return False, f"{symbol}() has no arguments."

        depth = 0
        for char in s:
            if char == '(':
                depth += 1
            elif char == ')':
                depth -= 1
                if depth < 0:
                    return False, "Unbalanced parentheses."

        if depth != 0:
            return False, "Unbalanced parentheses."

        args = []
        current_arg = ""
        depth = 0

        for char in args_str:
            if char == ',' and depth == 0:
                if not current_arg.strip():
                    return False, "Empty argument not allowed."
                is_valid, err_msg = is_valid_logical_expression(current_arg)
                if not is_valid:
                    return False, f"Invalid argument: {current_arg}. {err_msg}"
                current_arg = ""
            else:
                if char == '(':
                    depth += 1
                elif char == ')':
                    depth -= 1
                current_arg += char

        if current_arg:
            is_valid, err_msg = is_valid_logical_expression(current_arg)
            if not is_valid:
                return False, f"Invalid argument: {current_arg}. {err_msg}"

        return True, ""

    return False, f"Expression '{s}' is not a valid logical expression."


def parse_expression(s):
    s = s.strip()

    is_valid, error_msg = is_valid_logical_expression(s)
    if not is_valid:
        raise ValueError(error_msg)

    if s in VARIABLES or s in CONSTANTS:
        return s

    func_name = s[:s.find('(')]
    args_str = s[s.find('(')+1:-1]

    args = []
    current_arg = ""
    depth = 0

    for char in args_str:
        if char == ',' and depth == 0:
            args.append(parse_expression(current_arg))
            current_arg = ""
        else:
            if char == '(':
                depth += 1
            elif char == ')':
                depth -= 1
            current_arg += char

    if current_arg:
        args.append(parse_expression(current_arg))

    return (func_name, args)


def str_term(term):
    if isinstance(term, str):
        return term
    else:
        func_name, args = term
        return f"{func_name}({', '.join(str_term(arg) for arg in args)})"


def occurs_check(var, term):
    if isinstance(term, str):
        return var == term
    else:
        func_name, args = term
        return any(occurs_check(var, arg) for arg in args)


def apply_substitution(term, substitution):
    if isinstance(term, str):
        return substitution.get(term, term)
    else:
        func_name, args = term
        return (func_name, [apply_substitution(arg, substitution) for arg in args])


def find_disagreement(expressions):
    if len(expressions) <= 1:
        return None

    def find_diff_pos(terms, path=None):
        if path is None:
            path = []

        term_types = [isinstance(t, str) for t in terms]
        if any(term_types) and not all(term_types):
            return path, terms

        if all(term_types):
            if len(set(terms)) > 1:
                return path, terms
            return None, None

        func_names = [t[0] for t in terms]
        if len(set(func_names)) > 1:
            return path, terms

        arities = [len(t[1]) for t in terms]
        if len(set(arities)) > 1:
            return path, terms

        for i in range(arities[0]):
            next_path = path + [i]
            subterms = [t[1][i] for t in terms]
            diff_pos, diff_terms = find_diff_pos(subterms, next_path)
            if diff_pos is not None:
                return diff_pos, diff_terms

        return None, None

    terms = [e.term for e in expressions]
    diff_pos, diff_terms = find_diff_pos(terms)
    return diff_terms if diff_pos is not None else None


def compose_substitution(sigma1, sigma2):
    result = {var: apply_substitution(term, sigma2) for var, term in sigma1.items()}
    for var, term in sigma2.items():
        if var not in result:
            result[var] = term
    return result


def unify(expressions):
    if not expressions:
        return {}

    W = expressions.copy()
    sigma = {}

    while len(W) > 1:
        D = find_disagreement(W)
        if not D:
            break

        found_substitution = False
        for i, term1 in enumerate(D):
            for j, term2 in enumerate(D):
                if i == j:
                    continue
                if is_variable(term1) and not occurs_check(term1, term2):
                    v, t = term1, term2
                    found_substitution = True
                    break
            if found_substitution:
                break

        if not found_substitution:
            return None  # Not unifiable

        theta = {v: t}
        for i in range(len(W)):
            W[i].term = apply_substitution(W[i].term, theta)

        sigma = compose_substitution(sigma, theta)

    return sigma


# 🔹 Web-ready function (returns structured data for API/Flask)
def unify_expressions(raw_expressions):
    expressions = []

    for raw_expr in raw_expressions:
        raw_expr = raw_expr.strip()
        is_valid, error = is_valid_logical_expression(raw_expr)
        if not is_valid:
            return {"error": f"Invalid expression '{raw_expr}': {error}"}
        try:
            parsed = parse_expression(raw_expr)
            expressions.append(Expression(parsed))
        except Exception as e:
            return {"error": f"Error parsing '{raw_expr}': {str(e)}"}

    if len(expressions) < 2:
        return {"error": "At least two expressions are required for unification."}

    sigma = unify(expressions)
    if sigma is None:
        return {"result": "Expressions are not unifiable."}

    return {
        "result": "Unification successful!",
        "mgu": {var: str_term(term) for var, term in sigma.items()}
    }
