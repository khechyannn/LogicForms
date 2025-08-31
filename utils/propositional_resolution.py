import itertools
import re


def is_tautology(clause):
    for literal in clause:
        negation = "!" + literal if literal[0] != "!" else literal[1:]
        if negation in clause:
            return True
    return False


def eliminate_implications(formula):
    formula = formula.replace(" ", "")
    formula = re.sub(r'([A-Za-z][A-Za-z0-9]*)<->([A-Za-z][A-Za-z0-9]*)',
                     r'(\1|!\2)&(!\1|\2)', formula)
    formula = re.sub(r'([A-Za-z][A-Za-z0-9]*)->([A-Za-z][A-Za-z0-9]*)',
                     r'!\1|\2', formula)
    return formula


def apply_de_morgan(expr):
    expr = expr.replace(" ", "")

    def negate(inner):
        if "|" in inner:
            return '&'.join(['!' + x if not x.startswith('!') else x[1:] for x in inner.split('|')])
        elif "&" in inner:
            return '|'.join(['!' + x if not x.startswith('!') else x[1:] for x in inner.split('&')])
        else:
            return '!' + inner if not inner.startswith('!') else inner[1:]

    while True:
        match = re.search(r'!\(([A-Za-z0-9!|&]+)\)', expr)
        if not match:
            break
        inner = match.group(1)
        replaced = negate(inner)
        expr = expr.replace(f"!({inner})", f"({replaced})")

    return expr


def extract_clauses_from_cnf(expr):
    expr = expr.replace(" ", "")
    if "&" not in expr:
        return [set(expr.strip("()").split('|'))]
    clauses = expr.split('&')
    return [set(clause.strip("()").split('|')) for clause in clauses]


def parse_clause(formula):
    formula = eliminate_implications(formula)
    formula = apply_de_morgan(formula)
    return extract_clauses_from_cnf(formula)


def resolve(clause1, clause2):
    resolvents = []

    if is_tautology(clause1) or is_tautology(clause2):
        return resolvents

    for literal in clause1:
        negation = "!" + literal if literal[0] != "!" else literal[1:]
        if negation in clause2:
            new_clause = (clause1 | clause2) - {literal, negation}
            if not is_tautology(new_clause):
                resolvents.append(new_clause)

    return resolvents


def propositional_resolution(clauses):
    new = set()
    iterations = []
    iteration_count = 0

    while True:
        iteration_log = f"Iteration {iteration_count + 1}:\nCurrent clauses: {clauses}\n"
        pairs = list(itertools.combinations(clauses, 2))
        for (c1, c2) in pairs:
            resolvents = resolve(c1, c2)
            for res in resolvents:
                iteration_log += f"Resolving: {c1} and {c2}\nNew resolvent: {res}\n"
            if set() in resolvents:
                iterations.append(iteration_log)
                return {"satisfiable": False, "iterations": iterations}
            new.update(resolvents)

        if new.issubset(clauses):
            iterations.append(iteration_log)
            return {"satisfiable": True, "iterations": iterations}

        clauses.update(new)
        iterations.append(iteration_log)
        iteration_count += 1


def process_clauses(input_clauses):
    clauses = set()

    for clause_str in input_clauses:
        parsed_clauses = parse_clause(clause_str)
        for clause in parsed_clauses:
            frozen = frozenset(clause)
            if not is_tautology(frozen):
                clauses.add(frozen)

    return propositional_resolution(clauses)
