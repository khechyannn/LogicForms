VARIABLES = ['x', 'y', 'z', 'u', 'q', 'w', 'e', 't', 'i', 'p', 's', 'j', 'k', 'l', 'v']
CONSTANTS = ['a', 'b', 'c', 'r', 'o', 'd', 'n', 'm']
VALID_FUNCTION_SYMBOLS = ['f', 'g', 'h']

# Define equational properties for function symbols
# Supported properties: 'A' (Associative), 'C' (Commutative), 'AC' (Both)
EQUATIONAL_PROPERTIES = {
    'f': 'AC',  # f is associative and commutative
    'g': 'C',   # g is commutative only
    'h': 'A'    # h is associative only
}

class Expression:
    def __init__(self, term):
        self.term = term

    def __str__(self):
        return str_term(self.term)


def is_variable(term):
    return isinstance(term, str) and term in VARIABLES


def is_constant(term):
    return isinstance(term, str) and term in CONSTANTS


def is_function_symbol(symbol):
    return symbol in VALID_FUNCTION_SYMBOLS


def is_valid_term(s):
    s = s.strip()
    
    if not s:
        return False, "Empty expression is not valid."
    
    if s in VARIABLES or s in CONSTANTS:
        return True, ""
    
    if '(' in s and s.endswith(')'):
        symbol = s[:s.find('(')]
        
        if not is_function_symbol(symbol):
            return False, f"Symbol '{symbol}' is not a valid function symbol."
        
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
        depth = 0
        current_arg = ""
        
        for char in args_str:
            if char == ',' and depth == 0:
                if not current_arg.strip():
                    return False, "Empty argument not allowed."
                is_valid, err_msg = is_valid_term(current_arg)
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
            is_valid, err_msg = is_valid_term(current_arg)
            if not is_valid:
                return False, f"Invalid argument: {current_arg}. {err_msg}"
        
        return True, ""
        
    return False, f"Expression '{s}' is not a valid term."


def parse_term(s):
    s = s.strip()

    is_valid, error_msg = is_valid_term(s)
    if not is_valid:
        raise ValueError(error_msg)

    if s in VARIABLES:
        return s
    
    if s in CONSTANTS:
        return s

    if '(' in s and s.endswith(')'):
        func_name = s[:s.find('(')]
        args_str = s[s.find('(')+1:-1]
        
        args = []
        depth = 0
        current_arg = ""
        
        for char in args_str:
            if char == ',' and depth == 0:
                args.append(parse_term(current_arg))
                current_arg = ""
            else:
                if char == '(':
                    depth += 1
                elif char == ')':
                    depth -= 1
                current_arg += char
        
        if current_arg:
            args.append(parse_term(current_arg))
        
        return (func_name, args)
    
    return s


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
        if term in substitution:
            return substitution[term]
        return term
    else:
        func_name, args = term
        new_args = [apply_substitution(arg, substitution) for arg in args]
        return (func_name, new_args)


def normalize_term(term):
    if isinstance(term, str):
        return term
    
    func_name, args = term
    
    new_args = [normalize_term(arg) for arg in args]
    
    if func_name not in EQUATIONAL_PROPERTIES:
        return (func_name, new_args)
    
    properties = EQUATIONAL_PROPERTIES.get(func_name, '')
    
    if 'A' in properties:
        new_args = flatten_associative(func_name, new_args)
    
    if 'C' in properties:
        new_args = sorted(new_args, key=term_representation)
    
    return (func_name, new_args)


def flatten_associative(func_name, args):
    result = []
    
    for arg in args:
        if not isinstance(arg, str) and arg[0] == func_name and 'A' in EQUATIONAL_PROPERTIES.get(func_name, ''):
            result.extend(flatten_associative(func_name, arg[1]))
        else:
            result.append(arg)
    
    return result


def term_representation(term):
    if isinstance(term, str):
        return term
    else:
        func_name, args = term
        return f"{func_name}({','.join(term_representation(arg) for arg in args)})"


