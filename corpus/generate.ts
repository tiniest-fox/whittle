/**
 * Writes the corpus's generated packages, `packages/feature-NN`: consumers of the hand-written
 * packages that make the program big and tangled, as a host's workspace is. Each one reads the
 * hand-written types through their barrels and the barrel of the feature before it, so a
 * narrowing of a shared type reaches many files.
 *
 * Its output, in the committed shape, is committed; `test/corpus.test.ts` fails when it no
 * longer matches. Run it with `node corpus/generate.ts` after changing it, then record the
 * golden result again. `corpus/bench.ts` writes other shapes into copies of the corpus: more
 * features, and features that do not read the one before them.
 */
import { mkdirSync, rmSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"

/** How many feature packages there are, and whether each reads the one before it. */
export type Shape = { readonly features: number; readonly chain: boolean }

/** The shape the committed corpus has. */
const committed: Shape = { features: 100, chain: true }

const name = (index: number): string => `feature-${String(index).padStart(2, "0")}`

const manifest = (index: number): string =>
  `${JSON.stringify(
    {
      name: `@corpus/${name(index)}`,
      private: true,
      type: "module",
      imports: { "#/*": "./src/*" },
    },
    undefined,
    2,
  )}\n`

const model = (index: number): string => `import type { Money, OrderId } from "@corpus/core"
import type { Priced } from "@corpus/orders"
import type { Address, Carrier } from "@corpus/shipping"

export interface Item${index} {
  readonly order: OrderId
  readonly total: Money
  readonly to: Address
  readonly carrier: Carrier
  readonly memo?: string
  readonly rank: number | null
}

export type Summary${index} = { readonly items: ReadonlyArray<Item${index}>; readonly source: Priced | null }
`

/** Which of the hand-written functions a feature calls, so features differ from one another. */
const service = (index: number, chain: boolean): string => {
  const chained = chain && index > 0
  const previous = chained
    ? `import { summarise${index - 1} } from "@corpus/${name(index - 1)}"\n`
    : ""
  const count = chained ? `items.length + summarise${index - 1}([]).items.length` : "items.length"
  return `import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
${previous}import type { Item${index}, Summary${index} } from "#/model.ts"

export const summarise${index} = (items: ReadonlyArray<Item${index}>): Summary${index} => ({
  items,
  source: null,
})

export const total${index} = (items: ReadonlyArray<Item${index}>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line${index} = (item: Item${index}): string =>
  \`\${oneLine(item.to)} via \${describeCarrier(item.carrier)} \${formatMoney(withTax(item.total, "${["eu", "uk", "us"][index % 3]}"))}\`

export const count${index} = (items: ReadonlyArray<Item${index}>): number => ${count}

export const orders${index} = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next${index} = (order: Order): string => statusLabel(advance(order.status), ${index % 2 === 0})

export const shipped${index} = (shipment: Shipment, item: Item${index}): string =>
  \`\${whereNow(shipment)} \${renderAddress(item.to)}\`

export const quoted${index} = (item: Item${index}): string => {
  const result = quote({ weightGrams: ${(index + 1) * 250} }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product${index} = (product: Product): string => truncate(describeProduct(product), ${10 + index}, undefined)

export const invoice${index} = (invoice: Invoice): string => invoiceLine(invoice)

export const priced${index} = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
`
}

const barrel = (): string => `export * from "./model.ts"
export * from "./service.ts"
`

const test = (
  index: number,
): string => `import { count${index}, summarise${index} } from "#/service.ts"

export const counted = count${index}([])
export const summary = summarise${index}([])
`

/** Every generated file, by its path relative to the corpus. */
export const generated = (shape: Shape = committed): ReadonlyMap<string, string> =>
  new Map(
    Array.from({ length: shape.features }, (_, index) => [
      [`packages/${name(index)}/package.json`, manifest(index)] as const,
      [`packages/${name(index)}/src/model.ts`, model(index)] as const,
      [`packages/${name(index)}/src/service.ts`, service(index, shape.chain)] as const,
      [`packages/${name(index)}/src/index.ts`, barrel()] as const,
      [`packages/${name(index)}/test/service.test.ts`, test(index)] as const,
    ]).flat(),
  )

/** The `paths` entries the generated packages need in the corpus's tsconfig. */
export const featureNames = (shape: Shape = committed): ReadonlyArray<string> =>
  Array.from({ length: shape.features }, (_, index) => name(index))

/** Replace the feature packages of the corpus at `corpus` with those of `shape`. */
export const writeFeatures = (corpus: string, shape: Shape = committed): void => {
  for (const feature of featureNames(shape)) {
    rmSync(join(corpus, "packages", feature), { recursive: true, force: true })
  }
  for (const [path, text] of generated(shape)) {
    mkdirSync(dirname(join(corpus, path)), { recursive: true })
    writeFileSync(join(corpus, path), text)
  }
}

if (import.meta.main) {
  writeFeatures(import.meta.dirname)
}
