from .existing_console_module import (
    Expression,
    parse_term,
    is_valid_term,
    unify_multiple_expressions,
    apply_substitution,
    str_term
)

def unify_terms(raw_terms):
    expressions = []
    
    for raw in raw_terms:
        is_valid, error_msg = is_valid_term(raw)
        if not is_valid:
            raise ValueError(f"Invalid term '{raw}': {error_msg}")
        try:
            term = parse_term(raw)
            expressions.append(Expression(term))
        except Exception as e:
            raise ValueError(f"Error parsing term '{raw}': {str(e)}")

    if len(expressions) < 2:
        raise ValueError("At least two terms are required.")

    result = unify_multiple_expressions(expressions)

    if result is None:
        return None

    intermediate_subs, cumulative_sub = result

    mgu_dict = {var: str_term(term) for var, term in intermediate_subs}
    unified_term = str_term(apply_substitution(expressions[0].term, cumulative_sub))

    return intermediate_subs, {
        "mgu": mgu_dict,
        "unified": unified_term
    }
