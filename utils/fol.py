import re, itertools

VARIABLES = list("xyzuqwetipsjklv")
CONSTANTS = list("abcrondm")
var_ctr = 0

def fresh(v):
    global var_ctr
    var_ctr += 1
    return f"{v}{var_ctr}"

def is_var(tok):
    return tok[0] in VARIABLES and '(' not in tok  # ensures functions are not treated as vars

_token_rx = re.compile(r"\b([a-z]\w*)\b")

def split_literals(cl):
    return cl.replace(' ', '').split('|')

def standardise_clause(cl, seen):
    m = {}
    for tok in _token_rx.findall(cl):
        if is_var(tok) and tok in seen and tok not in m:
            m[tok] = fresh(tok)
    for old, new in m.items():
        cl = re.sub(rf"\b{re.escape(old)}\b", new, cl)
    seen.update([t for t in _token_rx.findall(cl) if is_var(t)])
    return cl

def standardise(clist):
    return [standardise_clause(c, set()) for c in clist]

def literal_parts(lit):
    neg = lit.startswith('!')
    core = lit[1:] if neg else lit
    name = core[:core.find('(')]
    args = core[core.find('(')+1:-1]
    arglist = [] if args == '' else [a.strip() for a in split_args(args)]
    return neg, name, arglist

def split_args(argstr):
    args = []
    depth = 0
    current = ''
    for c in argstr:
        if c == ',' and depth == 0:
            args.append(current)
            current = ''
        else:
            if c == '(':
                depth += 1
            elif c == ')':
                depth -= 1
            current += c
    if current:
        args.append(current)
    return args

def substitute(term, s):
    if is_var(term) and term in s:
        return substitute(s[term], s)
    if '(' in term:
        f = term[:term.find('(')]
        args = split_args(term[term.find('(')+1:-1])
        return f + '(' + ','.join([substitute(a, s) for a in args]) + ')'
    return term

def unify_terms(a, b, s):
    a = substitute(a, s)
    b = substitute(b, s)
    if a == b:
        return True
    if is_var(a):
        s[a] = b
        return True
    if is_var(b):
        s[b] = a
        return True
    if '(' in a and '(' in b:
        fa, args_a = a[:a.find('(')], split_args(a[a.find('(')+1:-1])
        fb, args_b = b[:b.find('(')], split_args(b[b.find('(')+1:-1])
        if fa != fb or len(args_a) != len(args_b):
            return False
        for xa, xb in zip(args_a, args_b):
            if not unify_terms(xa, xb, s):
                return False
        return True
    return False

def unify_literals(l1, l2):
    n1, p1, as1 = literal_parts(l1)
    n2, p2, as2 = literal_parts(l2)
    if p1 != p2 or n1 == n2 or len(as1) != len(as2):
        return None
    s = {}
    for x, y in zip(as1, as2):
        if not unify_terms(x, y, s):
            return None
    return s

def apply_subst(clause, s):
    out = []
    for lit in split_literals(clause):
        neg = lit.startswith('!')
        body = lit[1:] if neg else lit
        name = body[:body.find('(')]
        args = split_args(body[body.find('(')+1:-1])
        new_args = [substitute(arg, s) for arg in args]
        new_lit = name + '(' + ','.join(new_args) + ')'
        if neg:
            new_lit = '!' + new_lit
        out.append(new_lit)
    return '|'.join(sorted(set(out)))

def resolve_pair(c1, c2, steps):
    res = []
    for l1 in split_literals(c1):
        for l2 in split_literals(c2):
            sig = unify_literals(l1, l2)
            if sig is None:
                continue
            remaining = [l for l in split_literals(c1) if l != l1] + \
                        [l for l in split_literals(c2) if l != l2]
            resolvent = '∅' if not remaining else apply_subst('|'.join(remaining), sig)
            steps.append(
                ("Resolve  {}   &   {}\n"
                 "  complementary: {} , {}\n"
                 "  substitution: {}\n"
                 "  ⇒ {}").format(c1, c2, l1, l2, sig, resolvent))
            res.append(resolvent)
    return res

def fol_resolution(clause_lines):
    clauses = standardise(clause_lines)
    steps = []
    clause_set = set(clauses)
    round_num = 0

    while True:
        round_num += 1
        steps.append(f"\n=== Round {round_num} ===\n" + ', '.join(sorted(clause_set)))
        new_clauses = set()
        current_clauses = list(clause_set)

        pairs = list(itertools.combinations(current_clauses, 2))
        for c1, c2 in pairs:
            res = resolve_pair(c1, c2, steps)
            for r in res:
                if r == '∅':
                    steps.append('❖ Empty clause derived – contradiction found!')
                    return False, steps
                if r not in clause_set and r not in new_clauses:
                    new_clauses.add(r)

        if not new_clauses:
            return True, steps
        clause_set.update(new_clauses)