// jq 1.8's built-in functions, written the way the jq manual writes them.
// Each arity is its own entry, because jq treats `range/1` and `range/2` as
// different functions.
export const builtinSignatures: readonly string[] = [
  "length", "utf8bytelength", "not", "keys", "keys_unsorted", "has(key)",
  "in(object)", "map(f)", "map_values(f)", "pick(pathexps)", "path(path_expression)",
  "del(path_expression)", "getpath(path)", "setpath(path; value)", "delpaths(paths)",
  "paths", "paths(f)", "to_entries", "from_entries", "with_entries(f)",
  "select(f)", "recurse", "recurse(f)", "recurse(f; cond)", "env", "builtins",
  "input", "inputs", "debug", "debug(msg)", "stderr", "input_filename",
  "input_line_number", "splits(regex)", "splits(regex; flags)", "tostream",
  "fromstream(stream_expression)", "truncate_stream(stream_expression)",
  "add", "add(generator)", "any", "any(condition)",
  "any(generator; condition)", "all", "all(condition)", "all(generator; condition)",
  "flatten", "flatten(depth)", "range(upto)", "range(from; upto)",
  "range(from; upto; by)", "floor", "ceil", "round", "sqrt", "pow(base; exp)",
  "log", "abs", "toarray", "trim", "ltrim", "rtrim", "trimstr(str)",
  "tostring", "tonumber", "type", "infinite", "nan", "isinfinite", "isnan",
  "isnormal", "sort", "sort_by(path_expression)",
  "group_by(path_expression)", "min", "max", "min_by(path_exp)",
  "max_by(path_exp)", "unique", "unique_by(path_exp)", "reverse",
  "contains(element)", "indices(s)", "index(s)", "rindex(s)", "inside(b)",
  "startswith(str)", "endswith(str)", "combinations", "combinations(n)",
  "ltrimstr(str)", "rtrimstr(str)", "explode", "implode", "split(str)",
  "split(regex; flags)", "join(str)", "ascii_downcase", "ascii_upcase",
  "while(cond; update)", "repeat(f)", "until(cond; next)", "walk(f)",
  "transpose", "bsearch(value)", "tojson", "fromjson", "todate", "fromdate",
  "now", "mktime", "gmtime", "localtime", "strptime(fmt)", "strftime(fmt)",
  "strflocaltime(fmt)", "todateiso8601", "fromdateiso8601", "dateadd(u; n)",
  "datesub(u; n)", "date", "test(regex)", "test(regex; flags)",
  "match(regex)", "match(regex; flags)", "capture(regex)",
  "capture(regex; flags)", "scan(regex)", "scan(regex; flags)",
  "sub(regex; tostring)", "sub(regex; tostring; flags)", "gsub(regex; tostring)",
  "gsub(regex; tostring; flags)", "ascii", "error", "error(message)",
  "halt", "halt_error", "halt_error(exit_code)", "empty", "first", "last",
  "first(expr)", "last(expr)", "nth(n)", "nth(n; expr)", "limit(n; expr)",
  "skip(n; expr)", "isempty(exp)",
  "values", "nulls", "booleans", "numbers", "strings",
  "arrays", "objects", "iterables", "scalars", "finites", "normals",
  "leaf_paths", "format(name)", "significand", "logb",
  "gamma", "lgamma", "tgamma", "lgamma_r", "frexp", "modf", "drem(x; y)",
  "ldexp(x; e)", "scalb(x; e)", "scalbln(x; e)", "nearbyint", "trunc",
  "rint", "exp", "exp2", "exp10", "expm1", "log10", "log1p", "log2", "cbrt",
  "sin", "cos", "tan", "asin", "acos", "atan", "sinh", "cosh", "tanh",
  "asinh", "acosh", "atanh", "atan2(y; x)", "fabs", "fmax(x; y)",
  "fmin(x; y)", "fmod(x; y)", "fdim(x; y)", "fma(x; y; z)", "hypot(x; y)",
  "copysign(x; y)", "nextafter(x; y)", "nexttoward(x; y)", "remainder(x; y)",
  "j0", "j1", "jn(n; x)", "y0", "y1", "yn(n; x)", "erf", "erfc", "pow10",
  "IN(source)", "IN(source; s)", "INDEX(idx_expr)", "INDEX(stream; idx_expr)",
  "JOIN($idx; idx_expr)", "JOIN($idx; stream; idx_expr)",
  "JOIN($idx; stream; idx_expr; join_expr)",
  "get_search_list", "get_prog_origin", "get_jq_origin",
  "modulemeta", "have_decnum",
  "have_literal_numbers",
];

// The `@name` formats for strings.
export const formats: readonly string[] = [
  "@text", "@json", "@html", "@uri", "@csv", "@tsv", "@sh", "@base64",
  "@base64d", "@base32", "@base32d",
];

// Variables that jq defines in every program.
export const builtinVariables: readonly string[] = ["$ENV", "$__loc__"];
