export type SemanticResult<Value> =
    | { kind: "resolved"; value: Value }
    | { kind: "noResolver" }
    | { kind: "invalidInput" }
    | { kind: "unknownValue" };