def unify_standard(term1, term2):
    stack = [(term1, term2)]
    sigma = {}
    
    while stack:
        s, t = stack.pop()
        
        s = apply_substitution(s, sigma)
        t = apply_substitution(t, sigma)
        
        if s == t:
            continue
        
        if is_variable(s):
            if occurs_check(s, t):
                return None  
            
            theta = {s: t}
            
            new_sigma = {}
            for var, term in sigma.items():
                new_sigma[var] = apply_substitution(term, theta)
            new_sigma.update(theta)
            sigma = new_sigma
            
        elif is_variable(t):
            if occurs_check(t, s):
                return None  
            
            theta = {t: s}
            
            new_sigma = {}
            for var, term in sigma.items():
                new_sigma[var] = apply_substitution(term, theta)
            new_sigma.update(theta)
            sigma = new_sigma
            
        elif not isinstance(s, str) and not isinstance(t, str):
            func_s, args_s = s
            func_t, args_t = t
            
            if func_s != func_t:
                return None
                
            if len(args_s) != len(args_t):
                return None
                
            for i in range(len(args_s)):
                stack.append((args_s[i], args_t[i]))
                
        else:
            return None
    
    return sigma


def find_disagreement(term1, term2):
    if term1 == term2:
        return None
    
    if isinstance(term1, str) and isinstance(term2, str):
        return (term1, term2)
    
    if isinstance(term1, str) or isinstance(term2, str):
        return (term1, term2)
    
    func1, args1 = term1
    func2, args2 = term2
    
    if func1 != func2:
        return (term1, term2)
    
    min_len = min(len(args1), len(args2))
    
    for i in range(min_len):
        disagreement = find_disagreement(args1[i], args2[i])
        if disagreement:
            return disagreement
    
    if len(args1) != len(args2):
        return (term1, term2)
    
    return None


def compose_substitution(sigma1, sigma2):
    result = {}
    
    for var, term in sigma1.items():
        result[var] = apply_substitution(term, sigma2)
    
    for var, term in sigma2.items():
        if var not in result:
            result[var] = term
    
    return result


def unify_pair(term1, term2):
    sigma = unify_standard(term1, term2)
    if sigma is not None:
        return sigma
        
    return unify_equational(term1, term2)


def try_associative_unification(func_name, args1, args2):
    if len(args1) == 2 and len(args2) == 2:
        if not isinstance(args1[1], str) and isinstance(args1[1], tuple) and args1[1][0] == func_name:
            if not isinstance(args2[0], str) and isinstance(args2[0], tuple) and args2[0][0] == func_name:
                substitution = {}
                
                result1 = unify_standard(args1[0], args2[0][1][0])
                if result1 is not None:
                    substitution = compose_substitution(substitution, result1)
                    
                    result2 = unify_standard(apply_substitution(args1[1][1][0], substitution), args2[0][1][1])
                    if result2 is not None:
                        substitution = compose_substitution(substitution, result2)
                        
                        result3 = unify_standard(apply_substitution(args1[1][1][1], substitution), args2[1])
                        if result3 is not None:
                            return compose_substitution(substitution, result3)
    
    return None

