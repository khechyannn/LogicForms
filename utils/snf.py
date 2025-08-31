import re

def parse_prenex_formula(input_str):
    input_str = input_str.strip()

    prefix_pattern = r'^((?:∀|∃)[a-z]+)+'
    prefix_match = re.match(prefix_pattern, input_str)
    
    if not prefix_match:
        raise ValueError("Invalid prenex normal form. Ensure the format is correct (e.g., ∀x∃y(matrix)).")
    
    prefix = prefix_match.group(0)
    matrix = input_str[len(prefix):].strip()
    
    quantifiers = [(match.group(1), match.group(2)) for match in re.finditer(r'(∀|∃)([a-z])', prefix)]
    
    return quantifiers, matrix

def eliminate_implications(formula):
    formula = re.sub(r'(\w+)\s*->\s*(\w+)', r'(!(\1) | (\2))', formula)
    return formula

def skolemize(quantifiers, matrix):
    skolem_functions = {}
    universal_vars = []
    skolem_counter = 1

    result_quantifiers = []
    for quantifier, variable in quantifiers:
        if quantifier == '∀':
            universal_vars.append(variable)
            result_quantifiers.append(f"∀{variable}")
        elif quantifier == '∃':
            if not universal_vars:
                skolem_functions[variable] = f"c{skolem_counter}" 
            else:
                skolem_functions[variable] = f"f{skolem_counter}({','.join(universal_vars)})"
            skolem_counter += 1

    for var, skolem_func in skolem_functions.items():
        matrix = re.sub(rf'\b{var}\b', skolem_func, matrix)

    prefix = ''.join(result_quantifiers)
    return prefix + matrix

def prenex_to_skolem(formula):
    try:
        quantifiers, matrix = parse_prenex_formula(formula)
        matrix = eliminate_implications(matrix)
        result = skolemize(quantifiers, matrix)
        return result
    except ValueError as e:
        return f"Error: {str(e)}"
