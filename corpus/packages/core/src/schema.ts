/**
 * A small runtime schema: each field parses an unknown value, and `struct` builds an object
 * parser from a record of fields. `Infer` names the type a schema parses to.
 */
export type Field<T> = {
  readonly parse: (value: unknown) => T | undefined
  readonly optional: boolean
}

export const string: Field<string> = {
  parse: (value) => (typeof value === "string" ? value : undefined),
  optional: false,
}

export const number: Field<number> = {
  parse: (value) => (typeof value === "number" ? value : undefined),
  optional: false,
}

export const boolean: Field<boolean> = {
  parse: (value) => (typeof value === "boolean" ? value : undefined),
  optional: false,
}

export const literal = <const L extends string>(...values: ReadonlyArray<L>): Field<L> => ({
  parse: (value) => values.find((candidate) => candidate === value),
  optional: false,
})

export const optional = <T>(field: Field<T>): Field<T | undefined> => ({
  parse: (value) => (value === undefined ? undefined : field.parse(value)),
  optional: true,
})

export const array = <T>(field: Field<T>): Field<ReadonlyArray<T>> => ({
  parse: (value) => {
    if (!Array.isArray(value)) {
      return undefined
    }
    const parsed = value.map((item) => field.parse(item))
    return parsed.every((item) => item !== undefined) ? (parsed as ReadonlyArray<T>) : undefined
  },
  optional: false,
})

export type Shape = Readonly<Record<string, Field<unknown>>>

export type Schema<S extends Shape> = {
  readonly shape: S
  readonly parse: (value: unknown) => Infer<Schema<S>> | undefined
}

export type Infer<T> =
  T extends Schema<infer S>
    ? { readonly [K in keyof S]: S[K] extends Field<infer V> ? V : never }
    : never

export const struct = <S extends Shape>(shape: S): Schema<S> => ({
  shape,
  parse: (value) => {
    if (typeof value !== "object" || value === null) {
      return undefined
    }
    const out: Record<string, unknown> = {}
    for (const [key, field] of Object.entries(shape)) {
      const parsed = field.parse((value as Record<string, unknown>)[key])
      if (parsed === undefined && !field.optional) {
        return undefined
      }
      out[key] = parsed
    }
    return out as Infer<Schema<S>>
  },
})