def unify_equational(term1, term2):
    if term1 == term2:
        return {}
        
    if is_variable(term1):
        if occurs_check(term1, term2):
            return None
        return {term1: term2}
        
    if is_variable(term2):
        if occurs_check(term2, term1):
            return None
        return {term2: term1}
    
    if not isinstance(term1, str) and not isinstance(term2, str):
        func1, args1 = term1
        func2, args2 = term2
        
        if func1 != func2:
            return None  
            
        properties = EQUATIONAL_PROPERTIES.get(func1, '')
        
        if 'A' in properties and 'C' not in properties:
            assoc_result = try_associative_unification(func1, args1, args2)
            if assoc_result is not None:
                return assoc_result
                
            norm_term1 = normalize_term(term1)
            norm_term2 = normalize_term(term2)
            
            if isinstance(norm_term1, tuple) and isinstance(norm_term2, tuple):
                norm_func1, norm_args1 = norm_term1
                norm_func2, norm_args2 = norm_term2
                
                if norm_func1 == norm_func2 and len(norm_args1) == len(norm_args2):
                    return unify_standard(norm_term1, norm_term2)
        
        elif 'C' in properties and 'A' not in properties:
            if len(args1) != len(args2):
                return None
                
            if len(args1) == 2 and len(args2) == 2:
                result = unify_standard((func1, [args1[0], args1[1]]), (func2, [args2[0], args2[1]]))
                if result is not None:
                    return result
                    
                return unify_standard((func1, [args1[0], args1[1]]), (func2, [args2[1], args2[0]]))
                
        elif 'A' in properties and 'C' in properties:
            norm_term1 = normalize_term(term1)
            norm_term2 = normalize_term(term2)
            
            if isinstance(norm_term1, tuple) and isinstance(norm_term2, tuple):
                norm_func1, norm_args1 = norm_term1
                norm_func2, norm_args2 = norm_term2
                
                if norm_func1 == norm_func2 and len(norm_args1) == len(norm_args2):
                    return unify_standard(norm_term1, norm_term2)
                    
        if len(args1) == len(args2):
            return unify_standard(term1, term2)
    
    return None


def unify_multiple_expressions(expressions):
    if not expressions or len(expressions) < 2:
        return {}
    
    base_term = expressions[0].term
    intermediate_subs = []  
    cumulative_substitution = {}
    
    for i in range(1, len(expressions)):
        term1 = apply_substitution(base_term, cumulative_substitution)
        term2 = expressions[i].term
        
        sigma = unify_pair(term1, term2)
        
        if sigma is None:
            return None  
        
        new_subs = []
        for var, term in sigma.items():
            if var not in [item[0] for item in intermediate_subs]:
                new_subs.append((var, term))
        
        intermediate_subs = new_subs + intermediate_subs
        
        base_term = apply_substitution(term1, sigma)
        cumulative_substitution = compose_substitution(cumulative_substitution, sigma)
    
    return intermediate_subs, cumulative_substitution


def main():
    print("Equational Unification Algorithm Implementation")
    print("==========================================")
    print("Supported equational theories:")
    for func, props in EQUATIONAL_PROPERTIES.items():
        theory = []
        if 'A' in props:
            theory.append("Associative")
        if 'C' in props:
            theory.append("Commutative")
        print(f" - {func}: {' & '.join(theory)}")
    
    print("\nEnter terms to unify (one per line).")
    print("Enter an empty line when done.")
    print("Examples: f(x, g(y)) or g(x, b) or x")
    
    expressions = []
    while True:
        term_str = input("\nEnter term (or empty line to finish): ").strip()
        if not term_str:
            break
        try:
            is_valid, error_msg = is_valid_term(term_str)
            if not is_valid:
                print(f"Invalid term: {error_msg}")
                continue
                
            term = parse_term(term_str)
            expressions.append(Expression(term))
        except Exception as e:
            print(f"Error parsing term: {e}")
    
    if len(expressions) < 2:
        print("Need at least two terms to unify.")
        return
    
    print("\nAttempting to unify terms with equational theory: ")
    for expr in expressions:
        print(f" - {expr}")
    
    result = unify_multiple_expressions(expressions)
    
    if result is None:
        print("\nTerms are not unifiable under the given equational theories.")
    else:
        intermediate_subs, cumulative_sub = result
        print("\nUnification successful!")
        print("Most General Unifier (MGU):")
        
        sorted_subs = sorted(intermediate_subs, key=lambda pair: pair[0])
        
        for var, term in sorted_subs:
            print(f"{var} -> {str_term(term)}")
        
        unified_expr = Expression(apply_substitution(expressions[0].term, cumulative_sub))
        print("\nUnified term:")
        print(unified_expr)


if __name__ == "__main__":
    main()