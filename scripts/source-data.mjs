import ts from 'typescript';

// Upstream pages and sidebars declare data in TypeScript. Read the literals
// without loading upstream modules or running their application code.
export function readSourceData(source, file, name) {
  const parsed = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
  if (parsed.parseDiagnostics.length) throw new Error(`Invalid TypeScript in ${file}`);
  const declaration = parsed.statements
    .filter(ts.isVariableStatement)
    .flatMap((statement) => [...statement.declarationList.declarations])
    .find((entry) => entry.name.getText(parsed) === name);

  function read(node) {
    if (node && ts.isStringLiteralLike(node)) return node.text;
    if (node && node.kind === ts.SyntaxKind.FalseKeyword) return false;
    if (node && node.kind === ts.SyntaxKind.TrueKeyword) return true;
    if (node && ts.isArrayLiteralExpression(node)) return node.elements.map(read);
    if (node && ts.isObjectLiteralExpression(node)) {
      return Object.fromEntries(node.properties.map((property) => {
        if (!ts.isPropertyAssignment(property) ||
            !(ts.isIdentifier(property.name) || ts.isStringLiteral(property.name))) {
          throw new Error(`Expected a static property in ${file}`);
        }
        return [property.name.text, read(property.initializer)];
      }));
    }
    throw new Error(`Expected static ${name} data in ${file}`);
  }

  return read(declaration?.initializer);
}
